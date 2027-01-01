// Moves the pictures of a lesson. A shape that keeps its id glides from scene to scene, a new one pops in.
// The data comes from learn/stories and was checked by story.py, so nothing is checked again here.
(() => {
const UNIT = 60, calm = matchMedia("(prefers-reduced-motion: reduce)");
const lang = () => document.documentElement.dataset.lang;
const $ = (selector, root = document) => root.querySelector(selector);

function make(tag, attributes = {}, parent = null) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  parent?.append(node);
  return node;
}

/** Both languages as text. site.css shows the chosen one. A [[technical word]] becomes a button that explains it. */
const MARK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
function speak(node, say) {
  node.replaceChildren(...["en", "th"].map((l) => {
    const span = Object.assign(document.createElement("span"), { lang: l });
    let end = 0;
    for (const m of say[l].matchAll(MARK)) {
      const term = Object.assign(document.createElement("button"), { type: "button", className: "term", textContent: m[2] ?? m[1] });
      term.dataset.term = m[1];
      span.append(say[l].slice(end, m.index), term);
      end = m.index + m[0].length;
    }
    span.append(say[l].slice(end));
    return span;
  }));
  return node;
}

/** SVG text does not wrap, so a line break in the story starts a new line. It is centred on y. */
function write(parent, say, size, y = 0) {
  for (const l of ["en", "th"]) {
    const lines = say[l].split("\n"), gap = size * 1.3;
    const text = make("text", { lang: l, "font-size": size }, parent);
    lines.forEach((line, n) => {
      make("tspan", { x: 0, y: y + (n - (lines.length - 1) / 2) * gap + size * 0.35 }, text).textContent = line;
    });
  }
}

const shown = (s, value) => `${s.before ?? ""}${value.toFixed(s.digits ?? 0).replace("-", "−")}${s.after ?? ""}`;

/** For each kind: draw it once, and return the function that puts numbers into it. */
const KINDS = {
  icon(node, s) {
    const use = make("use", { href: `#i-${s.of}` }, make("g", { class: s.feel ?? "" }, node));
    if (s.say) write(node, s.say, 24, s.size * UNIT / 2 + 20);
    return ({ size }) => {
      for (const side of ["width", "height"]) use.setAttribute(side, size * UNIT);
      for (const side of ["x", "y"]) use.setAttribute(side, -size * UNIT / 2);
    };
  },
  text(node, s) {
    write(make("g", { class: s.feel ?? "" }, node), s.say, s.size);
    return () => {};
  },
  number(node, s) {
    const text = make("text", { "font-size": s.size, y: s.size * 0.35 }, make("g", { class: s.feel ?? "" }, node));
    return ({ value }) => { text.textContent = shown(s, value); };
  },
  dot(node, s) {
    const circle = make("circle", { class: s.feel ?? "" }, node);
    return ({ r }) => circle.setAttribute("r", r * UNIT);
  },
  box(node, s) {
    const rect = make("rect", { rx: (s.round ?? 0.2) * UNIT }, node);
    if (s.say) write(node, s.say, s.size);
    return ({ w, h }) => {
      for (const [name, value] of [["width", w], ["height", h], ["x", -w / 2], ["y", -h / 2]]) rect.setAttribute(name, value * UNIT);
    };
  },
  bar(node, s) {
    const rect = make("rect", { rx: 6 }, node);
    const top = "value" in s && make("text", { "font-size": 28, class: "ink" }, node);
    if (s.say) write(make("g", { class: "ink" }, node), s.say, 24, 22);
    return ({ w, h, value }) => {
      for (const [name, size] of [["width", w], ["height", h], ["x", -w / 2], ["y", -h]]) rect.setAttribute(name, size * UNIT);
      if (!top) return;
      top.setAttribute("y", -h * UNIT - 10);
      top.textContent = shown(s, value);
    };
  },
  grid(node, s) {
    const side = s.cell * UNIT, wide = s.across * side, high = (s.levels.length / s.across) * side;
    make("rect", { x: -wide / 2, y: -high / 2, width: wide, height: high, rx: 5, class: "back" }, node);
    const tiles = s.levels.map((level, n) => {
      const x = (n % s.across) * side - wide / 2, y = Math.floor(n / s.across) * side - high / 2;
      const tile = make("rect", { x: x + 1, y: y + 1, width: side - 2, height: side - 2, rx: Math.min(4, side / 8) }, node);
      if (s.labels) make("text", { x: x + side / 2, y: y + side * 0.64, "font-size": side * 0.4, class: level > 0.55 ? "on" : "ink" }, node).textContent = s.labels[n];
      return tile;
    });
    return ({ levels }) => tiles.forEach((tile, n) => tile.setAttribute("fill-opacity", levels[n]));
  },
  line(node, s) {
    const path = make("path", { class: s.dash ? "dash" : "", "stroke-width": s.thick ?? 5 }, node);
    const head = s.arrow && make("path", { class: "head" }, node);
    return ({ x, y, x2, y2 }) => {
      const [a, b, c, d] = [x, y, x2, y2].map((n) => n * UNIT), far = Math.hypot(c - a, d - b) || 1;
      const [i, j] = [(c - a) / far, (d - b) / far], size = Math.min(far, 10 + (s.thick ?? 5) * 1.6);
      const cut = s.arrow ? size * 0.7 : 0;
      path.setAttribute("d", `M${a} ${b}L${c - i * cut} ${d - j * cut}`);
      if (head) head.setAttribute("d", `M${c} ${d}L${c - i * size - j * size * 0.55} ${d - j * size + i * size * 0.55}L${c - i * size + j * size * 0.55} ${d - j * size - i * size * 0.55}Z`);
    };
  },
  curve(node, s) {
    const path = make("path", { pathLength: 1, "stroke-width": s.thick ?? 5, class: s.dash ? "dash" : "" }, node);
    return ({ points, grow }) => {
      path.setAttribute("d", points.reduce((d, n, i) => d + (i ? (i % 2 ? " " : "L") : "M") + n * UNIT, ""));
      if (!s.dash) path.setAttribute("stroke-dasharray", grow < 1 ? `${grow} 2` : "none");
    };
  },
};

const MOVES = ["x", "y", "x2", "y2", "w", "h", "r", "size", "turn", "value", "fade", "pop", "grow"];
const numbers = (s) => {
  const out = { fade: 1, pop: 1, grow: 1, turn: 0 };
  for (const key of MOVES) if (typeof s[key] === "number") out[key] = s[key];
  for (const list of ["points", "levels"]) if (s[list]) out[list] = s[list];
  return out;
};
/** How a new shape starts: bars and lines grow, a curve is drawn, the rest pops. */
const before = (s, to) => ({
  bar: { ...to, h: 0, value: 0 }, line: { ...to, x2: to.x, y2: to.y }, curve: { ...to, grow: 0, fade: s.dash ? 0 : to.fade },
}[s.is] ?? { ...to, pop: 0.3, fade: 0 });

const mix = (a, b, t) => a + (b - a) * t;
const glide = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const spring = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

class Stage {
  constructor(svg) {
    this.svg = svg;
    this.shapes = new Map();
  }

  show(draw, ground, quick = calm.matches) {
    const start = performance.now(), stay = new Set(draw.map((s) => s.id));
    if (ground) this.svg.dataset.ground = ground;
    for (const [id, item] of this.shapes) if (!stay.has(id)) this.leave(id, item, quick);
    let fresh = 0;
    for (const s of draw) {
      let item = this.shapes.get(s.id), isNew = false;
      const same = (key) => JSON.stringify(item.s[key]) === JSON.stringify(s[key]);
      const to = numbers(s);
      if (!item || !["is", "of", "say", "feel", "digits", "before", "after", "dash", "arrow", "round", "thick", "cell", "across", "labels"].every(same) || (s.is !== "icon" && !same("size")) || ["points", "levels"].some((list) => s[list]?.length !== item.s[list]?.length)) {
        const old = item;
        const node = make("g", {}, this.svg);
        isNew = !old || old.s.is !== s.is;
        // New words on the same shape: it keeps its place and only the words change.
        item = { node, now: isNew ? before(s, to) : { ...to, ...old.now, ...(to.points && { points: to.points }), ...(to.levels && { levels: to.levels }) }, put: KINDS[s.is](node, s) };
        old?.node.remove();
        this.shapes.set(s.id, item);
      }
      Object.assign(item, { s, to, from: { ...item.now } });
      item.node.setAttribute("class", `shape k-${s.is} c-${s.color ?? (["icon", "text", "number"].includes(s.is) ? "ink" : "blue")}`);
      item.pops = isNew;
      item.start = start + (s.wait ?? (isNew ? 0.25 + 0.09 * fresh++ : 0)) * 1000;
      this.svg.append(item.node); // the order in the story is the order on the stage
    }
    cancelAnimationFrame(this.frame);
    const tick = (now) => {
      let busy = false;
      for (const item of this.shapes.values()) {
        const t = quick ? 1 : Math.min(1, Math.max(0, (now - item.start) / (item.pops ? 600 : 900)));
        busy ||= t < 1;
        this.put(item, t);
      }
      if (busy) this.frame = requestAnimationFrame(tick);
    };
    tick(start);
  }

  put(item, t) {
    const { from, to, now, s } = item, soft = glide(t), jump = item.pops ? spring(t) : soft;
    for (const key in to) {
      if (Array.isArray(to[key])) now[key] = to[key].map((n, i) => mix(from[key][i], n, soft));
      else now[key] = mix(from[key] ?? to[key], to[key], key === "pop" ? jump : soft);
    }
    const place = s.is === "line" || s.is === "curve" ? "" : `translate(${now.x * UNIT} ${now.y * UNIT}) rotate(${now.turn}) scale(${now.pop})`;
    item.node.setAttribute("transform", place);
    item.node.setAttribute("opacity", now.fade);
    item.put(now);
  }

  leave(id, { node }, quick) {
    this.shapes.delete(id);
    if (quick) return node.remove();
    node.animate([{ opacity: node.getAttribute("opacity") }, { opacity: 0 }], 300).finished.then(() => node.remove());
  }
}
window.Stage = Stage; // look.py draws every scene at once with it

// A cover is one scene on another page, for example on the list of papers. It is drawn when the reader gets there.
for (const svg of document.querySelectorAll("svg[data-cover]")) {
  new IntersectionObserver(([seen], self) => {
    if (!seen.isIntersecting) return;
    self.disconnect();
    const { ground, draw } = JSON.parse(svg.dataset.cover);
    new Stage(svg).show(draw, ground);
  }, { threshold: 0.1 }).observe(svg);
}
if (!$("#story")) return;

const story = JSON.parse($("#story").textContent);
const pip = (n) => `<i${n ? ` class="${n}"` : ""}></i>`;

// ---- Technical words: listed under each picture, and explained everywhere else when somebody asks
function define(list, text) {
  const names = [...new Set([...text.matchAll(MARK)].map((m) => m[1]))];
  list.replaceChildren(...names.map((name) => {
    const row = document.createElement("div");
    row.append(Object.assign(document.createElement("dt"), { textContent: name, lang: "en", className: "keep" }), speak(document.createElement("dd"), story.words[name]));
    return row;
  }));
}
if (story.words) {
  const note = Object.assign(document.createElement("dl"), { id: "term", className: "terms", popover: "auto" });
  document.body.append(note);
  document.addEventListener("click", ({ target }) => {
    const term = target.closest?.(".term");
    if (!term) return;
    define(note, `[[${term.dataset.term}]]`);
    note.showPopover();
    const at = term.getBoundingClientRect(), box = note.getBoundingClientRect(), edge = 12;
    note.style.left = `${Math.max(edge, Math.min(at.left, innerWidth - box.width - edge))}px`;
    note.style.top = `${at.bottom + box.height + edge > innerHeight - 70 ? Math.max(edge, at.top - box.height - 8) : at.bottom + 8}px`;
  });
  addEventListener("scroll", () => note.hidePopover(), { passive: true });
}

// ---- Watch
const watch = $("#watch"), stage = new Stage($(".stage", watch)), captions = [...$(".captions", watch).children];
let scene = -1, timer = 0;
function go(n, by = "hand") {
  if (by === "hand") auto(false);
  scene = Math.max(0, Math.min(n, story.scenes.length - 1));
  const { draw, ground } = story.scenes[scene];
  stage.show(draw, ground);
  captions.forEach((caption, i) => { caption.hidden = i !== scene; });
  if (story.words) define($(".terms", watch), story.scenes[scene].say.en);
  $(".back", watch).disabled = scene === 0;
  $(".pips", watch).innerHTML = captions.map((_, i) => pip(i === scene ? "on" : i < scene ? "done" : "")).join("");
}
function auto(on) {
  clearTimeout(timer);
  $(".auto", watch).setAttribute("aria-pressed", on);
  if (!on) return;
  // Time to look, then time to read. Thai has no spaces, so letters are counted.
  const wait = 2500 + story.scenes[scene].say[lang()].length * 60;
  timer = setTimeout(() => {
    if (scene === captions.length - 1) return auto(false);
    go(scene + 1, "auto");
    auto(true);
  }, wait);
}
watch.classList.add("live");
for (const part of [$(".steps", watch), $(".pips", watch), $("#play"), $("#prove")]) part.hidden = false;
$(".back", watch).addEventListener("click", () => go(scene - 1));
$(".next", watch).addEventListener("click", () => {
  if (scene < captions.length - 1) return go(scene + 1);
  auto(false);
  $("#play").scrollIntoView();
});
$(".auto", watch).addEventListener("click", () => {
  if (timer && $(".auto", watch).getAttribute("aria-pressed") === "true") return auto(false);
  if (scene === captions.length - 1) go(0);
  auto(true);
});
watch.addEventListener("keydown", (event) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
  if (step) go(scene + step);
});

// ---- Try it
const play = $("#play"), toy = new Stage($(".stage", play)), slider = $("input", play);
function set() {
  const step = story.play.steps[slider.value], won = Number(slider.value) === story.play.goal;
  toy.show(step.draw, won ? "mint" : "sky");
  speak($(".slide b", play), step.name);
  speak($(".now", play), step.say);
  $(".win", play).hidden = !won;
  slider.setAttribute("aria-valuetext", step.name[lang()]);
}
slider.addEventListener("input", set);

// The first picture waits until the reader can see it.
for (const [part, first] of [[watch, () => go(0)], [play, set]]) {
  captions.forEach((caption, i) => { caption.hidden = i > 0; });
  new IntersectionObserver(([seen], self) => {
    if (!seen.isIntersecting) return;
    self.disconnect();
    first();
  }, { threshold: 0.25 }).observe($(".stage", part));
}

// ---- Prove it: an idea leaves the queue only when it was answered right
const card = $("#prove .card");
const right = new Set(), turn = story.quiz.map(() => 0);
let queue = story.quiz.map((_, n) => n);
const button = (say, kind, act) => {
  const b = speak(document.createElement("button"), say);
  b.type = "button";
  b.className = kind;
  b.addEventListener("click", () => act(b));
  return b;
};
const paragraph = (say, kind) => Object.assign(speak(document.createElement("p"), say), { className: kind });

function ask() {
  $("#prove .pips").innerHTML = story.quiz.map((_, n) => pip(right.has(n) ? "done" : n === queue[0] ? "on" : "")).join("");
  if (!queue.length) return finish();
  const n = queue[0], idea = story.quiz[n], question = idea.tries[turn[n] % idea.tries.length];
  const options = document.createElement("div");
  options.className = "options";
  const answer = (choice, b) => {
    for (const other of options.children) other.disabled = true;
    b.classList.add(choice.right ? "right" : "wrong");
    queue.shift();
    turn[n] += 1;
    if (choice.right) right.add(n);
    else queue.push(n);
    const next = document.createElement("div");
    next.className = "steps";
    next.append(button(choice.right ? { en: "Go on", th: "ไปต่อ" } : { en: "New question", th: "คำถามใหม่" }, "btn go", ask));
    if (!choice.right) next.append(button({ en: "Show me again", th: "ขอดูภาพอีกครั้ง" }, "btn", () => { go(idea.scene - 1); watch.scrollIntoView(); }));
    card.append(paragraph(choice.right ? question.because : choice.why, `verdict ${choice.right ? "right" : "wrong"}`), next);
    next.firstChild.focus({ preventScroll: true });
  };
  options.append(...question.choices.map((choice) => [Math.random(), choice]).sort(([a], [b]) => a - b)
    .map(([, choice]) => button(choice.say, "option", (b) => answer(choice, b))));
  card.replaceChildren(paragraph(question.ask, "question"), options);
}

function finish() {
  card.replaceChildren(
    paragraph({ en: "You got every idea right.", th: "ตอบถูกครบทุกเรื่องแล้ว" }, "question"),
    paragraph(story.after ?? { en: "Now read the full lesson below. It says the same thing with math and code.", th: "ต่อไปลองอ่านบทเรียนเต็มด้านล่าง เรื่องเดียวกัน แต่เล่าด้วยสูตรและโค้ด" }, ""),
    button({ en: "Ask me again", th: "ถามใหม่อีกรอบ" }, "btn", () => { right.clear(); queue = story.quiz.map((_, n) => n); ask(); }),
  );
  card.classList.add("passed");
  try {
    const passed = new Set(JSON.parse(localStorage.getItem("passed") ?? "[]"));
    localStorage.setItem("passed", JSON.stringify([...passed.add(story.page)]));
  } catch {} // private windows have no storage, the lesson still works
}
ask();
})();
