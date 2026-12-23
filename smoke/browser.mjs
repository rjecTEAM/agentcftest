import { runCheck } from "./check.mjs";
const el = id => document.getElementById(id);
const report = (id, value) => { el(id).textContent = value; };
const button = el("start");
el("commit").href = "https://github.com/rjecTEAM/agentcftest/commit/" + REVISION;
report("commit", REVISION.slice(0, 10));
report("endpoint", new URL("/mcp", location.href).href);
button.onclick = async () => {
  button.disabled = true;
  for (const id of ["connect","ping","list","call","nonce"]) report(id, "…");
  report("status", "Testing…");
  try {
    const { nonce } = await runCheck(new URL("/mcp", location.href), REVISION, report);
    report("nonce", nonce);
    report("status", "All checks passed");
  } catch (e) {
    report("status", "Check failed");
    report("nonce", e.message);
  } finally {
    button.textContent = "Run again";
    button.disabled = false;
  }
};
