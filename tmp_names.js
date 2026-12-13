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
const names = new Set();
for (const f of files) {
  let j;
  try { j = JSON.parse(fs.readFileSync(f, "utf8")); } catch { continue; }
  if (j.sources) j.sources.forEach((s) => names.add(s));
}
[...names].sort().forEach((s) => console.log(s));
