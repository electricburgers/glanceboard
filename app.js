const $ = (id) => document.getElementById(id);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

const link = (url, ...children) =>
  el("a", { href: url, target: "_blank", rel: "noopener" }, ...children);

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
  $("calendar").replaceChildren(el("div", { className: "month" }, title), days);
}

async function weather({ name, latitude, longitude }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    "&current=temperature_2m,apparent_temperature,weather_code";
  const { current } = await (await fetch(url)).json();
  const f = (c) => Math.round(c * 9 / 5 + 32);
  const c = (t) => Math.round(t);
  const code = current.weather_code;
  const sky = code === 0 ? "Clear" : code <= 3 ? "Cloudy" : code <= 48 ? "Fog" : code <= 67 ? "Rain"
    : code <= 77 ? "Snow" : code <= 82 ? "Showers" : code <= 86 ? "Snow showers" : "Thunderstorm";
  $("weather").replaceChildren(
    el("div", { className: "temp" }, `${f(current.temperature_2m)}°F · ${c(current.temperature_2m)}°C`),
    el("div", {}, `${sky}, feels like ${f(current.apparent_temperature)}°F · ${c(current.apparent_temperature)}°C`),
    el("div", { className: "meta" }, name),
  );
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
    return el("li", {}, box, el("span", {}, task.text), remove);
  }));
  $("todo-form").onsubmit = (event) => {
    event.preventDefault();
    const text = $("todo-input").value.trim();
    if (!text) return;
    tasks.push({ text, done: false });
    $("todo-input").value = "";
    save();
    render();
  };
  render();
}

function bookmarks(groups) {
  $("bookmarks").replaceChildren(...groups.map(({ title, links }) =>
    el("div", {}, el("h3", {}, title),
      el("ul", {}, ...links.map(([name, url]) => el("li", {}, link(url, name)))))));
}

calendar();
todo();

fetch("config.json").then((r) => r.json()).then((config) => {
  bookmarks(config.groups);
  weather(config.weather).catch(() => { $("weather").textContent = "Weather unavailable"; });
});
