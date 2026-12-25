// Buttons choose the picture. Pointing at a picture, or using the arrow keys, reads its numbers.
// The lessons also work without this file: the table under each graph has the numbers.

/** Shows the text of the mark under the pointer in a small box inside `area`. */
function explain(area) {
  const tip = document.createElement("div");
  tip.className = "tip";
  tip.setAttribute("role", "status");
  tip.hidden = true;
  area.append(tip);
  let last = null;
  const show = (mark) => {
    last?.classList.remove("on");
    last = mark;
    tip.hidden = !mark;
    if (!mark) return;
    mark.classList.add("on");
    tip.textContent = mark.dataset[document.documentElement.dataset.lang];
    const box = area.getBoundingClientRect(), at = mark.getBoundingClientRect();
    const left = at.x + at.width / 2 - box.x - tip.offsetWidth / 2;
    tip.style.left = `${Math.max(0, Math.min(left, box.width - tip.offsetWidth))}px`;
    tip.style.top = `${Math.max(0, at.y - box.y - tip.offsetHeight - 6)}px`;
  };
  area.addEventListener("pointermove", (event) => show(event.target.closest("[data-en]")));
  area.addEventListener("pointerleave", () => show(null));
  return { show, current: () => last };
}

for (const map of document.querySelectorAll(".map")) explain(map);

for (const graph of document.querySelectorAll(".graph")) {
  const plot = graph.querySelector(".plot");
  const frames = [...plot.querySelectorAll(".frame")];
  const buttons = [...graph.querySelectorAll(".chip")];
  const { show, current } = explain(plot);

  buttons.forEach((button, chosen) => button.addEventListener("click", () => {
    show(null);
    frames.forEach((frame, n) => { frame.hidden = n !== chosen; });
    buttons.forEach((other, n) => other.setAttribute("aria-pressed", n === chosen));
  }));

  plot.addEventListener("keydown", (event) => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const marks = [...frames.find((frame) => !frame.hidden).querySelectorAll("[data-en]")];
    if (!marks.length) return;
    const next = marks.indexOf(current()) + step;
    show(marks[Math.max(0, Math.min(next, marks.length - 1))]);
  });
  plot.addEventListener("blur", () => show(null));
}

// A day in the map that is not written yet jumps to its place in the list, so its part must be open.
const openPart = () => document.getElementById(location.hash.slice(1))?.closest("details")?.setAttribute("open", "");
addEventListener("hashchange", openPart);
openPart();

// A lesson whose questions were all answered on this device gets a check mark. Only this browser knows it.
let passed = [];
try { passed = JSON.parse(localStorage.getItem("passed") ?? "[]"); } catch {}
for (const a of document.querySelectorAll(".map li a, .days li a")) {
  if (passed.includes(a.getAttribute("href")?.replace(".html", ""))) a.closest("li").classList.add("passed");
}
