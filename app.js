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

function bookmarks(groups) {
  const empty = el("p", { className: "empty", hidden: true }, "No matching service.");
  $("apps").replaceChildren(...groups.map(({ title, links }, i) => {
    const icons = links.map(([name, url]) => {
      const icon = el("span", { className: "icon", ariaHidden: "true" }, name[0]);
      icon.style.setProperty("--hue", HUES[i % HUES.length]);
      return el("a", { href: url, target: "_blank", rel: "noopener" }, icon, el("span", {}, name));
    });
    return el("section", {}, el("h2", {}, title), el("div", { className: "icons" }, ...icons));
  }), empty);
  filter();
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

fetch("config.json")
  .then((r) => r.json())
  .then((config) => bookmarks(config.groups))
  .catch(() => { $("apps").textContent = "Couldn't load bookmarks."; });
