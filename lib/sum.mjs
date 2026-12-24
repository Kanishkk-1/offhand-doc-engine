/** Sums are done here, in ordinary code, never by the AI. Only numbers and + - * / ( ) are understood. */
export function evalSum(text) {
  const t = String(text).replace(/[$,\s]/g, "").replace(/×/g, "*").replace(/[−–]/g, "-").match(/\d+\.?\d*|\.\d+|[()+\-*/]/g);
  if (!t || t.join("") !== String(text).replace(/[$,\s]/g, "").replace(/×/g, "*").replace(/[−–]/g, "-")) return null;
  let i = 0;
  const factor = () => {
    if (t[i] === "-") return i++, -factor();
    if (t[i] === "(") { i++; const v = add(); if (t[i++] !== ")") throw 0; return v; }
    const v = Number(t[i++]);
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
