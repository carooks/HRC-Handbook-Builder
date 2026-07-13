function reviewer() {
  let r = localStorage.getItem("hb_reviewer");
  if (!r) { r = prompt("Your name / email (recorded on sign-offs):") || "console"; localStorage.setItem("hb_reviewer", r); }
  return r;
}
function msg(t, cls) { const m = document.getElementById("msg"); if (m) { m.textContent = t; m.className = "msg " + (cls || ""); } }

async function saveSignoff() {
  const head = document.querySelector(".state-head");
  const code = head.dataset.code, version = head.dataset.version;
  const items = [];
  document.querySelectorAll(".prow").forEach(row => {
    const cls = row.querySelector(".fclass").value;
    if (!cls) return;                              // only send rows the reviewer classed
    items.push({ idx: +row.dataset.idx,
                 final_name: row.querySelector(".fname").value.trim(),
                 final_class: cls,
                 default: row.querySelector(".fdefault").value.trim() });
  });
  if (!items.length) { msg("Nothing to save — set a class on at least one row.", "bad"); return; }
  const res = await fetch(`/state/${code}/signoff`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ version, by: reviewer(), items })
  });
  if (res.status === 409) { msg("Conflict: this log changed since you loaded it. Reload.", "bad"); return; }
  const j = await res.json();
  if (j.ok) { msg(`Saved. ${j.pending} still pending.`, "ok"); setTimeout(() => location.reload(), 700); }
  else msg("Save failed.", "bad");
}

async function doAction(action) {
  const code = document.querySelector(".state-head").dataset.code;
  if (action === "register" && !confirm(`Register ${code}? Runs gate + preservation + sign-off checks, then bumps the manifest.`)) return;
  msg(action + "…");
  const res = await fetch(`/state/${code}/${action}`, { method: "POST" });
  const j = await res.json();
  if (j.ok) {
    if (action === "register") msg(j.already ? "Already registered." : `Registered → manifest draft${j.draft_version} (${j.registered}/51).`, "ok");
    else msg(`Recompiled: ${j.proposals} proposals, ${j.unresolved} unresolved.`, "ok");
    setTimeout(() => location.reload(), 1000);
  } else {
    msg(`${action} refused: ${j.reason}` + (j.pending ? ` (${j.pending.length} pending)` : "") + (j.problems ? " — " + j.problems[0] : ""), "bad");
  }
}

// Client management
function toggleSidebar() {
  document.querySelector(".sidebar").classList.toggle("open");
}

function markFinal(handbookId) {
  if (!confirm("Mark this handbook as final? You won't be able to edit it after.")) return;
  // TODO: POST to mark handbook as final
}

document.addEventListener("DOMContentLoaded", () => {
  // Close sidebar when clicking a nav link on mobile
  if (window.innerWidth <= 900) {
    document.querySelectorAll(".nav-item").forEach(link => {
      link.addEventListener("click", () => {
        document.querySelector(".sidebar").classList.remove("open");
      });
    });
  }
});
