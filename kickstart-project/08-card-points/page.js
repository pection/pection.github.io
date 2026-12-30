// Everything that moves on the pages of this project. The wallet stays in this browser and is sent nowhere.
{
  const read = () => { try { return new Set(JSON.parse(localStorage.getItem("my-cards") || "[]")); } catch { return new Set(); } };
  const all = (query, from = document) => [...from.querySelectorAll(query)], one = (id) => document.getElementById(id);
  const both = (en, th) => `<span lang="en">${en}</span><span lang="th">${th}</span>`;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const today = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); // the date in Thailand
  let mine = read(), after = [];

  // The wallet
  const stars = () => {
    for (const b of all("[data-star]")) b.setAttribute("aria-pressed", mine.has(b.dataset.star));
    for (const run of after) run();
  };
  const keep = () => { try { localStorage.setItem("my-cards", JSON.stringify([...mine])); } catch {} stars(); };
  for (const b of all("[data-star]")) b.addEventListener("click", () => {
    mine.has(b.dataset.star) ? mine.delete(b.dataset.star) : mine.add(b.dataset.star);
    keep();
  });
  const held = () => WIKI.cards.filter((c) => mine.has(c.slug));

  // Offers leave after their last day
  for (const el of all("[data-until]")) {
    const left = Math.round((Date.parse(el.dataset.until) - Date.parse(today)) / 864e5);
    el.hidden = left < 0;
    const says = el.querySelector(".left");
    if (says && left <= 31) {
      says.innerHTML = left === 0 ? both("last day", "วันสุดท้าย") : left === 1 ? both("1 day left", "เหลืออีก 1 วัน") : both(`${left} days left`, `เหลืออีก ${left} วัน`);
      if (left <= 7) el.classList.add("soon");
    }
  }
  for (const list of all(".tickets")) {
    const none = list.parentElement.querySelector(".nothing");
    if (none) none.hidden = all(".ticket:not([hidden])", list).length > 0;
  }

  for (const b of all("[data-past]")) b.hidden = b.dataset.past >= today; // a benefit whose own last day has passed

  // The gallery
  const find = one("find");
  if (find) {
    const onlyMine = one("mine"), wallet = one("wallet");
    let net = "", bank = new URLSearchParams(location.search).get("bank") || "";
    if (!one(bank)) bank = "";
    const filter = () => {
      const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), own = onlyMine.getAttribute("aria-pressed") === "true";
      let shown = 0;
      for (const li of all(".gallery>li")) {
        li.hidden = !(words.every((w) => li.dataset.find.includes(w)) && (!net || li.dataset.net === net) && (!bank || li.closest(".room").id === bank) && (!own || mine.has(li.dataset.card)));
        shown += !li.hidden;
      }
      for (const room of all(".room")) room.hidden = !room.querySelector("li:not([hidden])");
      for (const c of all(".chip[data-bank]")) c.setAttribute("aria-pressed", c.dataset.bank === bank);
      one("count").innerHTML = own && !mine.size ? both("Your wallet is empty. Put a card in it first.", "กระเป๋ายังว่าง เก็บบัตรเข้ากระเป๋าก่อน")
        : shown ? both(`${shown} shown`, `แสดง ${shown} ใบ`) : both("No card fits. Try a shorter word.", "ไม่พบบัตร ลองใช้คำที่สั้นลง");
      const cards = all(".gallery>li").filter((li) => mine.has(li.dataset.card));
      wallet.hidden = !cards.length;
      wallet.querySelector(".pile").innerHTML = cards.slice(-6).map((li) => li.querySelector(".face").outerHTML).join("");
      wallet.querySelector("p").innerHTML = both(`${cards.length} in your wallet`, `ในกระเป๋า ${cards.length} ใบ`);
    };
    find.addEventListener("input", filter);
    for (const b of all(".chip[data-net]")) b.addEventListener("click", () => {
      net = net === b.dataset.net ? "" : b.dataset.net;
      for (const c of all(".chip[data-net]")) c.setAttribute("aria-pressed", c.dataset.net === net);
      filter();
    });
    for (const b of all(".chip[data-bank]")) b.addEventListener("click", () => {
      bank = bank === b.dataset.bank ? "" : b.dataset.bank;
      history.replaceState(null, "", bank ? `?bank=${bank}` : location.pathname);
      filter();
    });
    onlyMine.addEventListener("click", () => { onlyMine.setAttribute("aria-pressed", onlyMine.getAttribute("aria-pressed") !== "true"); filter(); });
    // The picture that was clicked grows into the one on the card page
    for (const a of all(".gallery a")) a.addEventListener("click", () => { a.querySelector(".shelf .face").style.viewTransitionName = `c-${a.closest("li").dataset.card}`; });
    after.push(filter);
  }

  // The picker and its answer
  const form = one("ask");
  if (form) {
    const { amount } = form.elements, picked = (name) => all(`[name=${name}]:checked`, form).map((i) => i.value);
    const deck = all(".deck li"), seek = one("seek");
    const filter = () => {
      const places = [...picked("place"), ...picked("perk")], banks = picked("bank"), words = seek.value.toLowerCase().split(/\s+/).filter(Boolean);
      const named = deck.filter((li) => words.every((w) => li.dataset.find.includes(w)));
      const inBank = (li) => !banks.length || banks.includes(li.dataset.bank), at = (li, where) => suits(WIKI.spots[li.dataset.card], where, today);
      const left = new Set(named.filter((li) => inBank(li) && at(li, places)));
      for (const li of deck) {
        li.hidden = !left.has(li);
        const quotes = left.has(li) ? [...new Set(places.map((p) => WIKI.spots[li.dataset.card][p][1]))] : [];
        li.querySelector(".why").replaceChildren(...quotes.map((q) => { const line = document.createElement("span"); line.textContent = q; return line; }));
      }
      // The number on a filter is how many cards would be left with it
      for (const box of all("[name=place],[name=perk],[name=bank]", form)) {
        const n = named.filter((li) => (box.name === "bank" ? li.dataset.bank === box.value && at(li, places) : inBank(li) && at(li, [...places, box.value]))).length;
        box.parentElement.querySelector(".num").textContent = n;
        box.disabled = !n && !box.checked;
      }
      one("fits").innerHTML = left.size === deck.length ? both(`All ${deck.length} cards`, `บัตรทั้งหมด ${deck.length} ใบ`) : both(`${left.size} of ${deck.length} cards`, `${left.size} จาก ${deck.length} ใบ`);
      one("jump").innerHTML = both(`Show ${left.size} cards`, `ดูบัตร ${left.size} ใบ`);
      one("nofit").hidden = left.size > 0;
      one("reset").hidden = !(places.length || banks.length || words.length);
      document.querySelector(".deck").scrollTop = 0;
    };
    const cards = WIKI.cards.map((c) => ({ ...c, rules: c.rules.filter((r) => !r.until || r.until >= today) }));
    const baht = (n) => n.toLocaleString("en", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
    const names = (g) => `<a href="cards/${g.cards[0].slug}.html">${g.cards[0].name}</a>`
      + (g.cards.length > 1 ? `<small>${both(`and ${g.cards.length - 1} more with the same result`, `และอีก ${g.cards.length - 1} ใบที่ได้เท่ากัน`)}</small>` : "");
    const upTo = (g) => (g.most > g.sure ? `<small>${both(`The bank says “up to”, so at most ${baht(g.most)} baht.`, `ธนาคารใช้คำว่า “สูงสุด” จึงได้ไม่เกิน ${baht(g.most)} บาท`)}</small>` : "");
    let last = "";
    const show = () => {
      const size = Math.min(Math.max(Number(amount.value) || 0, 0), 1e7), chosen = picked("place"), spots = WIKI.places.filter((p) => (chosen.length ? chosen.includes(p.key) : p.key === "other"));
      const wallet = held(), from = wallet.length ? cards.filter((c) => mine.has(c.slug)) : cards;
      const best = (where) => rank(from, size, where.kinds, Number(picked("point")[0])).filter((g) => g.most > 0).slice(0, 4);
      const groups = best(spots[0]), [win, ...rest] = groups, pile = deck.filter((li) => mine.has(li.dataset.card));
      one("pile").innerHTML = pile.slice(-6).map((li) => li.querySelector(".face").outerHTML).join("");
      one("held").innerHTML = pile.length ? both(`${pile.length} in your wallet`, `ในกระเป๋า ${pile.length} ใบ`) : both("Your wallet is empty.", "กระเป๋ายังว่าง");
      const other = pile.length - wallet.length;
      if (other > 0) one("held").innerHTML += `<small>${both(`${other} not from KBank, so not in the sum below`, `${other} ใบไม่ใช่ KBank จึงไม่อยู่ในการคำนวณด้านล่าง`)}</small>`;
      one("clear").hidden = !mine.size;
      const head = `<p class="among">${wallet.length ? both("Most money back, among the KBank cards in your wallet", "ได้คืนมากที่สุด ในบัตร KBank ที่อยู่ในกระเป๋า") : both("Most money back, among all KBank cards. The points of other companies are not worked out yet.", "ได้คืนมากที่สุด ในบัตร KBank ทุกใบ ยังไม่ได้คิดคะแนนของบริษัทอื่น")}</p>`;
      const cost = spots.some((p) => p.kinds.includes("abroad")) ? `<p class="cost">${both(`Paying in another currency can cost up to 2.5%. Here that is ${baht(satang(size * 0.025))} baht.`, `การจ่ายเป็นสกุลเงินอื่นมีค่าความเสี่ยงไม่เกิน 2.5% ยอดนี้คือ ${baht(satang(size * 0.025))} บาท`)}</p>` : "";
      const box = one("answer");
      box.classList.toggle("many", spots.length > 1);
      if (spots.length > 1) { // one line for each place, with the best card there
        box.innerHTML = head + `<ol class="next">${spots.map((p) => { const g = best(p)[0]; return `<li>${g ? g.cards[0].face : "<span></span>"}<div><small>${both(p.en, p.th)}</small><p>${g ? names(g) : both("Nothing back here", "ไม่ได้อะไรคืน")}</p>${g ? upTo(g) : ""}</div><b class="num">${g ? baht(g.sure) : 0}</b></li>`; }).join("")}</ol>` + cost;
        box.style.removeProperty("--tint"); last = "";
        return;
      }
      if (!win) { box.innerHTML = head + `<p class="lede">${both("Nothing back for this payment.", "ไม่ได้อะไรคืนจากยอดนี้")}</p>`; last = ""; return; }
      const slug = win.cards[0].slug, top = Math.max(...groups.map((g) => g.most));
      box.innerHTML = head + `<div class="winner${slug === last ? "" : " new"}"><div class="hold">${win.cards[0].face}</div>
        <div><p class="back"><b class="num">${baht(win.sure)}</b> ${both("baht back", "บาท ที่ได้คืน")}</p><h3>${names(win)}</h3>${upTo(win)}</div></div>`
        + (rest.length ? `<ol class="next">${rest.map((g) => `<li>${g.cards[0].face}<div><p>${names(g)}</p><span class="bar"><i style="width:${(g.sure / top) * 100}%"></i></span>${upTo(g)}</div><b class="num">${baht(g.sure)}</b></li>`).join("")}</ol>` : "") + cost;
      box.style.setProperty("--tint", box.querySelector(".hold .face").style.getPropertyValue("--tint"));
      last = slug;
    };
    form.addEventListener("input", (e) => { if (["seek", "place", "perk", "bank"].includes(e.target.id || e.target.name)) filter(); if (e.target.id !== "seek" && !["perk", "bank"].includes(e.target.name)) show(); });
    one("reset").addEventListener("click", () => { for (const box of all("[name=place]:checked,[name=perk]:checked,[name=bank]:checked", form)) box.checked = false; seek.value = ""; filter(); show(); });
    form.addEventListener("submit", (e) => e.preventDefault());
    for (const b of all("[data-sum]")) b.addEventListener("click", () => { amount.value = b.dataset.sum; show(); });
    one("clear").addEventListener("click", () => { mine = new Set(); keep(); });
    filter();
    after.push(show);
  }

  // The card on its own page turns towards the pointer
  for (const box of calm ? [] : all("[data-tilt]")) {
    box.addEventListener("pointermove", (e) => {
      const r = box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      box.style.setProperty("--ry", `${(x - 0.5) * 22}deg`); box.style.setProperty("--rx", `${(0.5 - y) * 18}deg`);
      box.style.setProperty("--gx", `${x * 100}%`); box.style.setProperty("--gy", `${y * 100}%`);
    });
    box.addEventListener("pointerleave", () => { for (const v of ["--rx", "--ry"]) box.style.removeProperty(v); });
  }

  // The tab of the part you are reading
  const tabs = all(".tabs a");
  if (tabs.length) {
    const parts = tabs.map((a) => document.querySelector(a.getAttribute("href")));
    const mark = () => {
      const end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
      const now = end ? parts.length - 1 : Math.max(0, parts.findLastIndex((p) => p.getBoundingClientRect().top < 190));
      tabs.forEach((a, i) => { i === now ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"); });
    };
    addEventListener("scroll", mark, { passive: true });
    mark();
  }
  stars();
}
