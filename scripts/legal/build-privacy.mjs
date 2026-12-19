// Builds the public privacy policy page from the same source the app shows at /privacy.
// Usage: node scripts/legal/build-privacy.mjs [outDir]   (Node 22.18+ runs the .ts import directly)
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { privacyText } from "../../src/legal/privacy.ts";

const outDir = process.argv[2] ?? "site";
const escape = (value) =>
  value.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );

const section = (lang) => {
  const policy = privacyText(lang);
  return `<article lang="${lang}" id="${lang}">
<h1>${escape(policy.title)}</h1>
<p class="muted">${escape(policy.effective)}</p>
${policy.sections
  .map(
    (s) =>
      `<h2>${escape(s.heading)}</h2>\n${s.body.map((p) => `<p>${escape(p)}</p>`).join("\n")}`,
  )
  .join("\n")}
</article>`;
};

const page = (title, body) => `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
body{font:16px/1.7 -apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif;max-width:760px;margin:0 auto;padding:32px 20px;color:#172039;background:#F7F8FA}
h1{font-size:28px;margin:0 0 4px}h2{font-size:19px;margin:28px 0 8px}
.muted{color:#5B6479}nav a{margin-right:16px}article{margin-bottom:56px}
@media (prefers-color-scheme:dark){body{color:#F0F3FA;background:#111725}.muted{color:#A7B0C2}a{color:#9DC4FF}}
</style>
</head>
<body>
${body}
</body>
</html>
`;

mkdirSync(join(outDir, "privacy"), { recursive: true });
writeFileSync(
  join(outDir, "privacy", "index.html"),
  page(
    "Finish Coach 개인정보처리방침 · Privacy Policy",
    `<nav><a href="#ko">한국어</a><a href="#en">English</a></nav>\n${section("ko")}\n${section("en")}`,
  ),
);
writeFileSync(
  join(outDir, "index.html"),
  page(
    "Finish Coach",
    `<h1>Finish Coach</h1>\n<p><a href="./privacy/">개인정보처리방침 · Privacy Policy</a></p>`,
  ),
);
console.log(`Wrote ${join(outDir, "privacy", "index.html")}`);
