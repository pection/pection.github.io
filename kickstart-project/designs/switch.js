// The bar at the bottom that moves between the designs. Every page still works without it.
{
  const designs = [
    ["", "Now", "แบบเดิม"], ["blocks", "Blocks", "บล็อก"], ["paper", "Paper", "กระดาษ"],
    ["magazine", "Magazine", "นิตยสาร"], ["cinema", "Cinema", "โรงหนัง"], ["map", "Map", "แผนที่"],
  ];
  const here = designs.findIndex(([id]) => id && location.pathname.includes(`/designs/${id}/`));
  const label = (en, th) => `<span lang="en">${en}</span><span lang="th">${th}</span>`;
  const bar = document.createElement("nav");
  bar.className = "designs-bar";
  bar.setAttribute("aria-label", "Designs / แบบหน้าเว็บ");
  bar.innerHTML = `<a class="all" href="../index.html"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path fill="currentColor" d="M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"/></svg>${label("All", "ทั้งหมด")}</a>`
    + designs.map(([id, en, th], i) => `<a href="${id ? `../${id}/index.html` : "../../index.html"}" class="${Math.abs(i - here) === 1 ? "near" : ""}"${i === here ? ' aria-current="page"' : ""}>${label(en, th)}</a>`).join("");
  const style = document.createElement("style");
  style.textContent = `
.designs-bar{position:fixed;z-index:900;left:50%;bottom:calc(14px + env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:2px;padding:4px;border:1px solid #a9aab6;border-radius:14px;background:#fff;color:#1d1d24;box-shadow:0 6px 22px rgb(0 0 0/.2);font:600 14px/1.4 system-ui,"Noto Sans Thai",sans-serif}
.designs-bar a{display:flex;align-items:center;gap:7px;min-height:44px;padding:0 13px;border-radius:10px;color:#1d1d24;text-decoration:none;white-space:nowrap}
.designs-bar a:hover{background:#e9e9ef;color:#1d1d24}
.designs-bar a[aria-current]{background:#1d1d24;color:#fff}
.designs-bar a:focus-visible{outline:3px solid #2e5aa8;outline-offset:1px}
@media (max-width:760px){.designs-bar a:not(.all,.near,[aria-current]){display:none}}
@media print{.designs-bar{display:none}}`;
  document.head.append(style);
  document.body.append(bar);
}
