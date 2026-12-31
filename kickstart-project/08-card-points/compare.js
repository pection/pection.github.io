// Two to four cards next to each other. The list is in the address, so a comparison can be sent to somebody.
{
  const { both, tilt, today, rivals } = Cards, one = (id) => document.getElementById(id);
  const form = one("stakes"), top = one("rivals"), out = one("vs"), chooser = one("chooser"), deck = new Map([...chooser.querySelectorAll("li")].map((li) => [li.dataset.card, li]));
  const known = new Map(WIKI.cards.map((c) => [c.slug, c.rules.filter((r) => !r.until || r.until >= today)]));
  const esc = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const baht = (n) => n.toLocaleString("en", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).replace("-", "−");
  const money = (n) => both(`${baht(n)} baht`, `${baht(n)} บาท`), small = (html) => `<small>${html}</small>`;
  const icon = (key) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${MORE.icons[key]}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const read = (name) => Math.min(Math.max(Number(form.elements[name].value) || 0, 0), 1e7), citi = (slug) => slug.startsWith("citi-");
  const name = (slug) => deck.get(slug).querySelector("b").innerHTML, face = (slug) => deck.get(slug).querySelector(".face").outerHTML.replace(' loading="lazy"', "");

  const asked = new URLSearchParams(location.search).get("cards");
  if (asked) rivals.set(asked.split(",").filter((c) => deck.has(c)));
  else rivals.set(rivals.list.filter((c) => deck.has(c)));

  // One line of the comparison: a label and a cell for each card. better says whether a high or a low score wins.
  const row = (label, look, cells, { better = "", text = false, always = false } = {}) => {
    const scores = cells.map((c) => c.score).filter((n) => n !== undefined), best = better === "low" ? Math.min(...scores) : Math.max(...scores);
    const wins = cells.map((c) => !!better && scores.length > 1 && scores.some((n) => n !== best) && c.score === best);
    return { label, look, cells, wins, text, same: !always && cells.every((c) => c.html === cells[0].html), only: wins.filter(Boolean).length === 1 ? wins.indexOf(true) : -1 };
  };
  const none = (en, th) => ({ html: `<span class="none">${both(en, th)}</span>` });

  const gather = (cards) => {
    const amount = read("amount"), monthly = read("monthly"), point = Number(form.elements.point.value), kinds = WIKI.places.find((p) => p.key === "other").kinds;
    const most = (n) => small(both(`at most ${baht(n)}`, `ไม่เกิน ${baht(n)}`));
    const silent = (slug) => (citi(slug) ? none("Now a UOB card", "ย้ายไปยูโอบีแล้ว") : none("Rate not stated", "ไม่ได้บอกอัตรา"));
    const said = (slug, i) => MORE.texts[MORE.cards[slug][0][i]] || both("Not stated", "ไม่ได้ระบุ");

    const pays = WIKI.places.map((place) => row(both(place.en, place.th), place.key, cards.map((slug) => {
      const mine = (known.get(slug) ?? []).filter((r) => r.where.some((w) => place.kinds.includes(w)));
      if (!mine.length) return silent(slug);
      const [sure, high] = back(mine, amount, place.kinds, point), loose = Math.max(0, ...mine.filter((r) => r.unit === "other").map((r) => Math.floor(amount / r.per) * r.points));
      if (!high && loose) return none(`${baht(loose)} points, value not known`, `${baht(loose)} คะแนน ไม่ทราบมูลค่า`);
      return { html: `<b class="num">${money(sure)}</b>${high > sure ? most(high) : ""}`, score: sure, bar: sure };
    }), { better: "high", always: place.key === "other" }));
    // Most places give the same as an ordinary shop. Those need no line of their own
    const usual = pays[0], as = pays.slice(1).filter((r) => r.cells.every((c, i) => c.html === usual.cells[i].html));
    usual.as = as;
    for (const r of as) pays.splice(pays.indexOf(r), 1);
    const counted = (give, unit, empty) => cards.map((slug) => {
      const [sure, high] = known.has(slug) ? give(slug) : [0, 0];
      return high ? { html: `<b class="num">${both(`${baht(sure)} ${unit[0]}`, `${baht(sure)} ${unit[1]}`)}</b>${high > sure ? most(high) : ""}${unit[2]?.(slug) ?? ""}`, score: sure } : empty(slug);
    });
    pays.push(row(both("Points in an ordinary shop", "คะแนน เมื่อจ่ายร้านทั่วไป"), "points", counted((c) => points(known.get(c), amount, kinds), ["points", "คะแนน"], (c) => (known.has(c) ? none("No points", "ไม่ได้คะแนน") : silent(c)))));
    pays.push(row(both("Airline miles in an ordinary shop", "ไมล์ เมื่อจ่ายร้านทั่วไป"), "miles", counted((c) => miles(known.get(c), amount, kinds, WIKI.swap[c]?.points), ["miles", "ไมล์", (c) => small(esc(WIKI.swap[c]?.airline ?? ""))],
      (c) => (WIKI.swap[c] ? none("Has miles, rate not stated", "มีไมล์ แต่ไม่ได้บอกอัตรา") : none("No miles in its text", "ไม่มีไมล์ในข้อความ")))));

    const fees = [
      row(both(`A year of ${baht(monthly)} baht a month in ordinary shops, after the fee`, `ใช้ร้านทั่วไปเดือนละ ${baht(monthly)} บาท ครบหนึ่งปี หลังหักค่ารายปี`), "cash", cards.map((slug) => {
        if (!known.get(slug)?.some((r) => r.unit !== "other" && !r.until)) return silent(slug);
        const fee = WIKI.fee[slug], got = year(known.get(slug), monthly ? [{ kinds, baht: monthly }] : [], point, fee ?? 0, WIKI.waiver[slug]);
        const why = fee === null ? both("Its fee is not known, so it is not taken off", "ไม่ทราบค่ารายปี จึงยังไม่ได้หัก") : !fee ? both("No yearly fee", "ไม่มีค่ารายปี") : got.free ? both(`Fee of ${baht(fee)} waived`, `ยกเว้นค่ารายปี ${baht(fee)}`) : both(`${baht(got.sure)} back, fee of ${baht(fee)}`, `ได้คืน ${baht(got.sure)} ค่ารายปี ${baht(fee)}`);
        return { html: `<b class="num">${money(got.net)}</b>${small(why)}`, score: fee === null ? undefined : got.net };
      }), { better: "high", always: true }),
      row(both("Yearly fee from year 2", "ค่ารายปี ปีถัดไป"), "nofee", cards.map((slug) => (WIKI.fee[slug] === null ? none("See the fee on its page", "ดูค่ารายปีในหน้าบัตร") : { html: `<b class="num">${WIKI.fee[slug] ? money(WIKI.fee[slug]) : both("Free", "ฟรี")}</b>`, score: WIKI.fee[slug] })), { better: "low", always: true }),
      row(both("How to get the fee waived", "เงื่อนไขยกเว้นค่ารายปี"), "check", cards.map((slug) => ({ ...(WIKI.fee[slug] === 0 ? { html: both("Not needed", "ไม่ต้องทำอะไร") } : { html: `<q>${said(slug, 4)}</q>`, long: said(slug, 4).length > 330 }) })), { text: true }),
      row(both("Yearly fee, first year", "ค่ารายปี ปีแรก"), "nofee", cards.map((slug) => ({ html: said(slug, 0) }))),
      row(both("Joining fee", "ค่าธรรมเนียมแรกเข้า"), "nofee", cards.map((slug) => ({ html: said(slug, 1) }))),
      row(both("Lowest salary", "รายได้ขั้นต่ำ"), "cash", cards.map((slug) => {
        const [low, limited] = WIKI.salary[slug], also = limited ? small(citi(slug) ? both("Nobody can apply any more", "สมัครไม่ได้แล้ว") : both("Also needs an invitation or a certain customer group", "ต้องได้รับเชิญหรือเป็นกลุ่มลูกค้าที่กำหนดด้วย")) : "";
        return { html: (low ? `<b class="num">${money(low)}</b>` : both("No amount stated", "ไม่ได้ระบุจำนวน")) + also };
      }), { always: true }),
      row(both("Fee for another currency", "ค่าความเสี่ยงแปลงสกุลเงิน"), "abroad", cards.map((slug) => ({ html: said(slug, 2) }))),
      row(both("Longest time without interest", "ปลอดดอกเบี้ยสูงสุด"), "clock", cards.map((slug) => ({ html: said(slug, 3) }))),
    ];

    // Official words about a benefit or a place, with the number of visits for a lounge
    const quoted = (list, skip = []) => list.filter((p) => !skip.includes(p.key)).map((p) => {
      const cells = cards.map((slug) => {
        const [until, th, en] = WIKI.spots[slug][p.key] ?? [], visits = p.key === "lounge" && WIKI.lounge[slug];
        if (!th || (until && until < today)) return none("Not in its text", "ไม่มีในข้อความ");
        const head = !visits ? "" : `<b class="num">${visits[0] === 999 ? both("No limit on visits", "ไม่จำกัดครั้ง") : visits[0] ? both(`${visits[0]} visits a year`, `${visits[0]} ครั้งต่อปี`) : both("Number of visits not stated", "ไม่ได้บอกจำนวนครั้ง")}</b>${visits[1] ? small(both("needs a certain spend or deposit", "ต้องมียอดใช้จ่ายหรือเงินฝากตามกำหนด")) : ""}`;
        return { html: `${head}<q>${both(esc(en), esc(th))}</q>`, has: true, long: Math.max(en.length, th.length) > 150, visits: visits ? (visits[0] ?? 0) : 0 };
      });
      const line = row(both(p.en, p.th), p.key, cells, { text: true, always: true }), having = cells.filter((c) => c.has).length;
      if (p.key === "lounge") { const best = Math.max(...cells.map((c) => c.visits)); line.wins = cells.map((c) => cells.length > 1 && best > 0 && c.visits === best && cells.some((d) => d.visits !== best)); }
      line.only = having === 1 && cells.length > 1 ? cells.findIndex((c) => c.has) : -1;
      line.empty = !having;
      return line;
    });
    const extras = quoted(WIKI.places, ["other", "coffee"]), abroad = extras.find((r) => r.look === "abroad"); // what holds in every country holds in Japan too
    const places = extras.filter((r) => !["japan", "hongkong"].includes(r.look) || r.cells.some((c, i) => c.html !== abroad.cells[i].html));
    const offers = row(both("Offers for this card only", "ข้อเสนอเฉพาะบัตรนี้"), "star", cards.map((slug) => {
      const now = MORE.cards[slug][1].filter(([until]) => until >= today);
      return now.length ? { html: now.map(([, what, until]) => `<span class="deal">${MORE.texts[what]}${small(MORE.texts[until])}</span>`).join("") } : none("None that we know of", "ยังไม่พบ");
    }), { text: true });
    return [
      { id: "perks", title: both("Benefits", "สิทธิประโยชน์"), note: both("In the words of each bank.", "ตามข้อความของแต่ละธนาคาร"), rows: [...quoted(WIKI.perks, ["cash", "nofee", "miles"]), ...(offers.same ? [] : [offers])] },
      { id: "places", title: both("Something extra at these places", "ได้เพิ่มที่ร้านเหล่านี้"), note: "", rows: places },
      { id: "back", title: both("What you get back", "ได้อะไรคืน"), note: both(`For one payment of ${baht(amount)} baht.`, `เมื่อจ่ายหนึ่งครั้ง ${baht(amount)} บาท`), rows: pays },
      { id: "fees", title: both("Fees and who can apply", "ค่าธรรมเนียมและคุณสมบัติ"), note: "", rows: fees },
    ];
  };

  const line = (r, cards) => {
    const full = Math.max(...r.cells.map((c) => c.bar ?? 0));
    return `<div class="vsrow${r.text ? " texts" : ""}" role="row"><div class="what" role="rowheader">${icon(r.look)}<span>${r.label}</span></div>${r.cells.map((c, i) => `<div class="cell${r.wins[i] ? " win" : ""}" role="cell"><span class="mini" aria-hidden="true">${face(cards[i])}</span><div class="${c.long ? "long" : ""}">${r.wins[i] ? icon("check") : ""}${c.html}${c.bar !== undefined && full ? `<span class="bar"><i style="width:${(c.bar / full) * 100}%"></i></span>` : ""}${c.long ? `<button type="button" class="link" data-whole>${both("Read all", "อ่านทั้งหมด")}</button>` : ""}</div></div>`).join("")}</div>`;
  };
  const list = (rows) => rows.map((r) => r.label.replace(/<\/span><span lang="th">/, "|").replace(/<[^>]+>/g, "").split("|")); // [English, Thai]
  const names = (rows) => both(list(rows).map((l) => l[0]).join(", "), list(rows).map((l) => l[1]).join(", "));

  const compare = () => {
    const cards = rivals.list;
    if (cards.length < 2) return;
    const open = new Set([...out.querySelectorAll("details[open]")].map((d) => d.dataset.of)), groups = gather(cards);
    const heads = `<div class="vsrow quiet" role="row"><div role="columnheader"></div>${cards.map((c) => `<div role="columnheader">${name(c)}</div>`).join("")}</div>`;
    out.style.setProperty("--n", cards.length);
    out.classList.toggle("four", cards.length > 3);
    out.innerHTML = `<div class="vsbar" aria-hidden="true"><div></div>${cards.map((c) => `<div>${face(c)}<b>${name(c)}</b></div>`).join("")}</div>` + groups.map((g) => {
      const differ = g.rows.filter((r) => !r.empty && !r.same), same = g.rows.filter((r) => !r.empty && r.same), empty = g.rows.filter((r) => r.empty);
      return `<section class="vspart" id="${g.id}"><h2>${g.title}</h2>${g.note ? `<p class="soft">${g.note}</p>` : ""}
        ${differ.length ? `<div role="table" aria-label="${list([{ label: g.title }])[0].join(" / ")}">${heads}${differ.map((r) => line(r, cards)).join("")}</div>` : `<p>${both("No difference here.", "ไม่ต่างกันในส่วนนี้")}</p>`}
        ${g.rows[0].as?.length ? `<p class="soft">${both("The same as in any other shop: ", "ได้เท่ากับร้านทั่วไป: ")}${names(g.rows[0].as)}</p>` : ""}
        ${same.length ? `<details class="same" data-of="${g.id}"${open.has(g.id) ? " open" : ""}><summary>${both(same.length === 1 ? "The same on all of them" : `${same.length} rows are the same on all of them`, `เหมือนกันทุกใบ ${same.length} ข้อ`)}<small>${names(same)}</small></summary><div role="table">${heads}${same.map((r) => line(r, cards)).join("")}</div></details>` : ""}
        ${empty.length ? `<p class="soft">${both("Not in the text of any of them: ", "ไม่มีในข้อความของทุกใบ: ")}${names(empty)}</p>` : ""}</section>`;
    }).join("");
    // Under each picture: where this card alone is ahead, and what only this card has
    cards.forEach((slug, i) => {
      const [perks, places, pays, fees] = groups, won = (g) => g.rows.filter((r) => r.only === i), ahead = [...won(pays), ...won(fees).filter((r) => r !== fees.rows[0])];
      const shorter = (rows, title) => (rows.length ? `<p><strong>${title}</strong>${names(rows)}</p>` : "");
      const lines = shorter(won(perks), both("Only this one has", "มีเฉพาะใบนี้")) + shorter(won(places), both("Only this one gives extra at", "ใบเดียวที่ได้เพิ่มที่")) + shorter(ahead, both("Better than the others", "ดีกว่าใบอื่น"));
      top.querySelector(`[data-rival="${slug}"] .edge`).innerHTML = `<p><strong>${both("Back in a year, after the fee", "ได้คืนต่อปี หลังหักค่ารายปี")}</strong>${fees.rows[0].cells[i].html}</p>`
        + (lines || `<p class="soft">${both("Nothing that the others do not match", "ไม่มีข้อที่ดีกว่าใบอื่น")}</p>`);
    });
  };

  let turning = [];
  const draw = () => {
    const cards = rivals.list, some = cards.length > 0;
    for (const t of turning) t.destroy();
    history.replaceState(null, "", some ? `?cards=${cards.join(",")}` : location.pathname);
    top.style.setProperty("--n", Math.max(cards.length, 1));
    top.hidden = !some;
    top.innerHTML = `<li class="adder">${cards.length < 4 ? `<button type="button" class="add" data-choose>${icon("check").replace(MORE.icons.check, "M12 5v14M5 12h14")}<span>${both("Add a card", "เพิ่มบัตร")}</span></button>` : `<p class="soft">${both("Four cards are the most that fit.", "เทียบได้มากสุดสี่ใบ")}</p>`}
        ${cards.length > 1 ? `<button type="button" class="link" data-copy>${both("Copy the link", "คัดลอกลิงก์")}</button>` : ""}</li>`
      + cards.map((c) => `<li data-rival="${c}"><div class="hold">${face(c)}</div><h2><a href="cards/${c}.html">${name(c)}</a></h2><p class="firmname">${deck.get(c).querySelector(".firmname").innerHTML}</p><div class="edge"></div><button type="button" class="link" data-off="${c}">${both("Take away", "เอาออก")}</button></li>`).join("");
    turning = [...top.querySelectorAll(".hold")].map(tilt);
    one("results").hidden = cards.length < 2;
    const empty = one("empty");
    empty.hidden = cards.length > 1;
    if (!some) {
      const sample = [...known].filter(([slug]) => deck.has(slug) && !citi(slug) && !WIKI.salary[slug][1]).map(([slug, rules]) => [slug, back(rules, 1000, WIKI.places[0].kinds, 0.1)[0]]).sort((a, b) => b[1] - a[1]), banks = new Set();
      const three = sample.filter(([slug]) => { const b = deck.get(slug).querySelector(".firmname").textContent; return !banks.has(b) && banks.add(b); }).slice(0, 3).map(([slug]) => slug);
      empty.innerHTML = `<p class="acts"><button type="button" class="btn go" data-choose>${both("Choose the first card", "เลือกใบแรก")}</button><button type="button" class="btn" data-sample="${three.join(",")}">${both("Show an example with 3 cards", "ดูตัวอย่าง 3 ใบ")}</button></p>
        <p class="soft">${both("You can also press “Compare” on any card of this site.", "หรือกด “เทียบ” ที่บัตรใบไหนก็ได้ในเว็บนี้")}</p>`;
    } else if (cards.length === 1) empty.innerHTML = `<p class="lede">${both("Add one more card to compare.", "เพิ่มอีกหนึ่งใบเพื่อเทียบ")}</p>`;
    compare();
  };

  const seek = one("choose");
  const sift = () => {
    const typed = seek.value.toLowerCase().split(/\s+/).filter(Boolean);
    let left = 0;
    for (const [slug, li] of deck) { li.hidden = rivals.list.includes(slug) || !typed.every((w) => li.dataset.find.includes(w)); left += !li.hidden; }
    one("nochoice").hidden = left > 0;
  };
  seek.addEventListener("input", sift);
  form.addEventListener("input", compare);
  form.addEventListener("submit", (e) => e.preventDefault());
  document.addEventListener("click", async (e) => {
    const hit = e.target.closest("[data-choose],[data-put],[data-off],[data-sample],[data-copy],[data-whole],[data-shut]"), d = hit?.dataset;
    if (e.target === chooser || (d && "shut" in d)) return chooser.close();
    if (!d) return;
    if ("choose" in d) { seek.value = ""; sift(); chooser.showModal(); chooser.scrollTop = 0; }
    else if (d.put) { chooser.close(); rivals.set([...rivals.list, d.put]); draw(); top.querySelector("[data-choose]")?.focus({ preventScroll: true }); }
    else if (d.off) { rivals.set(rivals.list.filter((c) => c !== d.off)); draw(); }
    else if (d.sample) { rivals.set(d.sample.split(",")); draw(); }
    else if ("whole" in d) { hit.parentElement.classList.remove("long"); hit.remove(); }
    else if ("copy" in d) {
      try { await navigator.clipboard.writeText(rivals.link()); hit.innerHTML = both("Copied", "คัดลอกแล้ว"); } catch { hit.innerHTML = both("Copy it from the address bar", "คัดลอกจากช่องที่อยู่เว็บ"); }
    }
  });
  draw();
}
