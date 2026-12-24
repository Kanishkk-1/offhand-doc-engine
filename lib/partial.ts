/** Reads the finished objects out of a JSON array that is still arriving, so the page can show each one as it lands. */
export function itemsSoFar<T>(json: string, key: string): T[] {
  const start = json.search(new RegExp(`"${key}"\\s*:\\s*\\[`));
  if (start < 0) return [];
  const out: T[] = [];
  let i = json.indexOf("[", start) + 1, depth = 0, from = -1, quoted = false;
  for (; i < json.length; i++) {
    const c = json[i];
    if (quoted) { if (c === "\\") i++; else if (c === '"') quoted = false; continue; }
    if (c === '"') quoted = true;
    else if (c === "{") { if (depth++ === 0) from = i; }
    else if (c === "}") { if (--depth === 0) { try { out.push(JSON.parse(json.slice(from, i + 1)) as T); } catch { return out; } } }
    else if (c === "]" && depth === 0) break;
  }
  return out;
}
