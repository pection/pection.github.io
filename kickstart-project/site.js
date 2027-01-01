// Small helpers shared by every page. The pages can still be read without them.
{
  // The way home. Every page has the same top bar in its HTML. This adds a "Home" link to it, which goes to the front of
  // the project, and on a phone it moves the links to a bar at the bottom and a menu. site.css has both styles.
  const doc = document.documentElement, ROOT = new URL(".", document.currentScript.src).href;
  doc.classList.add("app");
  const say = (en, th) => `<span lang="en">${en}</span><span lang="th">${th}</span>`;
  const icon = (d) => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const HOUSE = "M4 11l8-7 8 7v9h-5v-6H9v6H4z", GRID = "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", LINES = "M4 7h16M4 12h16M4 17h16", GO = "M9 5l7 7-7 7";
  // The two links that get a place at the bottom are the first two that fit here. The others are in the menu.
  const KINDS = [
    [/wiki\.html$/, "M3 7h18v11H3zM3 11h18"], [/#(try|find)$/, "M11 4a7 7 0 1 0 0 14 7 7 0 1 0 0-14M16 16l4.500 4.500"],
    [/learn\/(index\.html)?$|#(lessons|weeks|seven)$/, "M12 6c-2-1.500-5-2-8-2v14c3 0 6 .5 8 2 2-1.500 5-2 8-2V4c-3 0-6 .5-8 2zM12 6v14"], [/papers\/(index\.html)?$/, "M6 3h9l4 4v14H6zM15 3v4h4M9.500 12h6M9.500 16h6"], [/diary\/(index\.html)?$/, "M5 4h11l3 3v13H5zM9 10h6M9 14h6"],
    [/#plan$/, "M4 6l1.500 1.500L8 5M4 13l1.500 1.500L8 12M4 20l1.500 1.500L8 19M12 6.500h8M12 13.500h8M12 20.500h8"], [/#(live|day|results|cost)$/, "M4 19h16M6 15l4-5 4 3 5-7"],
    [/compare\.html$/, "M3 6h8v12H3zM13 6h8v12h-8z"], [/#run$/, "M7 4l12 8-12 8z"], [/#(how|shape)$/, "M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0"], [/#(read|rules|files)$/, "M6 3h9l4 4v14H6zM10 12h5M10 16h5"],
  ];
  const plain = (url) => url.replace(/index\.html(?=$|#|\?)/, "").replace(/\?.*$/, "").replace(/#.*$/, "");

  addEventListener("DOMContentLoaded", () => {
    const bar = document.querySelector(".nav .in"), brand = bar?.querySelector(".brand");
    if (!brand) return;
    const rest = plain(location.href).slice(ROOT.length), folder = rest.includes("/") ? rest.split("/")[0] + "/" : "";
    const home = `${ROOT}${folder}index.html`, here = (url) => plain(url) === plain(location.href), front = here(home);
    let nav = bar.querySelector("nav");
    if (!nav) { nav = document.createElement("nav"); nav.setAttribute("aria-label", "Pages / หน้า"); brand.after(nav); }
    const links = [...nav.querySelectorAll("a")];
    const top = document.createElement("a");
    top.className = "home"; top.href = home; top.innerHTML = icon(HOUSE) + say("Home", "หน้าแรก");
    if (front) top.setAttribute("aria-current", "page");
    nav.prepend(top);
    const name = brand.querySelector("b");
    if (name) name.innerHTML = `<a href="${home}">${name.innerHTML}</a>`;

    // The bar at the bottom
    const dock = document.createElement("nav");
    dock.className = "dock"; dock.setAttribute("aria-label", "Main places / เมนูหลัก");
    const add = (href, d, text, now) => { const a = document.createElement("a"); a.href = href; a.innerHTML = icon(d) + text; if (now) a.setAttribute("aria-current", "page"); dock.append(a); };
    add(home, HOUSE, say("Home", "หน้าแรก"), front);
    const ranked = links.map((a, i) => ({ a, i, k: KINDS.findIndex(([test]) => test.test(a.href)) })).filter((x) => x.k >= 0).sort((x, y) => x.k - y.k);
    for (const { a, k } of ranked.slice(0, 2).sort((x, y) => x.i - y.i)) add(a.href, KINDS[k][1], a.innerHTML, !a.hash && here(a.href));
    if (folder) add(`${ROOT}index.html`, GRID, say("Projects", "โปรเจกต์"));
    const more = document.createElement("button");
    more.type = "button"; more.setAttribute("aria-haspopup", "dialog"); more.innerHTML = icon(LINES) + say("Menu", "เมนู");
    dock.append(more);

    // The menu: every link of the top bar, the other projects and the main site
    const menu = document.createElement("dialog"), others = document.querySelector("nav.others"), row = (href, html) => `<a href="${href}">${html}${icon(GO)}</a>`;
    menu.className = "menu"; menu.setAttribute("aria-label", "Menu / เมนู");
    menu.innerHTML = `<header><h2>${name ? name.firstElementChild.innerHTML : say("Menu", "เมนู")}</h2><button type="button" class="btn">${say("Close", "ปิด")}</button></header>
      <div class="list">${row(home, say("Home", "หน้าแรก"))}${links.map((a) => row(a.href, `<span>${a.innerHTML}</span>`)).join("")}</div>
      <h3>${say("Other projects", "โปรเจกต์อื่น")}</h3>${others ? `<div class="others">${others.innerHTML}</div>` : ""}
      <div class="list">${folder ? row(`${ROOT}index.html`, say("All projects", "โปรเจกต์ทั้งหมด")) : ""}${row("https://pection.github.io/", say("Main site", "เว็บหลัก"))}</div>`;
    more.addEventListener("click", () => { menu.showModal(); menu.scrollTop = 0; });
    menu.addEventListener("click", (e) => { if (e.target === menu || e.target.closest("a,header button")) menu.close(); });
    document.body.append(dock, menu);

    // On the front page of a project the long texts further down start short on a phone
    const small = matchMedia("(max-width:960px)");
    const unfold = (box) => { box.classList.remove("fold"); box.querySelector(":scope>.more")?.remove(); };
    const fold = () => {
      if (!small.matches || !front || !folder) return;
      small.removeEventListener("change", fold);
      const parts = [...document.querySelectorAll("main>section")].slice(3).filter((s) => s.matches(".sec:not(.warn,#run)") && s.offsetHeight > 640 && !s.querySelector("form,input,canvas,.console,.ticket,button:not(.copy)"));
      for (const s of parts) {
        if (!s.querySelector(":scope>.in")) continue;
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn more"; b.innerHTML = say("Read on", "อ่านต่อ");
        b.addEventListener("click", () => unfold(s));
        s.classList.add("fold"); s.append(b);
        s.firstElementChild.addEventListener("focusin", () => unfold(s), { once: true });
      }
    };
    const reach = (hash) => {
      let goal = null;
      try { goal = hash.length > 1 ? document.getElementById(decodeURIComponent(hash.slice(1))) : null; } catch {}
      const box = goal?.closest(".fold");
      if (box) { unfold(box); goal.scrollIntoView(); }
    };
    small.addEventListener("change", fold);
    fold();
    reach(location.hash);
    addEventListener("hashchange", () => reach(location.hash));
    document.addEventListener("click", (e) => { const a = e.target.closest?.("a[href*='#']"); if (a && here(a.href)) reach(a.hash); });
  });
}
{
  // Put the public repo address here after it is created, for example "https://github.com/<name>/<repo>".
  // Every "Code" button stays hidden until then, so no page has a broken link.
  const REPO = "";

  const label = (en, th) => `<span lang="en">${en}</span><span lang="th">${th}</span>`;
  addEventListener("DOMContentLoaded", () => {
    if (REPO) for (const a of document.querySelectorAll("[data-code]")) {
      a.href = `${REPO}/tree/main/${a.dataset.code}`;
      a.hidden = false;
    }
    for (const box of document.querySelectorAll(".cmd")) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "copy";
      button.innerHTML = label("Copy", "คัดลอก");
      button.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(box.querySelector("pre").textContent.trim());
          button.innerHTML = label("Copied", "คัดลอกแล้ว");
        } catch {
          button.innerHTML = label("Select it by hand", "กรุณาเลือกข้อความเอง");
        }
        setTimeout(() => { button.innerHTML = label("Copy", "คัดลอก"); }, 2000);
      });
      box.append(button);
    }
  });
}
