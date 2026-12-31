// Everything that moves on the pages of this project. The wallet stays in this browser and is sent nowhere.
{
  const read = () => { try { return new Set(JSON.parse(localStorage.getItem("my-cards") || "[]")); } catch { return new Set(); } };
  const all = (query, from = document) => [...from.querySelectorAll(query)], one = (id) => document.getElementById(id);
  const both = (en, th) => `<span lang="en">${en}</span><span lang="th">${th}</span>`;
  // Official words, [Thai, our English], put in as plain text
  const words = (box, [th, en]) => box.replaceChildren(...[["en", en], ["th", th]].map(([lang, text]) => { const s = document.createElement("span"); s.lang = lang; s.textContent = text; return s; }));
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

  // The cards to compare, at most four. A bar at the bottom shows them on every page but the comparison itself.
  const MOST = 4, BASE = new URL(".", document.currentScript.src).href, slugs = (list) => [...new Set(list)].filter((c) => /^[a-z0-9-]+$/.test(c)).slice(0, MOST);
  const rivals = {
    list: (() => { try { return slugs(JSON.parse(localStorage.getItem("compare-cards") || "[]")); } catch { return []; } })(),
    set(list) { rivals.list = slugs(list); try { localStorage.setItem("compare-cards", JSON.stringify(rivals.list)); } catch {} rivals.show(); },
    link: () => `${BASE}compare.html?cards=${rivals.list.join(",")}`,
    show(full = false) {
      for (const b of all("[data-vs]")) b.setAttribute("aria-pressed", rivals.list.includes(b.dataset.vs));
      if (!tray) return;
      const n = rivals.list.length;
      tray.hidden = !n;
      document.documentElement.classList.toggle("tray", n > 0);
      tray.querySelector(".pile").innerHTML = rivals.list.map((c) => `<span class="face"><img src="${BASE}img/${c}.webp" alt=""></span>`).join("");
      tray.querySelector("p").innerHTML = full ? both("Four cards at most. Take one away first.", "เทียบได้ไม่เกิน 4 ใบ เอาออกก่อนหนึ่งใบ") : n > 1 ? both(`${n} cards to compare`, `เทียบ ${n} ใบ`) : both("Add one more card to compare", "เลือกอีกหนึ่งใบเพื่อเทียบ");
      const go = tray.querySelector("a");
      go.hidden = n < 2;
      go.href = rivals.link();
    },
  };
  const tray = one("vs") ? null : document.createElement("div");
  if (tray) {
    tray.className = "wallet rivalbar";
    tray.hidden = true;
    tray.innerHTML = `<div class="in"><div class="pile"></div><p role="status"></p><button type="button" class="link">${both("Clear", "ล้าง")}</button><a class="btn go">${both("Compare", "เทียบเลย")}</a></div>`;
    tray.querySelector("button").addEventListener("click", () => rivals.set([]));
    document.body.append(tray);
  }
  document.addEventListener("click", (e) => {
    const slug = e.target.closest("[data-vs]")?.dataset.vs;
    if (!slug) return;
    const has = rivals.list.includes(slug);
    if (!has && rivals.list.length === MOST) return rivals.show(true);
    rivals.set(has ? rivals.list.filter((c) => c !== slug) : [...rivals.list, slug]);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); }); // back from the comparison, where the list may have changed

  // A picture of a card that turns towards the mouse or a finger, with the Atropos library in lib/
  const tilt = (box) => {
    const face = box.querySelector(".face"), shell = document.createElement("div");
    if (calm || !window.Atropos || !face) return { destroy() {} };
    shell.className = `atropos${face.classList.contains("tall") ? " tall" : ""}`;
    shell.innerHTML = '<div class="atropos-scale"><div class="atropos-rotate"><div class="atropos-inner"></div></div></div>';
    face.replaceWith(shell);
    shell.querySelector(".atropos-inner").append(face);
    return Atropos({ el: shell, rotateTouch: "scroll-y", activeOffset: 26, rotateXMax: 13, rotateYMax: 13, shadow: false, highlight: false });
  };
  globalThis.Cards = { both, tilt, today, rivals };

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
  for (const el of all("[data-start]")) el.hidden = el.dataset.start <= today; // an offer that has not begun says so

  // The offers of the front page: a few at first, or those of one company
  const more = one("moreoffers");
  if (more) {
    const offers = all("#promos .ticket").filter((el) => !el.hidden);
    let giver = "", whole = false;
    const lay = () => {
      const those = offers.filter((el) => !giver || el.dataset.bank === giver), few = giver || whole ? those.length : 9;
      for (const el of offers) el.hidden = !those.slice(0, few).includes(el);
      more.hidden = those.length <= few;
      more.innerHTML = both(`Show all ${those.length} offers`, `ดูโปรทั้งหมด ${those.length} รายการ`);
    };
    for (const b of all("[data-giver]")) {
      const n = offers.filter((el) => el.dataset.bank === b.dataset.giver).length;
      b.hidden = !n;
      b.querySelector(".num").textContent = n;
      b.addEventListener("click", () => {
        giver = giver === b.dataset.giver ? "" : b.dataset.giver;
        for (const c of all("[data-giver]")) c.setAttribute("aria-pressed", c.dataset.giver === giver);
        lay();
      });
    }
    more.addEventListener("click", () => { whole = true; lay(); });
    lay();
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
      one("count").innerHTML = own && !mine.size ? both("Nothing here yet. Open a card and press “I have this card”.", "ยังไม่มีบัตร เปิดบัตรแล้วกด “ฉันมีบัตรนี้”")
        : shown ? both(`${shown} shown`, `แสดง ${shown} ใบ`) : both("No card fits. Try a shorter word.", "ไม่พบบัตร ลองใช้คำที่สั้นลง");
      const cards = all(".gallery>li").filter((li) => mine.has(li.dataset.card));
      wallet.hidden = !cards.length;
      wallet.querySelector(".pile").innerHTML = cards.slice(-6).map((li) => li.querySelector(".face").outerHTML).join("");
      wallet.querySelector("p").innerHTML = both(`You have ${cards.length} of these cards`, `คุณมีบัตรเหล่านี้ ${cards.length} ใบ`);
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
    const { amount, low, high } = form.elements, picked = (name) => all(`[name=${name}]:checked`, form).map((i) => i.value);
    const list = document.querySelector(".deck"), deck = all("li", list), seek = one("seek");
    const cards = WIKI.cards.map((c) => ({ ...c, rules: c.rules.filter((r) => !r.until || r.until >= today) })), known = new Map(cards.map((c) => [c.slug, c]));
    const baht = (n) => n.toLocaleString("en", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
    const size = () => Math.min(Math.max(Number(amount.value) || 0, 0), 1e7), point = () => Number(picked("point")[0]);
    // Where the money is spent. Coffee is a wish and a place at the same time. With nothing chosen it is an ordinary shop.
    const spots = () => {
      const chosen = [...picked("place"), ...picked("perk").filter((p) => p === "coffee")];
      return WIKI.places.filter((p) => (chosen.length ? chosen.includes(p.key) : p.key === "other"));
    };
    // A card fits when its lowest salary lies between the two amounts, and when it needs no invitation or certain customer group
    const read = (box) => Math.max(Number(box.value) || 0, 0), span = () => [read(low), read(high)], asked = () => read(low) > 0 || read(high) > 0;
    const opens = (slug, [from, to]) => { const [least, limited] = WIKI.salary[slug]; return !limited && least >= from && (!to || least <= to) && !slug.startsWith("citi-"); };
    const tellFloor = (box, [from, to]) => {
      const n = deck.filter((li) => opens(li.dataset.card, [0, to]) && !opens(li.dataset.card, [from, to])).length, wrong = to > 0 && from > to;
      box.hidden = !from || (!n && !wrong);
      box.innerHTML = wrong ? both("“From” is higher than “to”, so no card fits.", "ช่อง “ตั้งแต่” มากกว่าช่อง “ถึง” จึงไม่มีบัตรที่ตรง")
        : both(`${n} cards that ask for less than ${baht(from)} baht are hidden.`, `ซ่อน ${n} ใบที่ขอรายได้ไม่ถึง ${baht(from)} บาท`) + ` <button type="button" class="link" data-wide>${both("Show them too", "แสดงด้วย")}</button>`;
    };
    const income = (slug) => {
      const [low, limited] = WIKI.salary[slug];
      return (low ? both(`From ${baht(low)} baht a month`, `ตั้งแต่ ${baht(low)} บาทต่อเดือน`) : both("No amount stated", "ไม่ได้ระบุจำนวน"))
        + (limited ? `<small>${both("Also needs an invitation or a certain customer group", "ต้องได้รับเชิญหรือเป็นกลุ่มลูกค้าที่กำหนดด้วย")}</small>` : "");
    };
    const fits = (rules, where) => rules.filter((r) => r.where.some((w) => where.kinds.includes(w)));

    // What one card gives: baht at every chosen place together, points that nobody has priced, and the sentences behind it
    const value = (slug) => {
      const card = known.get(slug), swap = WIKI.swap[slug]?.points;
      const sum = { sure: 0, most: 0, loose: 0, points: [0, 0], miles: [0, 0], quotes: new Map(), rated: false };
      for (const where of card ? spots() : []) {
        const mine = fits(card.rules, where), [sure, most] = back(mine, size(), where.kinds, point());
        const loose = mine.filter((r) => r.unit === "other").map((r) => Math.floor(size() / r.per) * r.points);
        for (const [k, got] of [["points", points(mine, size(), where.kinds)], ["miles", miles(mine, size(), where.kinds, swap)]]) got.forEach((n, i) => { sum[k][i] += n; });
        sum.rated ||= mine.length > 0; sum.sure += sure; sum.most += most; sum.loose += Math.max(0, ...loose);
        const first = [...mine].sort((a, b) => worth(b, size(), point()) - worth(a, size(), point()))[0];
        if (first?.quote !== undefined) sum.quotes.set(where.key, WIKI.quotes[first.quote]);
      }
      return sum;
    };
    const gain = (slug, v, sort, money = sort === "back") => {
      const lines = [];
      if (sort === "lounge" && WIKI.lounge[slug]) {
        const [many, needs] = WIKI.lounge[slug];
        lines.push((many === 999 ? both("No limit on lounge visits", "เข้าเลานจ์ไม่จำกัดครั้ง") : many ? both(`${many} lounge visits a year`, `เลานจ์ ${many} ครั้งต่อปี`) : both("Lounge, number of visits not stated", "มีเลานจ์ ไม่ได้บอกจำนวนครั้ง"))
          + (needs ? `<small>${both("needs a certain spend or deposit", "ต้องมียอดใช้จ่ายหรือเงินฝากตามกำหนด")}</small>` : ""));
      } else if (sort === "lounge") lines.push(both("No airport lounge in its text", "ไม่ได้ระบุเลานจ์สนามบิน"));
      if (sort === "points" || sort === "miles") {
        const [sure, most] = v[sort], n = sure || most, swap = WIKI.swap[slug], less = most > sure && sure ? `<small>${both(`at most ${baht(most)}`, `ไม่เกิน ${baht(most)}`)}</small>` : "";
        const what = sort === "points" ? [n === 1 ? "point" : "points", "คะแนน"] : [n === 1 ? "mile" : "miles", "ไมล์"];
        lines.push(n ? both(`${sure ? "" : "At most "}${baht(n)} ${what[0]}`, `${sure ? "" : "ไม่เกิน "}${baht(n)} ${what[1]}`) + less + (sort === "miles" && swap ? `<small>${swap.airline}</small>` : "")
          : sort === "points" ? (v.miles[1] ? both("Gives miles, not points", "ได้เป็นไมล์ ไม่ใช่คะแนน") : v.rated ? both("Money back, not points", "ได้เป็นเงินคืน ไม่ใช่คะแนน") : both("Points not stated", "ไม่ได้บอกจำนวนคะแนน"))
          : swap?.points ? both(`${swap.points} points are 1 mile`, `${swap.points} คะแนนเป็น 1 ไมล์`) + `<small>${swap.airline}. ${both("Its text does not say how many points this payment gives", "ข้อความไม่ได้บอกว่ายอดนี้ได้กี่คะแนน")}</small>`
          : swap ? both("Its points can become miles", "แลกคะแนนเป็นไมล์ได้") + `<small>${swap.airline}. ${both("Rate not stated, so ask the company", "ไม่ได้บอกอัตรา ถามบริษัทก่อน")}</small>`
          : both("No miles in its text", "ข้อความไม่ได้ระบุไมล์"));
      }
      if (sort === "fee") lines.push(WIKI.fee[slug] === 0 ? both("No yearly fee", "ไม่มีค่ารายปี") : WIKI.fee[slug] ? both(`${baht(WIKI.fee[slug])} baht a year`, `${baht(WIKI.fee[slug])} บาทต่อปี`) : both("See the fee on its page", "ดูค่ารายปีในหน้าบัตร"));
      if (money) lines.push(v.sure ? both(`${baht(v.sure)} baht back`, `ได้คืน ${baht(v.sure)} บาท`) + (v.most > v.sure ? `<small>${both(`at most ${baht(v.most)}`, `ไม่เกิน ${baht(v.most)}`)}</small>` : "")
        : v.most ? both(`At most ${baht(v.most)} baht back`, `ได้คืนไม่เกิน ${baht(v.most)} บาท`)
        : v.loose && sort === "points" ? both("Value not known", "ไม่ทราบมูลค่า")
        : v.loose ? both(`${baht(v.loose)} points, value not known`, `${baht(v.loose)} คะแนน ไม่ทราบมูลค่า`)
        : v.rated ? both("Nothing back for this payment", "ยอดนี้ไม่ได้อะไรคืน") : slug.startsWith("citi-") ? both("Now a UOB card", "ย้ายไปยูโอบีแล้ว") : both("Rate not stated", "ไม่ได้บอกอัตรา"));
      return lines.length > 1 ? `${lines[0]}<small>${lines[1]}</small>` : lines[0]; // the amount counts in every order
    };

    let last = "", left = deck, manual = false;
    const filter = () => {
      const places = [...picked("place"), ...picked("perk")], banks = picked("bank"), typed = seek.value.toLowerCase().split(/\s+/).filter(Boolean), sort = picked("sort")[0];
      const named = deck.filter((li) => typed.every((w) => li.dataset.find.includes(w)) && (!asked() || opens(li.dataset.card, span())));
      const inBank = (li) => !banks.length || banks.includes(li.dataset.bank), at = (li, where) => suits(WIKI.spots[li.dataset.card], where, today);
      const values = new Map(deck.map((li) => [li, value(li.dataset.card)])), fits = new Set(named.filter((li) => inBank(li) && at(li, places)));
      const keys = (li) => {
        const v = values.get(li), slug = li.dataset.card, [many, needs] = WIKI.lounge[slug] ?? [-1, true], money = [v.sure, v.most, v.loose, v.rated ? 1 : 0];
        return [slug.startsWith("citi-") ? 0 : 1, ...(sort === "lounge" ? [many ?? 0, needs ? 0 : 1] : sort === "fee" ? [-(WIKI.fee[slug] ?? 1e9)] : sort === "points" ? v.points : sort === "miles" ? [...v.miles, WIKI.swap[slug] ? 1 : 0] : []), ...money]; // nobody can apply for a Citi card any more
      };
      const order = new Map(deck.map((li) => [li, keys(li)]));
      const sorted = [...deck].sort((a, b) => { const x = order.get(a), y = order.get(b), i = x.findIndex((n, k) => n !== y[k]); return i < 0 ? 0 : y[i] - x[i]; });
      list.append(...sorted);
      left = sorted.filter((li) => fits.has(li));
      for (const li of deck) {
        li.hidden = !fits.has(li);
        const slug = li.dataset.card, v = values.get(li);
        li.querySelector(".gain").innerHTML = gain(slug, v, sort, true) + (asked() ? `<small>${income(slug)}</small>` : "");
        // The sentence behind the number, or the bank's words about the wish
        const quotes = fits.has(li) ? [...new Map(places.map((p) => (p !== "coffee" && v.quotes.get(p)) || WIKI.spots[slug][p].slice(1)).map((q) => [q[0], q])).values()] : [];
        li.querySelector(".why").replaceChildren(...quotes.map((q) => { const line = document.createElement("span"); words(line, q); return line; }));
      }
      // The best result for the amount, right below it
      const kind = sort === "points" || sort === "miles" ? sort : "back", got = (li) => (kind === "back" ? [values.get(li).sure, values.get(li).most] : values.get(li)[kind]);
      const first = left.filter((li) => !li.dataset.card.startsWith("citi-") && got(li)[1] > 0)
        .sort((a, b) => got(b)[0] - got(a)[0] || got(b)[1] - got(a)[1])[0], best = one("best"), where = spots();
      best.hidden = !first;
      best.dataset.card = first?.dataset.card ?? "";
      if (first) best.innerHTML = `${first.querySelector(".face").outerHTML}<span><small>${both(`Best for ${baht(size())} baht, ${where.map((p) => p.en).join(" + ")}`, `คุ้มสุดเมื่อจ่าย ${baht(size())} บาท ${where.map((p) => p.th).join(" + ")}`)}</small><strong>${gain(first.dataset.card, values.get(first), kind)}</strong><span>${first.querySelector("b").innerHTML}</span></span>`;
      const silent = left.filter((li) => WIKI.swap[li.dataset.card] && !values.get(li).miles[1]).length;
      one("sortnote").hidden = kind === "back";
      one("sortnote").innerHTML = kind === "points" ? both("A point is not worth the same at every company. Some give one for every baht, others one for 25 baht, so look at the money back too.", "หนึ่งคะแนนของแต่ละบริษัทมีค่าไม่เท่ากัน บางแห่งให้ทุก 1 บาท บางแห่งทุก 25 บาท จึงควรดูเงินที่ได้คืนด้วย")
        : both(`Only rates in the official text are counted.${silent ? ` ${silent} more cards on the list have miles, but their texts do not say how many you get.` : ""} Miles of different airlines are not worth the same.`, `นับเฉพาะอัตราที่ข้อความทางการบอกไว้${silent ? ` อีก ${silent} ใบในรายการมีไมล์ แต่ไม่ได้บอกว่าได้กี่ไมล์` : ""} ไมล์ของแต่ละสายการบินมีค่าไม่เท่ากัน`);
      const shut = deck.filter((li) => WIKI.salary[li.dataset.card][1] && !li.dataset.card.startsWith("citi-")).length;
      tellFloor(form.querySelector("[data-floor]"), span());
      one("paynote").hidden = !asked();
      one("paynote").innerHTML = both(`${shut} cards are left out, because they also need an invitation, a deposit or a certain customer group. The company still decides on each application.`, `ไม่นับ ${shut} ใบที่ต้องได้รับเชิญ มีเงินฝาก หรือเป็นกลุ่มลูกค้าที่กำหนดด้วย บริษัทเป็นผู้พิจารณาอนุมัติทุกใบ`);
      for (const b of all("[data-high]")) b.setAttribute("aria-pressed", Number(b.dataset.low) === span()[0] && Number(b.dataset.high) === span()[1]);
      for (const b of all("[data-sum]")) b.setAttribute("aria-pressed", Number(b.dataset.sum) === size());
      // The number on a filter is how many cards would be left with it
      for (const box of all("[name=place],[name=perk],[name=bank]", form)) {
        const n = named.filter((li) => (box.name === "bank" ? li.dataset.bank === box.value && at(li, places) : inBank(li) && at(li, [...places, box.value]))).length;
        box.parentElement.querySelector(".num").textContent = n;
        box.disabled = !n && !box.checked;
      }
      one("fits").innerHTML = left.length === deck.length ? both(`All ${deck.length} cards`, `บัตรทั้งหมด ${deck.length} ใบ`) : both(`${left.length} of ${deck.length} cards`, `${left.length} จาก ${deck.length} ใบ`);
      one("jump").innerHTML = both(`Show ${left.length} cards`, `ดูบัตร ${left.length} ใบ`);
      one("nofit").hidden = left.length > 0;
      one("reset").hidden = !(places.length || banks.length || typed.length || asked());
      list.scrollTop = 0;
    };

    const names = (g) => `<a href="cards/${g.cards[0].slug}.html">${g.cards[0].name}</a>`
      + (g.cards.length > 1 ? `<small>${both(`and ${g.cards.length - 1} more with the same result`, `และอีก ${g.cards.length - 1} ใบที่ได้เท่ากัน`)}</small>` : "");
    const upTo = (g) => (g.most > g.sure ? `<small>${both(`At most ${baht(g.most)} baht. The text says “up to”, or does not name the shops.`, `ได้ไม่เกิน ${baht(g.most)} บาท เพราะข้อความใช้คำว่า “สูงสุด” หรือไม่ได้บอกชื่อร้าน`)}</small>` : "");
    const show = () => {
      const pile = deck.filter((li) => mine.has(li.dataset.card)), wallet = pile.filter((li) => known.has(li.dataset.card)), where = spots();
      const from = (wallet.length ? wallet : left).map((li) => known.get(li.dataset.card)).filter(Boolean);
      const best = (p) => rank(from, size(), p.kinds, point()).filter((g) => g.most > 0).slice(0, 4);
      const groups = best(where[0]), [win, ...rest] = groups;
      one("pile").innerHTML = pile.slice(-6).map((li) => li.querySelector(".face").outerHTML).join("");
      one("held").innerHTML = pile.length ? both(`You have ${pile.length} of these cards`, `คุณมีบัตรเหล่านี้ ${pile.length} ใบ`) + (wallet.length ? `<small>${both("The answer below compares only the cards you have.", "คำตอบด้านล่างเทียบเฉพาะบัตรที่คุณมี")}</small>` : "")
        : both("Which cards do you have?", "คุณมีบัตรใบไหนบ้าง") + `<small>${both("Open a card and press “I have this card”. The answer below then compares only yours.", "เปิดบัตรแล้วกด “ฉันมีบัตรนี้” คำตอบด้านล่างจะเทียบเฉพาะบัตรของคุณ")}</small>`;
      for (const li of deck) li.firstElementChild.classList.toggle("mine", mine.has(li.dataset.card));
      const other = pile.length - wallet.length;
      if (other > 0) one("held").innerHTML += `<small>${both(`${other} without a rate in the official text, so not in the answer below`, `${other} ใบไม่มีอัตราในข้อความทางการ จึงไม่อยู่ในคำตอบด้านล่าง`)}</small>`;
      one("clear").hidden = !mine.size;
      const head = `<p class="among">${wallet.length ? both("Most money back, among the cards you have", "ได้คืนมากที่สุด ในบัตรที่คุณมี") : both(`Most money back, among the ${from.length} cards on the list with a known rate`, `ได้คืนมากที่สุด ในบัตร ${from.length} ใบในรายการที่ทราบอัตรา`)}</p>`;
      const cost = where.some((p) => p.kinds.includes("abroad")) ? `<p class="cost">${both(`Paying in another currency can cost up to 2.5%. Here that is ${baht(satang(size() * 0.025))} baht.`, `การจ่ายเป็นสกุลเงินอื่นมีค่าความเสี่ยงไม่เกิน 2.5% ยอดนี้คือ ${baht(satang(size() * 0.025))} บาท`)}</p>` : "";
      const box = one("answer");
      box.classList.toggle("many", where.length > 1);
      if (where.length > 1) { // one line for each place, with the best card there
        box.innerHTML = head + `<ol class="next">${where.map((p) => { const g = best(p)[0]; return `<li>${g ? g.cards[0].face : "<span></span>"}<div><small>${both(p.en, p.th)}</small><p>${g ? names(g) : both("Nothing back here", "ไม่ได้อะไรคืน")}</p>${g ? upTo(g) : ""}</div><b class="num">${g ? baht(g.sure) : 0}</b></li>`; }).join("")}</ol>` + cost;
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
    // A click on a card opens its details
    const detail = one("detail");
    const open = (li) => {
      const slug = li.dataset.card, v = value(slug), label = new Map([...WIKI.places, ...WIKI.perks].map((p) => [p.key, p])), said = new Map();
      for (const [key, [until, text, en]] of Object.entries(WIKI.spots[slug])) if (!until || until >= today) said.set(text, { en, at: [...(said.get(text)?.at ?? []), label.get(key)] });
      const where = spots(), row = (en, th, what) => `<div><dt>${both(en, th)}</dt><dd>${what}</dd></div>`;
      const at = both(where.map((p) => p.en).join(", "), where.map((p) => p.th).join(", "));
      detail.innerHTML = `<button type="button" class="btn shut" data-shut>${both("Close", "ปิด")}</button>
        <div class="head">${li.querySelector(".face").outerHTML}<div><h3 id="detailname">${li.querySelector("b").innerHTML}</h3><p>${li.querySelector(".firmname").innerHTML}</p>${li.querySelector("[data-vs]").outerHTML}</div></div>
        <dl>${row(`${baht(size())} baht spent`, `ใช้จ่าย ${baht(size())} บาท`, `${gain(slug, v, "back")}<small>${at}</small>`)}${row("Points", "คะแนน", gain(slug, v, "points"))}${row("Airline miles", "ไมล์สะสม", gain(slug, v, "miles"))}${row("Airport lounge", "เลานจ์สนามบิน", gain(slug, v, "lounge"))}${row("Yearly fee from year 2", "ค่ารายปี ปีถัดไป", gain(slug, v, "fee"))}${row("Lowest salary", "เงินเดือนขั้นต่ำ", income(slug))}</dl>
        ${said.size ? `<ul>${[...said.values()].map((s) => `<li><strong>${both(s.at.map((p) => p.en).join(", "), s.at.map((p) => p.th).join(", "))}</strong><q></q></li>`).join("")}</ul>` : `<p>${both("Its text names none of the places and benefits on this page.", "ข้อความของบัตรไม่ได้ระบุร้านหรือสิทธิ์ที่อยู่ในหน้านี้")}</p>`}
        <p class="acts"><button type="button" class="btn go" data-own></button><a class="btn" href="cards/${slug}.html">${both("Everything about this card", "ดูข้อมูลทั้งหมดของบัตร")}</a></p>`;
      detail.querySelectorAll("q").forEach((q, i) => { const [text, s] = [...said][i]; words(q, [text, s.en]); });
      const own = detail.querySelector("[data-own]"), say = () => { own.innerHTML = mine.has(slug) ? both("I do not have this card", "ฉันไม่มีบัตรนี้แล้ว") : both("I have this card", "ฉันมีบัตรนี้"); };
      own.addEventListener("click", () => { mine.has(slug) ? mine.delete(slug) : mine.add(slug); keep(); say(); });
      say();
      detail.showModal();
      detail.scrollTop = 0;
    };
    for (const li of deck) li.firstElementChild.addEventListener("click", () => open(li));
    detail.addEventListener("click", (e) => { if (e.target === detail || e.target.closest("[data-shut]")) detail.close(); });

    one("best").addEventListener("click", () => open(deck.find((li) => li.dataset.card === one("best").dataset.card)));

    // The wall on the first screen: every card comes past, and a click opens its details
    const wall = one("wall"), hush = one("hush"), lanes = all(".lane", wall).map((el, i) => ({ el, way: i % 2 ? 1 : -1, base: [0, -70, -18][i], off: 0, step: 0 }));
    const shown = new Set(all("a", wall).map((a) => a.pathname.split("/").pop().slice(0, -5))), queue = [...deck].sort(() => Math.random() - 0.5);
    queue.sort((a, b) => shown.has(a.dataset.card) - shown.has(b.dataset.card)); // the ones on the wall already come last
    const fill = (a) => {
      const li = queue.shift();
      queue.push(li);
      a.href = `cards/${li.dataset.card}.html`;
      a.dataset.card = li.dataset.card;
      a.innerHTML = li.querySelector(".face").outerHTML.replace(' loading="lazy"', "") + `<b>${li.querySelector("b").innerHTML}</b>`;
      return a;
    };
    for (const { el } of lanes) {
      for (const a of all("a", el)) {
        a.dataset.card = a.pathname.split("/").pop().slice(0, -5);
        a.insertAdjacentHTML("beforeend", `<b>${deck.find((li) => li.dataset.card === a.dataset.card).querySelector("b").innerHTML}</b>`);
      }
      while (el.children.length < 8) { const a = document.createElement("a"); a.tabIndex = -1; el[el.children.length % 2 ? "prepend" : "append"](fill(a)); }
    }
    const measure = () => { for (const l of lanes) l.step = l.el.children[1].offsetTop - l.el.children[0].offsetTop; };
    let still = calm, seen = true, then = 0;
    const move = (now) => {
      const time = Math.min(now - then, 60) / 1000;
      then = now;
      if (!still && seen && !detail.open) for (const l of lanes) {
        l.off += l.way * 38 * time;
        if (l.step && Math.abs(l.off) >= l.step) { // the card that has left the screen comes back as the next one
          l.off -= l.way * l.step;
          l.way < 0 ? l.el.append(fill(l.el.firstElementChild)) : l.el.prepend(fill(l.el.lastElementChild));
        }
        l.el.style.translate = `0 ${l.base + l.off}px`;
      }
      requestAnimationFrame(move);
    };
    const say = () => { hush.innerHTML = still ? both("Play", "เล่นต่อ") : both("Pause", "หยุด"); };
    hush.hidden = false;
    say();
    hush.addEventListener("click", () => { still = !still; say(); });
    const cloth = wall.querySelector(".lanes");
    cloth.addEventListener("click", (e) => {
      // The cards move, so a click in the gap right next to one counts too
      const a = e.target.closest("a") ?? [[0, -26], [0, 26], [26, 0], [-26, 0]].map(([x, y]) => document.elementFromPoint(e.clientX + x, e.clientY + y)?.closest("#wall a")).find(Boolean);
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(deck.find((li) => li.dataset.card === a.dataset.card));
    });
    new IntersectionObserver((news) => { seen = news.at(-1).isIntersecting; }).observe(wall);
    new ResizeObserver(measure).observe(cloth);
    requestAnimationFrame(move);

    // The matching card: baht back in a year minus the yearly fee, for the spending that was typed
    const quiz = one("quiz"), found = one("matched"), ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
    const match = () => {
      const range = [read(quiz.elements.low), read(quiz.elements.high)], wishes = all("[name=wish]:checked", quiz).map((i) => i.value);
      const spent = all("[data-spend]", quiz).map((i) => ({ kinds: WIKI.places.find((p) => p.key === i.dataset.spend).kinds, baht: Math.min(Math.max(Number(i.value) || 0, 0), 1e7) })).filter((p) => p.baht);
      const total = 12 * spent.reduce((sum, p) => sum + p.baht, 0);
      tellFloor(quiz.querySelector("[data-floor]"), range);
      const judge = (li) => {
        const slug = li.dataset.card, card = known.get(slug), fee = WIKI.fee[slug] ?? 0, [spend, times] = WIKI.waiver[slug] ?? [];
        const got = year(card?.rules ?? [], spent, point(), fee, WIKI.waiver[slug]);
        const rated = !!card?.rules.some((r) => r.unit !== "other" && !r.until);
        return { li, slug, fee, spend, times, rated, ...got };
      };
      const able = (from) => deck.filter((li) => opens(li.dataset.card, [from, range[1]]) && suits(WIKI.spots[li.dataset.card], wishes, today)).map(judge);
      const sorted = (list_) => list_.filter((c) => c.rated).sort((a, b) => b.net - a.net || b.most - a.most || a.fee - b.fee);
      const fit = able(range[0]), ranked = sorted(fit), loose = fit.filter((c) => !c.rated);
      if (!total || !range[1] || !fit.length) {
        found.innerHTML = `<p class="lede">${!range[1] ? both("Type your salary.", "ใส่เงินเดือนก่อน") : !total ? both("Type what you spend in a month.", "ใส่ยอดใช้จ่ายต่อเดือน") : both("No card fits all of this. Take one wish away, or check the salary.", "ไม่มีบัตรที่ตรงทุกข้อ ลองเอาสิทธิ์ออกหนึ่งข้อ หรือตรวจเงินเดือนอีกครั้ง")}</p>`;
        return;
      }
      const cost = (c) => !c.fee ? both("No yearly fee", "ไม่มีค่ารายปี")
        : c.free ? (c.spend && total >= c.spend ? both(`Yearly fee of ${baht(c.fee)} baht is waived from ${baht(c.spend)} baht of spending a year. You spend ${baht(total)}.`, `ยกเว้นค่ารายปี ${baht(c.fee)} บาท เมื่อใช้ครบ ${baht(c.spend)} บาทต่อปี คุณใช้ ${baht(total)} บาท`)
          : c.times > 1 ? both(`Yearly fee of ${baht(c.fee)} baht is waived when you pay ${c.times} times a year`, `ยกเว้นค่ารายปี ${baht(c.fee)} บาท เมื่อใช้บัตร ${c.times} ครั้งต่อปี`) : both(`Yearly fee of ${baht(c.fee)} baht only when the card is not used for a year`, `คิดค่ารายปี ${baht(c.fee)} บาท เฉพาะเมื่อไม่ใช้บัตรเลยหนึ่งปี`))
        : both(`Yearly fee of ${baht(c.fee)} baht is taken off`, `หักค่ารายปี ${baht(c.fee)} บาทแล้ว`) + (c.spend ? `<small>${both(`waived from ${baht(c.spend)} baht of spending a year`, `ยกเว้นเมื่อใช้ครบ ${baht(c.spend)} บาทต่อปี`)}</small>` : "");
      const pack = [...ranked, ...loose], cheap = range[0] ? sorted(able(0))[0] : null, face = (c) => c.li.querySelector(".face").outerHTML;
      let at = 0;
      found.innerHTML = `<div class="turn"><p class="among"></p><button type="button" class="btn" data-step="-1" aria-label="Previous card / ใบก่อนหน้า">${ARROW}</button><button type="button" class="btn" data-step="1" aria-label="Next card / ใบถัดไป">${ARROW}</button></div>
        <ul class="strip">${pack.map((c, i) => `<li><button type="button" data-at="${i}" aria-label="${c.li.querySelector("b").textContent.replaceAll('"', "")}">${face(c)}<b class="num">${c.rated ? baht(c.net) : "?"}</b></button></li>`).join("")}</ul>
        <div class="shown"></div>
        ${cheap && (!ranked.length || cheap.net > ranked[0].net) ? `<p class="soft">${both(`A hidden card for lower salaries gives more: ${baht(cheap.net)} baht a year.`, `มีใบสำหรับรายได้ต่ำกว่าที่ซ่อนไว้และได้มากกว่า ${baht(cheap.net)} บาทต่อปี`)} <button type="button" class="link" data-wide>${both("Show them too", "แสดงด้วย")}</button></p>` : ""}
        ${pack.length > 1 ? `<p class="acts"><a class="btn" href="compare.html?cards=${pack.slice(0, 3).map((c) => c.slug).join(",")}">${pack.length > 2 ? both("Compare the first 3", "เทียบ 3 ใบแรก") : both("Compare these two", "เทียบสองใบนี้")}</a></p>` : ""}
        ${loose.length ? `<p class="soft">${both(`${loose.length} of these cards stand last with a “?”, because their texts state no lasting rate.`, `${loose.length} ใบอยู่ท้ายสุดและมีเครื่องหมาย “?” เพราะข้อความไม่ได้บอกอัตราถาวร`)}</p>` : ""}`;
      const strip = found.querySelector(".strip"), buttons = [...strip.querySelectorAll("button")], steps = [...found.querySelectorAll("[data-step]")];
      // Another card takes the big place. Only the row of small cards scrolls, never the page.
      const turn = (to) => {
        at = Math.min(Math.max(to, 0), pack.length - 1);
        const c = pack[at], lines = c.rated ? [both(`${baht(c.sure)} baht back in a year`, `ได้คืน ${baht(c.sure)} บาทต่อปี`) + (c.most > c.sure ? `<small>${both(`at most ${baht(c.most)}, when every “up to” holds`, `ไม่เกิน ${baht(c.most)} ถ้าได้ครบตามคำว่า “สูงสุด”`)}</small>` : "")] : [];
        lines.push(cost(c), income(c.slug));
        if (WIKI.lounge[c.slug]) lines.push(gain(c.slug, null, "lounge", false));
        found.querySelector(".among").innerHTML = (at || !c.rated ? both("You can apply for this one too", "ใบนี้ก็สมัครได้") : both("Your best match", "ใบที่เหมาะที่สุด")) + `<small class="num">${both(`${at + 1} of ${pack.length} cards`, `ใบที่ ${at + 1} จาก ${pack.length} ใบ`)}</small>`;
        found.querySelector(".shown").innerHTML = `<div class="first">${face(c).replace(' loading="lazy"', "")}<div><p class="back">${c.rated ? `<b class="num">${baht(c.net)}</b> ${both("baht a year, after the fee", "บาทต่อปี หลังหักค่ารายปี")}` : both("Rate not stated", "ไม่ได้บอกอัตรา")}</p>
          <h3><button type="button" class="link" data-show="${c.slug}">${c.li.querySelector("b").innerHTML}</button><small>${c.li.querySelector(".firmname").innerHTML}</small></h3></div></div>
          <ul class="reasons">${lines.map((l) => `<li>${l}</li>`).join("")}</ul>`;
        found.style.setProperty("--tint", found.querySelector(".first .face").style.getPropertyValue("--tint"));
        buttons.forEach((b, i) => b.setAttribute("aria-current", i === at));
        steps[0].disabled = at === 0; steps[1].disabled = at === pack.length - 1;
        const spot = buttons[at].parentElement;
        strip.scrollTo({ left: spot.offsetLeft - (strip.clientWidth - spot.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
      };
      strip.addEventListener("click", (e) => { const b = e.target.closest("[data-at]"); if (b) turn(Number(b.dataset.at)); });
      steps.forEach((b) => b.addEventListener("click", () => turn(at + Number(b.dataset.step))));
      let from = null; // a swipe over the big card does the same on a phone
      const shown = found.querySelector(".shown");
      shown.addEventListener("touchstart", (e) => { from = e.touches[0]; }, { passive: true });
      shown.addEventListener("touchend", (e) => { const x = e.changedTouches[0].clientX - from.clientX, y = e.changedTouches[0].clientY - from.clientY; if (Math.abs(x) > 45 && Math.abs(x) > 2 * Math.abs(y)) turn(at + (x < 0 ? 1 : -1)); });
      turn(0);
    };
    quiz.addEventListener("input", match);
    quiz.addEventListener("submit", (e) => e.preventDefault());
    form.addEventListener("change", (e) => { if (e.target.name === "point") match(); });
    document.addEventListener("click", (e) => {
      const hit = e.target.closest("[data-wide],[data-show]");
      if (!hit) return;
      if (hit.dataset.show) return open(deck.find((li) => li.dataset.card === hit.dataset.show));
      const here = quiz.contains(hit);
      (here ? quiz.elements : form.elements).low.value = "";
      here ? match() : redo();
    });

    const sortBy = (key) => { form.querySelector(`[name=sort][value=${key}]`).checked = true; };
    const redo = () => { filter(); show(); };
    form.addEventListener("input", (e) => {
      if (e.target.name === "sort") manual = true;
      if (e.target.name === "perk" && e.target.value === "lounge" && !manual) sortBy(e.target.checked ? "lounge" : "back"); // compare lounges by visits
      redo();
    });
    form.addEventListener("submit", (e) => e.preventDefault());
    for (const b of all("[data-sum]")) b.addEventListener("click", () => { amount.value = b.dataset.sum; redo(); });
    for (const b of all("[data-high]")) b.addEventListener("click", () => { const on = b.getAttribute("aria-pressed") === "true"; low.value = on || b.dataset.low === "0" ? "" : b.dataset.low; high.value = on ? "" : b.dataset.high; redo(); });
    one("reset").addEventListener("click", () => {
      for (const box of all("[name=place]:checked,[name=perk]:checked,[name=bank]:checked", form)) box.checked = false;
      seek.value = low.value = high.value = ""; manual = false; sortBy("back"); redo();
    });
    one("clear").addEventListener("click", () => { mine = new Set(); keep(); });
    filter();
    match();
    after.push(show);
  }

  for (const box of all("[data-tilt]")) tilt(box); // the card on its own page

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
  rivals.show();
}
