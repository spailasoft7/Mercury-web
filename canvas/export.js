/* export.js — adds a "canvas" button to your notes app.
   It copies your saved notes so you can paste them into Spailã Canvas.
   It does NOT change script.js, and it only reads your notes (never edits them). */
(function () {
  const btn = document.getElementById("export-notes");
  if (!btn) return;

  btn.addEventListener("click", async function () {
    const saved = JSON.parse(localStorage.getItem("notes")) || [];
    const text = JSON.stringify({ format: "mercury-notes", version: 1, notes: saved });
    let ok = false;

    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch (e) {
      /* fallback for browsers that block the clipboard API */
      const t = document.createElement("textarea");
      t.value = text;
      document.body.appendChild(t);
      t.select();
      try { ok = document.execCommand("copy"); } catch (e2) {}
      t.remove();
    }

    btn.innerText = ok ? "copied!" : "failed";
    setTimeout(function () { btn.innerText = "canvas"; }, 1500);
  });
})();
