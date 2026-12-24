/** Sums are done here, in ordinary code, never by the AI. Only numbers, percentages and + - * / ( ) are understood. */
export function evalSum(text) {
  const plain = String(text).replace(/[$,\s]/g, "").replace(/[×x]/g, "*").replace(/[−–]/g, "-");
  const t = plain.match(/(?:\d+\.?\d*|\.\d+)%?|[()+\-*/]/g);
  if (!t || t.join("") !== plain) return null;
  let i = 0;
  const factor = () => {
    if (t[i] === "-") return i++, -factor();
    if (t[i] === "(") { i++; const v = add(); if (t[i++] !== ")") throw 0; return v; }
    const s = t[i++], v = s.endsWith("%") ? Number(s.slice(0, -1)) / 100 : Number(s);
    if (Number.isNaN(v)) throw 0;
    return v;
  };
  const mul = () => { let v = factor(); while (t[i] === "*" || t[i] === "/") v = t[i++] === "*" ? v * factor() : v / factor(); return v; };
  const add = () => { let v = mul(); while (t[i] === "+" || t[i] === "-") v = t[i++] === "+" ? v + mul() : v - mul(); return v; };
  try {
    const v = add();
    return i === t.length && Number.isFinite(v) ? Math.round((v + Number.EPSILON) * 100) / 100 : null;
  } catch { return null; }
}

/** Every number written in a piece of text, as plain values. "1,648.00" and "1648" are the same number. */
export const numbersIn = (text) => (String(text).match(/\d[\d,]*(?:\.\d+)?|\.\d+/g) || []).map((n) => Number(n.replace(/,/g, ""))).filter((n) => !Number.isNaN(n));

export const dollars = (n) => (n < 0 ? "-" : "") + "$" + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
