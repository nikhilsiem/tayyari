// Illustrated portraits for Brightor's original tutors (fictional; drawn, not photos of anyone).
// node scripts/house-teachers/portraits.cjs -> public/avatar/house/<id>.jpg (768x768). Face geometry is fixed so the
// mouth/eye boxes in lib/server/house-teachers.ts line up: eyes at y=0.47, mouth at y=0.632.
const { chromium } = require("playwright");
const path = require("path");
const fs = require("fs");
// Looks come from each tutor's front matter ("look": bg, skin, shade, hair, style, cloth, trim, lips, and optional
// bindi, earrings, flowers, glasses, beard, moustache, scarf). Styles: bun braid open short side ponytail curly hijab.
const P = Object.fromEntries(
  fs
    .readdirSync(__dirname)
    .filter((f) => f.endsWith(".md"))
    .map((f) => {
      const m = /^---\n([\s\S]*?)\n---\n/.exec(fs.readFileSync(path.join(__dirname, f), "utf8"));
      const t = JSON.parse(m[1]);
      return t.face ? null : [t.id.split("-")[0], t.look]; // tutors with a photo (photos.py) keep it
    })
    .filter(Boolean),
);
function svg(p) {
  const hairBack = {
    bun: `<circle cx="384" cy="150" r="70" fill="${p.hair}"/><path d="M230 330 Q236 150 384 140 Q532 150 538 330 L540 420 Q520 300 384 280 Q248 300 228 420 Z" fill="${p.hair}"/>`,
    braid: `<path d="M226 340 Q232 150 384 142 Q536 150 542 340 L548 560 Q560 640 520 700 L500 700 Q530 620 510 520 Q500 330 384 290 Q268 330 258 520 Q240 640 268 700 L248 700 Q208 640 220 560 Z" fill="${p.hair}"/>`,
    open: `<path d="M214 360 Q216 140 384 134 Q552 140 554 360 L566 640 Q510 690 470 660 Q520 520 500 380 Q470 300 384 296 Q298 300 268 380 Q248 520 298 660 Q258 690 202 640 Z" fill="${p.hair}"/>`,
    short: `<path d="M244 330 Q238 160 384 150 Q530 160 524 330 Q514 250 384 240 Q254 250 244 330 Z" fill="${p.hair}"/>`,
    side: `<path d="M244 340 Q236 156 390 148 Q536 158 526 330 Q500 230 420 236 Q330 226 260 300 Z" fill="${p.hair}"/>`,
    ponytail: `<path d="M500 230 Q600 260 590 420 Q584 520 540 590 Q560 470 520 360 Z" fill="${p.hair}"/><path d="M234 330 Q238 150 384 142 Q530 150 534 330 Q510 250 384 240 Q258 250 234 330 Z" fill="${p.hair}"/>`,
    curly: `<g fill="${p.hair}">${[[270, 250], [320, 200], [384, 184], [448, 200], [498, 250], [250, 310], [518, 310]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="52"/>`).join("")}</g>`,
    hijab: `<path d="M206 420 Q204 150 384 136 Q564 150 562 420 L572 600 Q480 640 384 640 Q288 640 196 600 Z" fill="${p.scarf}"/>`,
  }[p.style];
  const fringe = {
    bun: `<path d="M262 330 Q300 230 384 224 Q470 230 506 330 Q470 268 384 262 Q300 268 262 330 Z" fill="${p.hair}"/>`,
    braid: `<path d="M264 330 Q300 226 384 222 Q468 226 504 330 Q462 266 384 260 Q306 266 264 330 Z" fill="${p.hair}"/>`,
    open: `<path d="M262 340 Q290 222 384 218 Q478 222 506 340 Q470 260 420 258 Q384 300 300 280 Z" fill="${p.hair}"/>`,
    short: `<path d="M262 318 Q300 226 384 222 Q468 226 506 318 Q470 262 384 258 Q298 262 262 318 Z" fill="${p.hair}"/>`,
    side: `<path d="M262 330 Q290 222 400 220 Q480 226 506 300 Q440 250 360 270 Q300 290 262 330 Z" fill="${p.hair}"/>`,
    ponytail: `<path d="M262 322 Q300 226 384 222 Q468 226 506 322 Q466 264 384 258 Q302 264 262 322 Z" fill="${p.hair}"/>`,
    curly: `<g fill="${p.hair}">${[[290, 270], [340, 240], [384, 232], [428, 240], [478, 270]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="34"/>`).join("")}</g>`,
    hijab: `<path d="M248 380 Q244 200 384 192 Q524 200 520 380 L520 300 Q500 236 384 232 Q268 236 248 300 Z" fill="${p.scarf}"/><path d="M256 330 Q300 250 384 246 Q468 250 512 330" stroke="${p.trim}" stroke-width="6" fill="none"/>`,
  }[p.style];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 768 768">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.bg[0]}"/><stop offset="1" stop-color="${p.bg[1]}"/></linearGradient>
  <radialGradient id="cheek" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#e0786a" stop-opacity=".28"/><stop offset="1" stop-color="#e0786a" stop-opacity="0"/></radialGradient></defs>
  <rect width="768" height="768" fill="url(#bg)"/>
  ${hairBack}
  <path d="M150 768 Q160 620 290 590 L478 590 Q608 620 618 768 Z" fill="${p.cloth}"/>
  <path d="M330 590 L384 680 L438 590 Z" fill="${p.trim}"/>
  <path d="M342 520 L342 600 Q384 640 426 600 L426 520 Z" fill="${p.shade}"/>
  <ellipse cx="384" cy="380" rx="128" ry="160" fill="${p.skin}"/>
  ${p.style === "hijab" ? "" : `<ellipse cx="258" cy="392" rx="18" ry="34" fill="${p.shade}"/><ellipse cx="510" cy="392" rx="18" ry="34" fill="${p.shade}"/>`}
  ${p.earrings ? `<circle cx="258" cy="438" r="9" fill="${p.earrings}"/><circle cx="510" cy="438" r="9" fill="${p.earrings}"/>` : ""}
  ${fringe}
  ${p.flowers ? `<g fill="#fff8e6">${[0, 1, 2, 3, 4].map((i) => `<circle cx="${520 + i * 6}" cy="${250 + i * 14}" r="8"/>`).join("")}</g>` : ""}
  <path d="M300 324 Q330 312 360 322" stroke="${p.hair}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="M408 322 Q438 312 468 324" stroke="${p.hair}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <ellipse cx="330" cy="361" rx="22" ry="13" fill="#fdfaf3"/><ellipse cx="438" cy="361" rx="22" ry="13" fill="#fdfaf3"/>
  <circle cx="331" cy="361" r="10" fill="#2a1a12"/><circle cx="439" cy="361" r="10" fill="#2a1a12"/>
  <circle cx="334" cy="357" r="3" fill="#fff"/><circle cx="442" cy="357" r="3" fill="#fff"/>
  <path d="M308 352 Q330 340 352 352" stroke="#2a1a12" stroke-width="3" fill="none"/><path d="M416 352 Q438 340 460 352" stroke="#2a1a12" stroke-width="3" fill="none"/>
  ${p.glasses ? `<g stroke="#2b2b33" stroke-width="5" fill="none"><rect x="292" y="332" width="76" height="56" rx="20"/><rect x="400" y="332" width="76" height="56" rx="20"/><path d="M368 356 Q384 346 400 356"/></g>` : ""}
  ${p.bindi ? `<circle cx="384" cy="318" r="7" fill="#b3261e"/>` : ""}
  <path d="M384 372 Q376 418 366 428 Q384 440 402 428" stroke="${p.shade}" stroke-width="5" fill="none" stroke-linecap="round"/>
  <ellipse cx="300" cy="430" rx="34" ry="22" fill="url(#cheek)"/><ellipse cx="468" cy="430" rx="34" ry="22" fill="url(#cheek)"/>
  ${p.beard ? `<path d="M262 410 Q270 520 384 548 Q498 520 506 410 Q490 500 384 512 Q278 500 262 410 Z" fill="${p.hair}" opacity=".9"/>` : ""}
  ${p.moustache || p.beard ? `<path d="M340 462 Q384 444 428 462 Q384 458 340 462 Z" fill="${p.hair}"/>` : ""}
  <path d="M344 478 Q384 486 424 478 Q384 512 344 478 Z" fill="${p.lips}"/>
  <path d="M344 478 Q384 494 424 478" stroke="#5a2a26" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M338 474 Q342 480 346 478" stroke="${p.shade}" stroke-width="3" fill="none"/><path d="M430 474 Q426 480 422 478" stroke="${p.shade}" stroke-width="3" fill="none"/>
</svg>`;
}
(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 768, height: 768 } });
  for (const [id, p] of Object.entries(P)) {
    await pg.setContent(`<html><body style="margin:0">${svg(p)}</body></html>`);
    await pg.screenshot({ path: path.join(__dirname, "../../public/avatar/house", `${id}.jpg`), type: "jpeg", quality: 88 });
  }
  await b.close();
})();
