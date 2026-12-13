const fs = require("fs");
const path = require("path");
const root = "C:/Users/Amar/Antigravity/Cinebox/cinebox/.next";
const files = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".map")) files.push(p);
  }
})(root);
const targets = ["src/components/AuthScreen.tsx", "src/app/login/page.tsx", "src/app/signup/page.tsx"];
for (const f of files) {
  const raw = fs.readFileSync(f, "utf8");
  let j;
  try { j = JSON.parse(raw); } catch { continue; }
  if (!j.sources || !j.sourcesContent) continue;
  j.sources.forEach((s, i) => {
    if (targets.includes(s) && j.sourcesContent[i]) {
      console.log("=== " + f + " :: " + s);
      console.log(j.sourcesContent[i]);
    }
  });
}
