const fs = require("fs");
const p = "C:/Users/Amar/Antigravity/Cinebox/cinebox/.next/dev/chunks/ssr/_1sp0qhtaweq68._.js.map";
if (!fs.existsSync(p)) { console.log("missing"); process.exit(0); }
const s = fs.readFileSync(p, "utf8");
console.log(s.slice(0, 300));
