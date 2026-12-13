const fs = require("fs");
const path = require("path");
const root = "C:/Users/Amar/Antigravity/Cinebox/cinebox/.next";
const out = [];
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else out.push(p);
  }
})(root);
out.forEach((p) => console.log(p));
