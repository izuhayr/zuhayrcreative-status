// The second monitor: checks the clients' own address from GitHub's network and writes status.json beside the page.
import { readFileSync, writeFileSync } from "node:fs";
const URLS = [["https://portal.zuhayrcreative.org/terms", false], ["https://portal.zuhayrcreative.org/api/portal/book/creative", true]];
async function check(url, wantJson) {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { "cache-control": "no-cache" }, redirect: "manual" });
    if (r.status !== 200) return false;
    if (wantJson) await r.json();
    return true;
  } catch { return false; }
}
let s = { status: "up", since: null, upAt: null, checkedAt: null, fails: 0, firstFailAt: 0 };
try { s = { ...s, ...JSON.parse(readFileSync("status.json", "utf8")) }; } catch { /* first run */ }
const now = Date.now();
const ok = (await Promise.all(URLS.map(([u, j]) => check(u, j)))).every(Boolean);
if (ok) { if (s.status === "down") { s.status = "up"; s.upAt = now; } s.fails = 0; s.firstFailAt = 0; }
else { s.fails++; if (s.fails === 1) s.firstFailAt = now; if (s.status !== "down" && s.fails >= 2) { s.status = "down"; s.since = s.firstFailAt; } }
s.checkedAt = now;
writeFileSync("status.json", JSON.stringify(s) + "\n");
console.log(JSON.stringify(s));
