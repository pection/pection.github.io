// Small helpers shared by every page. The pages can still be read without them.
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
