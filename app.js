const $ = (id) => document.getElementById(id);
const HUES = [215, 160, 25, 290]; // one per bookmark group, repeating

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function calendar() {
  const now = new Date();
  const year = now.getFullYear(), month = now.getMonth();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7; // weeks start Monday
  const count = new Date(year, month + 1, 0).getDate();
  const days = el("div", { className: "days" });
  for (const d of ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]) days.append(el("div", { className: "head" }, d));
  for (let i = 0; i < offset; i++) days.append(el("div"));
  for (let d = 1; d <= count; d++) {
    days.append(el("div", { className: d === now.getDate() ? "today" : "" }, String(d)));
  }
  const title = now.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  $("calendar").replaceChildren(el("h2", {}, title), days);
}

function todo() {
  let tasks = [];
  try { tasks = JSON.parse(localStorage.getItem("todo")) || []; } catch {}
  const save = () => localStorage.setItem("todo", JSON.stringify(tasks));
  const render = () => $("todo-list").replaceChildren(...tasks.map((task, i) => {
    const box = el("input", { type: "checkbox", checked: task.done });
    box.onchange = () => { task.done = box.checked; save(); };
    const remove = el("button", { type: "button", title: "Delete" }, "✕");
    remove.onclick = () => { tasks.splice(i, 1); save(); render(); };
    return el("li", {}, el("label", {}, box, el("span", {}, task.text)), remove);
  }));
  const add = (text) => {
    if (!text) return;
    tasks.push({ text, done: false });
    save();
    render();
  };
  $("todo-form").onsubmit = (event) => {
    event.preventDefault();
    add($("todo-input").value.trim());
    $("todo-input").value = "";
  };
  render();
  return add;
}

// Links added in the browser, kept in localStorage next to the ones in config.json.
function bookmarks() {
  let groups = [], custom = [], editing = false, current = null;
  try { custom = JSON.parse(localStorage.getItem("links")) || []; } catch {}
  const dialog = $("link-dialog"), form = $("link-form");
  const { name, url, group } = form.elements;

  const open = (link) => {
    current = link;
    form.reset();
    url.setCustomValidity("");
    $("link-title").textContent = link ? "Edit link" : "Add link";
    $("link-delete").hidden = !link;
    if (link) [name.value, url.value, group.value] = [link.name, link.url, link.group];
    $("link-groups").replaceChildren(...titles().map((value) => el("option", { value })));
    dialog.showModal();
  };
  const titles = () => [...new Set([...groups.map((g) => g.title), ...custom.map((l) => l.group)])];

  const tile = ([label, href, image], i, link) => {
    // Links added in the browser have no icon file, so they show their first letter.
    const icon = el("span", { className: "icon", ariaHidden: "true" },
      image ? el("img", { src: image, alt: "" }) : label[0]);
    icon.style.setProperty("--hue", HUES[i % HUES.length]);
    const a = el("a", { href, target: "_blank", rel: "noopener" }, icon, el("span", {}, label));
    if (link) {
      a.className = "custom";
      a.onclick = (event) => {
        if (!editing) return;
        event.preventDefault();
        open(link);
      };
    }
    return a;
  };

  const render = () => {
    if (!custom.length) editing = false;
    const sections = titles().map((title, i) => el("section", {},
      el("h2", {}, title),
      el("div", { className: "icons" },
        ...(groups.find((g) => g.title === title)?.links ?? []).map((l) => tile(l, i)),
        ...custom.filter((l) => l.group === title).map((l) => tile([l.name, l.url], i, l)))));
    const add = el("button", { type: "button" }, "+ Add link");
    add.onclick = () => open(null);
    const edit = el("button", { type: "button", hidden: !custom.length }, editing ? "Done" : "Edit my links");
    edit.onclick = () => { editing = !editing; render(); };
    $("apps").classList.toggle("editing", editing);
    $("apps").replaceChildren(...sections,
      el("p", { className: "empty", hidden: true }, "No matching service."),
      el("div", { className: "actions" }, add, edit));
    filter();
  };

  const save = () => {
    localStorage.setItem("links", JSON.stringify(custom));
    dialog.close();
    render();
  };

  url.oninput = () => url.setCustomValidity("");
  form.onsubmit = (event) => {
    event.preventDefault();
    const href = normalize(url.value);
    if (!href) {
      url.setCustomValidity("Enter a web address, like example.com or 192.168.0.13:8080");
      url.reportValidity();
      return;
    }
    const link = { name: name.value.trim(), url: href, group: group.value.trim() || "My links" };
    if (!link.name) return name.focus();
    if (current) custom[custom.indexOf(current)] = link;
    else custom.push(link);
    save();
  };
  $("link-cancel").onclick = () => dialog.close();
  $("link-delete").onclick = () => { custom.splice(custom.indexOf(current), 1); save(); };

  return (loaded) => { groups = loaded; render(); };
}

// Returns a full http(s) address, or "" if the text isn't one.
function normalize(text) {
  let value = text.trim();
  if (!value) return "";
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) {
    const local = /^(localhost|[\d.]+|[^/:]+\.local)([:/]|$)/i.test(value);
    value = (local ? "http://" : "https://") + value;
  }
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

// Show only the services whose name contains the search text.
function filter() {
  const value = $("search").value.trim().toLowerCase();
  const query = value.startsWith("+") ? "" : value;
  for (const group of $("apps").querySelectorAll("section")) {
    for (const a of group.querySelectorAll("a")) a.hidden = !a.textContent.toLowerCase().includes(query);
    group.hidden = !group.querySelector("a:not([hidden])");
  }
  const empty = $("apps").querySelector(".empty");
  if (empty) empty.hidden = !!$("apps").querySelector("section:not([hidden])");
}

function show(tab) {
  document.body.dataset.tab = tab;
  for (const button of document.querySelectorAll("nav button")) {
    button.ariaPressed = String(button.dataset.tab === tab);
  }
}

function search(addTask) {
  const input = $("search");
  input.oninput = () => {
    if (input.value && !input.value.startsWith("+")) show("apps");
    filter();
  };
  input.onkeydown = (event) => {
    if (event.key !== "Escape") return;
    input.value = "";
    filter();
  };
  $("search-form").onsubmit = (event) => {
    event.preventDefault();
    const value = input.value.trim();
    if (value.startsWith("+")) {
      const text = value.slice(1).trim();
      if (!text) return;
      addTask(text);
      show("tasks");
    } else {
      if (!value) return;
      const match = $("apps").querySelector("a:not([hidden])");
      if (!match) return;
      match.click();
    }
    input.value = "";
    filter();
  };
}

for (const button of document.querySelectorAll("nav button")) {
  button.onclick = () => show(button.dataset.tab);
}
calendar();
search(todo());
const showBookmarks = bookmarks();

fetch("config.json")
  .then((r) => r.json())
  .then((config) => showBookmarks(config.groups))
  .catch(() => { $("apps").textContent = "Couldn't load bookmarks."; });
