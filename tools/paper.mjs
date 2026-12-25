// Turns one written document into HTML that looks like a real paper.
// Every row that can be pointed at carries data-l, so its place on the finished picture is known.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** "~text" is handwriting. "30=>28" is a printed 30 struck out with 28 written beside it. */
export const cellHtml = (c) => {
  c = String(c ?? "");
  const strike = c.match(/^(.*?)=>(.*)$/);
  if (strike) return `<s class="struck">${esc(strike[1])}</s> <b class="hand">${esc(strike[2])}</b>`;
  if (c.startsWith("~")) return `<span class="hand">${esc(c.slice(1))}</span>`;
  return esc(c);
};
export const cellText = (c) => {
  c = String(c ?? "");
  const strike = c.match(/^(.*?)=>(.*)$/);
  if (strike) return `${strike[1]} (struck out) ${strike[2]} (handwritten)`;
  return c.startsWith("~") ? c.slice(1) : c;
};

const seedOf = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const rng = (seed) => () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

const HAZARD = {
  flame: "M50 18c6 14 20 20 20 38a20 20 0 0 1-40 0c0-8 4-12 8-18 2 6 5 8 7 8 1-10-1-18 5-28z",
  corrosive: "M24 34h22l4 8M30 34l-4 18M54 30h22l-4 9M28 74h44M34 62c4 6 8 6 12 0M60 48c0 6 6 8 6 14",
  exclamation: "M50 22v32M50 66v6",
  environment: "M22 72h56M34 72V40M34 52l-8-8M34 48l9-9M52 66c8-8 18-8 24 0-6 8-16 8-24 0z",
  oxidizer: "M50 20c5 10 14 14 14 26a14 14 0 0 1-28 0c0-6 3-8 6-12M34 72h32M50 62v10",
  skull: "M50 24c-14 0-20 9-20 19 0 8 4 11 8 13v8h24v-8c4-2 8-5 8-13 0-10-6-19-20-19zM41 44h.1M59 44h.1M30 72l40 8M70 72l-40 8",
  gas: "M30 62l34-28 8 8-34 28zM66 36l6-6",
};

const HEALTH = `<g transform="translate(12 12) scale(.76)"><circle cx="50" cy="24" r="13" fill="#111"/><path d="M22 84V62c0-14 11-22 28-22s28 8 28 22v22z" fill="#111"/><path d="M50 44l4 11 11-5-6 10 12 4-12 4 6 10-11-5-4 11-4-11-11 5 6-10-12-4 12-4-6-10 11 5z" fill="#fff"/></g>`;

const SHAPES = {
  bracket: `<path d="M60 40h60v110h150v70H60z"/><circle cx="90" cy="70" r="14"/><circle cx="236" cy="185" r="14"/>`,
  plate: `<rect x="60" y="50" width="230" height="150" rx="10"/><circle cx="90" cy="80" r="11"/><circle cx="260" cy="80" r="11"/><circle cx="90" cy="170" r="11"/><circle cx="260" cy="170" r="11"/><rect x="140" y="95" width="70" height="60" rx="8"/>`,
  shaft: `<path d="M40 105h50V85h110v20h70v-10h40v60h-40v-10h-70v20H90v-20H40z"/><path class="c" d="M25 125h305"/>`,
  flange: `<circle cx="170" cy="125" r="88"/><circle cx="170" cy="125" r="38"/><circle class="c" cx="170" cy="125" r="64"/><circle cx="170" cy="61" r="9"/><circle cx="170" cy="189" r="9"/><circle cx="106" cy="125" r="9"/><circle cx="234" cy="125" r="9"/>`,
  housing: `<path d="M60 60h70l20-24h60l20 24h60v150H60z"/><circle cx="175" cy="135" r="46"/><circle cx="175" cy="135" r="24"/><circle cx="85" cy="85" r="8"/><circle cx="265" cy="85" r="8"/><circle cx="85" cy="185" r="8"/><circle cx="265" cy="185" r="8"/>`,
};

function block(b, i) {
  const line = (inner, text, tag = "div", cls = "", extra = "") =>
    `<${tag} class="${cls}" data-l="${esc(text)}"${extra}>${inner}</${tag}>`;
  if (b.meta)
    return `<div class="meta">${b.meta.map(([k, v]) => line(`<span>${esc(k)}</span><b>${cellHtml(v)}</b>`, `${k}: ${cellText(v) || "(blank)"}`)).join("")}</div>`;
  if (b.mail)
    return `<div class="mail">${b.mail.map(([k, v]) => line(`<span>${esc(k)}</span><b>${esc(v)}</b>`, `${k}: ${v}`)).join("")}</div>`;
  if (b.sides)
    return `<div class="sides">${b.sides.map(([h, ...l]) => `<div><h6>${esc(h)}</h6>${l.map((t) => line(cellHtml(t), `${h}: ${cellText(t)}`)).join("")}</div>`).join("")}</div>`;
  if (b.cols) {
    const right = b.cols.map((c) => c.endsWith(">"));
    const cols = b.cols.map((c) => c.replace(/>$/, ""));
    return `<table><thead><tr>${cols.map((c, k) => `<th class="${right[k] ? "r" : ""}">${esc(c)}</th>`).join("")}</tr></thead><tbody>${b.rows
      .map((r) => {
        const text = r.map((c, k) => (cellText(c) === "" ? `${cols[k]} (blank)` : cellText(c))).join(" ");
        return `<tr data-l="${esc(text)}">${cols.map((_, k) => `<td class="${right[k] ? "r" : ""}">${cellHtml(r[k])}</td>`).join("")}</tr>`;
      })
      .join("")}</tbody></table>`;
  }
  if (b.totals)
    return `<div class="totals">${b.totals.map(([k, v, big]) => line(`<span>${esc(k)}</span><b>${cellHtml(v)}</b>`, `${k} ${cellText(v)}`, "div", big ? "big" : "")).join("")}</div>`;
  if (b.text) return `<div class="text">${b.text.map((t) => line(cellHtml(t), cellText(t), "p")).join("")}</div>`;
  if (b.head) return `<h3>${esc(b.head)}</h3>`;
  if (b.fields)
    return `<div class="fields">${b.fields.map(([k, v]) => line(`<span>${esc(k)}</span><b>${cellHtml(v)}</b>`, `${k}: ${cellText(v) || "(blank)"}`)).join("")}</div>`;
  if (b.checks)
    return `<div class="checks">${b.checks.map(([on, t]) => line(`<i>${on ? "✓" : ""}</i>${esc(t)}`, `${on ? "[x]" : "[ ] (not ticked)"} ${t}`)).join("")}</div>`;
  if (b.sign)
    return `<div class="signs">${b.sign.map(([n, l]) => line(`<b class="hand">${esc(n || "")}</b><span>${esc(l)}</span>`, `${l}: ${n ? `signed ${n}` : "(not signed)"}`)).join("")}</div>`;
  if (b.stamp) return line(`<b>${esc(b.stamp[0])}</b><span>${esc(b.stamp[1] || "")}</span>`, `Stamp: ${b.stamp.slice(0, 2).join(" ")}`, "div", `stamp ${b.stamp[2] || "red"}`);
  if (b.hand) return line(esc(b.hand), `Handwritten: ${b.hand}`, "div", "note hand");
  if (b.hazards)
    return `<div class="ghs"><div class="dia">${b.hazards.map((h) => `<svg viewBox="0 0 100 100"><path d="M50 4 96 50 50 96 4 50z" fill="#fff" stroke="#c81e1e" stroke-width="6"/>${h === "health" ? HEALTH : `<path d="${HAZARD[h] || HAZARD.exclamation}" fill="none" stroke="#111" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" transform="translate(12 12) scale(.76)"/>`}</svg>`).join("")}</div>${b.word ? line(esc(b.word), `Signal word: ${b.word}`, "div", "word") : ""}</div>`;
  if (b.draw) {
    const d = b.draw;
    return `<div class="draw"><svg viewBox="0 -34 350 294"><defs><marker id="m${i}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto-start-reverse"><path d="M0 1 7 4 0 7z"/></marker></defs><g class="part">${SHAPES[d.shape] || SHAPES.plate}</g><g class="dim"><path marker-start="url(#m${i})" marker-end="url(#m${i})" d="M60 242h230"/><path marker-start="url(#m${i})" marker-end="url(#m${i})" d="M326 40v170"/></g><text x="175" y="238" data-l="Overall length ${esc(d.w)}">${esc(d.w)}</text><text x="340" y="125" transform="rotate(-90 340 125)" data-l="Overall height ${esc(d.h)}">${esc(d.h)}</text>${(d.calls || []).map((c, k) => `<text x="8" y="${-22 + k * 13}" class="s" data-l="Callout: ${esc(c)}">${esc(c)}</text>`).join("")}</svg></div>`;
  }
  if (b.barcode) return `<div class="bar">*${esc(b.barcode)}*</div>`;
  if (b.rule) return `<hr>`;
  throw new Error(`Unknown block: ${JSON.stringify(b).slice(0, 80)}`);
}

const FONT = {
  band: '"Fira Sans"', classic: "Gelasio", mono: '"DejaVu Mono","IBM Plex Mono"', form: "Lato", plain: "Inter", letter: "Merriweather",
  email: "Inter", sheet: '"Fira Sans"', cert: "Gelasio", ticket: '"IBM Plex Mono"', label: '"Roboto Condensed"', drawing: '"IBM Plex Mono"', typed: '"Courier Prime"',
};

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#fff}
.root{position:relative;width:1000px;overflow:hidden;color:#16181d}
.page{position:relative;width:1000px;min-height:760px;background:#fff;padding:54px 62px 26px;font-size:19px;line-height:1.4;display:flex;flex-direction:column}
.page>*{flex:none}
.top{display:flex;justify-content:space-between;gap:30px;align-items:flex-start;margin-bottom:26px}
.top h1{margin:0;font-size:25px;line-height:1.2;font-weight:700}.top p{margin:1px 0;font-size:16.5px;color:#555}
.top h2{margin:0;font-size:38px;line-height:1.1;font-weight:500;text-align:right;max-width:520px}
h3{font-size:19px;margin:22px 0 6px;font-weight:700}
.meta{display:grid;grid-template-columns:1fr 1fr;column-gap:40px;margin-bottom:22px}
.meta>div,.mail>div{display:flex;justify-content:space-between;gap:16px;border-bottom:1px solid #ccc;padding:7px 0}.meta>div>span{color:#555;flex:none}.meta b{font-weight:600;text-align:right}
.sides{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:26px;margin-bottom:24px}h6{margin:0 0 3px;font-size:16px;font-weight:400;color:#666}
table{border-collapse:collapse;width:100%;margin:4px 0 18px}th{font-size:17px;text-align:left;font-weight:600;padding:9px 9px;border-bottom:2px solid #222;vertical-align:bottom}td{padding:10px 9px;border-bottom:1px solid #d4d4d4;vertical-align:top}.r{text-align:right}
.totals{align-self:flex-end;width:400px;margin:2px 0 20px}.totals>div{display:flex;justify-content:space-between;gap:18px;padding:7px 9px;border-bottom:1px solid #d4d4d4}.totals .big{font-size:23px;font-weight:700;border-bottom:2.5px solid #222}
.text{margin:6px 0 14px}.text p{margin:0 0 8px}
.fields{border:2px solid #222;margin:6px 0 20px}.fields>div{display:flex;border-bottom:1.5px solid #222;min-height:46px;align-items:center}.fields>div:last-child{border:0}.fields>div>span{width:38%;padding:7px 12px;color:#444;border-right:1px solid #999;align-self:stretch;display:flex;align-items:center;font-size:17px}.fields b{padding:4px 14px;font-weight:500;flex:1}
.checks{margin:6px 0 18px}.checks>div{display:flex;gap:12px;align-items:center;padding:5px 0}.checks i{width:21px;height:21px;border:2px solid #333;display:inline-grid;place-items:center;font:700 21px/1 Caveat;color:#1c2f7a;flex:none}
.signs{display:flex;flex-wrap:wrap;gap:14px 46px;margin:20px 0 18px}.signs>div{width:380px}.signs b{display:block;min-height:46px;border-bottom:1.5px solid #333;padding:0 12px;font-size:35px;line-height:46px}.signs span{font-size:16px;color:#555}
.hand{font-family:var(--hand,Caveat);color:#1c2f7a;font-weight:600;font-size:1.42em;line-height:1}
.struck{text-decoration-thickness:2.5px;text-decoration-color:#1c2f7a}
.stamp{position:absolute;right:86px;top:var(--st,250px);transform:rotate(-8deg);border:4px solid currentColor;border-radius:8px;padding:6px 18px;text-align:center;opacity:.72;line-height:1.15;mix-blend-mode:multiply}.stamp b{display:block;font-size:25px;letter-spacing:.03em}.stamp span{font-size:18px;font-weight:600}.red{color:#b3261e}.blue{color:#1f3f9a}.green{color:#176a3a}
.note{font-size:37px;transform:rotate(-3deg);margin:14px 0 26px 26px}
.foot{margin-top:auto;padding-top:9px;border-top:1.5px dashed #aaa;text-align:center;font:14.5px Lato;color:#555}
.ghs{display:flex;align-items:center;gap:26px;margin:4px 0 18px}.dia{display:flex;gap:8px}.dia svg{width:118px}.word{font-size:52px;font-weight:800;color:#c81e1e}
.draw{border:2px solid #222;padding:10px;margin-bottom:0}.draw svg{display:block;width:100%;max-height:600px}.part *{fill:#f3f6fb;stroke:#1a2540;stroke-width:2.4}.part circle{fill:#fff}.part .c{fill:none;stroke-dasharray:14 4 3 4;stroke-width:1}.dim path{stroke:#444;stroke-width:1;fill:none}.draw text{font-size:11px;text-anchor:middle;fill:#111}.draw .s{font-size:9.5px;text-anchor:start}
.bar{font:62px/1 "Libre Barcode 39";margin:6px 0 10px}
.band .top{background:var(--c);color:#fff;margin:-54px -62px 32px;padding:34px 62px 30px}.band .top p{color:#fffc}.band th{background:var(--c);color:#fff;border:0}
.classic .top{flex-direction:column;align-items:center;text-align:center;gap:10px;border-bottom:2px solid #333;padding-bottom:18px}.classic .top h2{text-align:center}
.mono .page{font-size:16.8px}.mono .top h1{font-size:21px}.mono .top h2{font-size:28px;font-weight:700}.mono .meta>div{border-bottom:1px dotted #999}.mono td{padding:7px 9px}
.form .top{border:2.5px solid #222;padding:16px 18px;margin-bottom:0}.form .top h2{font-weight:800;font-size:33px}.form .meta{gap:0;border:2.5px solid #222;border-top:0}.form .meta>div{padding:9px 16px;border-bottom:1.5px solid #222}.form .meta>div:nth-child(odd){border-right:1.5px solid #222}.form td,.form th{border:1.5px solid #333}.form th{background:#e9e9e9}
.letter .page{font-size:18px;line-height:1.65;padding-top:64px}.letter .top{border-bottom:3px solid var(--c)}.letter .top h1{color:var(--c)}.letter .top h2{font-size:26px}.letter .text p{margin-bottom:14px}
.email .page{padding-top:32px}.email .top{border-bottom:1px solid #ccc;padding-bottom:12px;margin-bottom:8px}.email .top h2{font-size:27px;text-align:left;order:-1;font-weight:600}.email .top>div{text-align:right}.email .top h1{font-size:17px;color:#777;font-weight:500}.mail{margin-bottom:22px}.mail>div{justify-content:flex-start;border:0;padding:2px 0;font-size:17px}.mail span{width:82px;color:#777}.mail b{font-weight:500}
.sheet .page{padding:0 0 20px;font-size:16.5px}.sheet .top{background:#1d6f42;color:#fff;padding:12px 20px;margin:0 0 14px;align-items:center}.sheet .top h1,.sheet .top h2{font-size:20px;font-weight:600}.sheet .top p{display:none}.sheet .page>:not(.top){margin-left:22px;margin-right:22px}.sheet table{width:956px}.sheet th{background:#eef2ee;border:1px solid #c5cec7}.sheet td{border:1px solid #d5dbd6;padding:6px 9px}
.cert .page{padding:62px 74px 30px;box-shadow:inset 0 0 0 14px #fff,inset 0 0 0 17px var(--c),inset 0 0 0 23px #fff,inset 0 0 0 24.5px var(--c)}.cert .top{flex-direction:column;align-items:center;text-align:center;gap:10px}.cert .top h2{text-align:center;color:var(--c)}
.ticket .root,.ticket .page{width:1000px}.ticket .page{padding:40px 190px 24px;font-size:20px}.ticket .top{flex-direction:column;align-items:center;text-align:center;border-bottom:2px dashed #555;padding-bottom:14px;gap:8px}.ticket .top h2{font-size:27px;font-weight:700;text-align:center}.ticket .meta{grid-template-columns:1fr}.ticket .totals{width:100%}
.label .page{border:12px solid var(--c);padding:32px 40px 18px;font-size:21px}.label .top h2{font-size:44px;font-weight:800}.label .top{border-bottom:5px solid #111;padding-bottom:12px}
.drawing .page{padding:24px 26px 18px;font-size:16px}.drawing .top{order:9;border:2px solid #222;border-top:0;margin:0;padding:10px 14px}.drawing .top h2{font-size:22px;font-weight:600}.drawing .top h1{font-size:19px}.drawing .meta{order:10;gap:0;border:2px solid #222;border-top:0;margin-bottom:14px}.drawing .meta>div{padding:6px 14px;border-right:1px solid #999}.drawing .text{order:11}.drawing .foot{order:12}
.typed .top h2{font-size:29px;font-weight:700}
.scan .page{background:linear-gradient(100deg,#f1f0ee,#fafaf8 12%,#f7f7f5 80%,#e9e8e5)}
.fax{filter:grayscale(1) contrast(1.35)}.fax .page{background:#fbfbfa}
.fax .page{padding-top:78px}.faxbar{position:absolute;left:0;right:0;top:0;background:#fbfbfa;line-height:26px!important;font:600 15px "IBM Plex Mono";padding:0 40px;display:flex;justify-content:space-between;z-index:3}
.over{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4}
.photo{padding:62px 70px 74px;width:1150px}
.photo .page{box-shadow:0 26px 50px #000b,0 3px 8px #0008}
`;

const surface = {
  wood: ["#6b4a2f", "0.004 0.13", "#2c1a0d"],
  steel: ["#8d949b", "0.6 0.012", "#4d555c"],
  concrete: ["#a39f98", "0.35", "#5f5b55"],
  cardboard: ["#b08a5e", "0.02 0.4", "#76552f"],
  desk: ["#38424f", "0.7", "#1c232c"],
};

export function paperHtml(doc, seedText = doc.title) {
  const rand = rng(seedOf(seedText + doc.from));
  const look = doc.look || "clean";
  const hand = ["Caveat", "Caveat", "Kalam", "Reenie Beanie"][Math.floor(rand() * 4)];
  const specks = look === "clean" ? "" : Array.from({ length: look === "fax" ? 90 : 34 }, () => `<circle cx="${(rand() * 1000).toFixed()}" cy="${(rand() * 1500).toFixed()}" r="${(rand() * 1.9 + 0.4).toFixed(1)}" fill="#222" opacity="${(rand() * 0.5 + 0.25).toFixed(2)}"/>`).join("");
  const streaks = look === "fax" ? Array.from({ length: 5 }, () => `<rect x="${(rand() * 1000).toFixed()}" y="0" width="${(rand() * 1.6 + 0.6).toFixed(1)}" height="1600" fill="#444" opacity=".28"/>`).join("") : "";
  const body = doc.body.map(block).join("");
  const page = `<div class="page" style="--st:${doc.stampTop || 236}px">${look === "fax" ? `<div class="faxbar"><span>${esc(doc.from).toUpperCase()}</span><span>FAX 555-0142</span><span>P. 01/01</span></div>` : ""}<div class="top"><div><h1 data-l="${esc(doc.from)}">${esc(doc.from)}</h1>${(doc.sub || []).map((s) => `<p>${esc(s)}</p>`).join("")}</div><h2 data-l="${esc(doc.title)}">${esc(doc.title)}</h2></div>${body}<div class="foot"><b>SAMPLE.</b> Made for a demonstration by Offhand. Not a real company, person or order.</div>`;
  const over = `<svg class="over" viewBox="0 0 1000 1500" preserveAspectRatio="xMidYMin slice">${streaks}${specks}</svg></div>`;
  const vars = `--c:${doc.color || "#1f4e79"};--hand:${hand.includes(" ") ? `'${hand}'` : hand};font-family:${FONT[doc.style] || FONT.plain},sans-serif`.replace(/"/g, "'");
  if (look === "photo") {
    const kind = doc.on || ["wood", "steel", "concrete", "cardboard", "desk"][Math.floor(rand() * 5)];
    const [c, f, d] = surface[kind];
    const rx = (rand() * 5 + 4).toFixed(1), ry = (rand() * 7 - 3.5).toFixed(1), rz = (rand() * 4 - 2).toFixed(1);
    const fold = `<div style="position:absolute;inset:0;z-index:3;pointer-events:none;mix-blend-mode:multiply;background:linear-gradient(90deg,#0000 ${(rand() * 12 + 40).toFixed()}%,#0002 calc(${(rand() * 4 + 52).toFixed()}% - 2px),#0000 58%),linear-gradient(180deg,#0000 45%,#0002 50.4%,#fff0 51%),linear-gradient(125deg,#0000 35%,#5a401855 118%),linear-gradient(#fbf4e6,#f3ead8)"></div>`;
    return { width: 1150, html: `<div class="${doc.style} root photo" style="${vars};background:${c}"><svg style="position:absolute;inset:0;width:100%;height:100%"><filter id="g"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="4" seed="${Math.floor(rand() * 99)}"/><feColorMatrix values="0 0 0 0 ${parseInt(d.slice(1, 3), 16) / 255} 0 0 0 0 ${parseInt(d.slice(3, 5), 16) / 255} 0 0 0 0 ${parseInt(d.slice(5, 7), 16) / 255} 1.6 0 0 0 -.35"/></filter><rect width="100%" height="100%" filter="url(#g)"/></svg><div style="perspective:1900px"><div style="transform:rotateX(${rx}deg) rotateY(${ry}deg) rotateZ(${rz}deg);position:relative">${page}${over}${fold}</div></div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at 30% 18%,#fff3 0,#0000 46%),radial-gradient(ellipse at 60% 55%,#0000 45%,#0007)"></div></div>` };
  }
  const tilt = look === "clean" ? 0 : (rand() * 1.1 - 0.55).toFixed(2);
  return { width: 1000, html: `<div class="${doc.style} root ${look}" style="${vars}"><div style="transform:rotate(${tilt}deg) scale(${look === "clean" ? 1 : 1.006});position:relative">${page}${over}</div></div>` };
}

const FACES = [
  ["Fira Sans", "fira-sans", [400, 500, 600, 700]], ["Lato", "lato", [400, 700]], ["Gelasio", "gelasio", [400, 600, 700]], ["Inter", "inter", [400, 500, 600, 700]],
  ["IBM Plex Mono", "ibm-plex-mono", [400, 600, 700]], ["Courier Prime", "courier-prime", [400, 700]], ["Caveat", "caveat", [600, 700]], ["Kalam", "kalam", [400]], ["Reenie Beanie", "reenie-beanie", [400]],
  ["Libre Barcode 39", "libre-barcode-39", [400]], ["Roboto Condensed", "roboto-condensed", [400, 700, 800]], ["Merriweather", "merriweather", [400, 700]], ["DejaVu Mono", "dejavu-mono", [400, 700]],
];
export const shell = (root) =>
  `<!DOCTYPE html><meta charset="utf-8"><style>${FACES.flatMap(([n, p, ws]) => ws.map((w) => `@font-face{font-family:"${n}";font-weight:${w};src:url(file://${root}/node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2)}`)).join("")}${CSS}</style><body></body>`;
