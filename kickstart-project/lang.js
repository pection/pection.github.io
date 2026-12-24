// Language switch shared by every project page. Loaded in <head> so the page never flashes the wrong language.
{
  const root = document.documentElement;
  const set = (lang) => {
    root.dataset.lang = root.lang = lang;
    try { localStorage.setItem("lang", lang); } catch {}
    for (const b of document.querySelectorAll("[data-set-lang]")) b.setAttribute("aria-pressed", b.dataset.setLang === lang);
  };
  let saved = null;
  try { saved = localStorage.getItem("lang"); } catch {}
  const asked = new URLSearchParams(location.search).get("lang");
  const first = [asked, saved, navigator.language.slice(0, 2)].find((l) => l === "th" || l === "en") || "en";
  root.dataset.lang = root.lang = first;
  addEventListener("DOMContentLoaded", () => {
    set(first);
    for (const b of document.querySelectorAll("[data-set-lang]")) b.addEventListener("click", () => set(b.dataset.setLang));
  });
}
