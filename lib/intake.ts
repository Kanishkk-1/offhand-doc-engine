import type { Page, Role, SampleData, SampleDoc, SampleSet, SetName, Result, Check } from "./types";

/** A paper ready to be checked: a picture of the page, or its words when the file already holds them. */
export type Input = { key: string; name: string; role: Role | null; src: string | null; w: number; h: number; type: string; file?: string; rows?: string[]; blob?: Blob };

export const LIMITS = { pages: 40, files: 10, bytes: 25 * 1024 * 1024 };
export const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.heic,.xlsx,.docx,.csv,.txt,.eml";

/** The largest size the AI looks at without shrinking the picture, so positions on the page stay true. */
function fit(w: number, h: number) {
  let k = Math.min(1, 2300 / Math.max(w, h));
  while (Math.ceil((w * k) / 28) * Math.ceil((h * k) / 28) > 4500) k *= 0.97;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/jpeg", 0.88));

let n = 0;
async function fromCanvas(c: HTMLCanvasElement, name: string): Promise<Input> {
  const blob = await toBlob(c);
  return { key: `own${++n}`, name, role: null, src: URL.createObjectURL(blob), w: c.width, h: c.height, type: "image/jpeg", blob };
}
const words = (name: string, rows: string[]): Input => ({ key: `own${++n}`, name, role: null, src: null, w: 0, h: 0, type: "text", rows: rows.map((r) => r.trim()).filter(Boolean).slice(0, 400) });

/** Opens one of the client's files, in their browser. Nothing is uploaded here. */
export async function openFile(f: File): Promise<Input[]> {
  const ext = f.name.toLowerCase().split(".").pop() || "";
  if (ext === "pdf" || f.type === "application/pdf") {
    const pdf = await import("pdfjs-dist");
    pdf.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    let doc;
    try { doc = await pdf.getDocument({ data: await f.arrayBuffer() }).promise; }
    catch (e) { throw new Error((e as Error)?.name === "PasswordException" ? `${f.name} has a password. Save a copy without one and try again.` : `${f.name} couldn't be opened. It may be damaged.`); }
    const out: Input[] = [];
    for (let i = 1; i <= Math.min(doc.numPages, LIMITS.pages); i++) {
      const page = await doc.getPage(i), one = page.getViewport({ scale: 1 }), size = fit(one.width * 2.2, one.height * 2.2);
      const c = document.createElement("canvas");
      c.width = size.w; c.height = size.h;
      await page.render({ canvas: c, viewport: page.getViewport({ scale: size.w / one.width }) }).promise;
      out.push(await fromCanvas(c, doc.numPages > 1 ? `${f.name}, page ${i}` : f.name));
    }
    return out;
  }
  if (["jpg", "jpeg", "png", "webp", "heic", "heif"].includes(ext) || f.type.startsWith("image/")) {
    let img: ImageBitmap;
    try { img = await createImageBitmap(f, { imageOrientation: "from-image" }); }
    catch { throw new Error(ext.startsWith("hei") ? `This browser can't open ${f.name}. Save the photo as a JPG and try again.` : `${f.name} couldn't be opened. It may be damaged.`); }
    const size = fit(img.width, img.height), c = document.createElement("canvas");
    c.width = size.w; c.height = size.h;
    const x = c.getContext("2d")!;
    x.fillStyle = "#fff"; x.fillRect(0, 0, size.w, size.h); x.drawImage(img, 0, 0, size.w, size.h);
    img.close();
    return [await fromCanvas(c, f.name)];
  }
  if (ext === "xlsx") {
    const { default: read } = await import("read-excel-file/browser");
    const sheets = (await read(f)) as unknown as { sheet: string; data: unknown[][] }[];
    const show = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : v === null || v === undefined ? "" : String(v));
    return sheets.filter((s) => s.data.length).map((s) => words(sheets.length > 1 ? `${f.name}, ${s.sheet}` : f.name, s.data.map((r) => r.map(show).join(" | ").replace(/( \| )+$/, ""))));
  }
  if (ext === "docx") {
    const { default: mammoth } = await import("mammoth");
    const html = (await mammoth.convertToHtml({ arrayBuffer: await f.arrayBuffer() })).value;
    const dom = new DOMParser().parseFromString(html, "text/html");
    return [words(f.name, [...dom.querySelectorAll("p,h1,h2,h3,h4,li,tr")].filter((e) => e.tagName === "TR" || !e.closest("tr")).map((e) => (e.tagName === "TR" ? [...e.children].map((c) => c.textContent?.trim()).join(" | ") : e.textContent || "")))];
  }
  if (["csv", "txt", "eml"].includes(ext) || f.type.startsWith("text/")) return [words(f.name, (await f.text()).split(/\r?\n/))];
  throw new Error(`We can't open ${f.name}. Use PDF, JPG, PNG, Word, Excel, CSV or text.`);
}

export const paperSrc = (file: string) => `/papers/${file}.webp`;

/** "The whole pile" mixes the two sets that are clearly different jobs. */
const PILE = ["typical", "messy"] as const;
/** The papers in a set. */
export function docsOf(data: SampleData, set: SetName): { doc: SampleDoc; from: SampleSet }[] {
  if (set !== "pile") return data.sets[set].docs.map((doc) => ({ doc, from: data.sets[set] }));
  const seen = new Set<string>(), all: { doc: SampleDoc; from: SampleSet }[] = PILE.flatMap((s) => data.sets[s].docs.map((doc) => ({ doc, from: data.sets[s] }))).filter((d) => !seen.has(d.doc.file) && seen.add(d.doc.file));
  // Papers of the same kind get a number, so their tabs can be told apart.
  const count: Record<string, number> = {};
  return all.map((d, i) => ({ d, k: (i * 7 + 3) % all.length })).sort((a, b) => a.k - b.k).map(({ d }) => {
    const n = (count[d.doc.as] = (count[d.doc.as] || 0) + 1);
    return all.filter((x) => x.doc.as === d.doc.as).length > 1 ? { ...d, doc: { ...d.doc, as: `${d.doc.as} ${n}` } } : d;
  });
}

export const inputsOf = (data: SampleData, set: SetName): Input[] =>
  docsOf(data, set).map(({ doc }) => ({ key: doc.file, name: doc.as, role: doc.role, src: paperSrc(doc.file), file: doc.file, w: data.papers[doc.file].w, h: data.papers[doc.file].h, type: "image/webp" }));

export const pageId = (i: number): string => (i < 26 ? "" : String.fromCharCode(64 + Math.floor(i / 26))) + String.fromCharCode(65 + (i % 26));

/** The answer key for a sample, in the same shape as a live result. It's always labelled as a saved answer. */
export function savedResult(data: SampleData, set: SetName): Result {
  const docs = docsOf(data, set);
  const pages: Page[] = docs.map(({ doc }, i) => ({ id: pageId(i), name: doc.as, src: paperSrc(doc.file), w: data.papers[doc.file].w, h: data.papers[doc.file].h, kind: doc.title, from: doc.who, number: "", date: "", lines: data.papers[doc.file].lines.map(([text, x, y, w, h]) => ({ text, box: [x, y, w, h] })) }));
  const from = set === "pile" ? PILE.map((s) => data.sets[s]) : [data.sets[set]];
  const spot = (s: SampleSet, [key, line]: [string, number]) => ({ page: docs.findIndex((d) => d.doc.file === s.docs.find((x) => x.key === key)!.file), line });
  const label = (s: SampleSet) => (set === "pile" ? s.entry.slice(0, 2).map((e) => e[1]).join(", ") : "");
  const checks: Check[] = from.flatMap((s, k) => {
    const about = label(s);
    return [
      ...s.problems.map((q): Check => ({ id: `${k}${q.id}`, title: q.title, status: q.look ? "ask" : "problem", say: q.say, value: "", amount: q.amount, sum: q.sum, ask: q.ask, about, at: q.at.map((a) => ({ ...spot(s, a.at), says: a.says })) })),
      ...s.agrees.map((a, i): Check => ({ id: `${k}ok${i}`, title: a.title, status: "agree", say: "", value: a.value, amount: null, sum: null, ask: "", about, at: a.at.map((r) => ({ ...spot(s, r), says: "" })) })),
    ];
  });
  const order = { problem: 0, ask: 1, agree: 2 };
  return { pages, checks: checks.sort((a, b) => order[a.status] - order[b.status]), notes: from.map((s) => ({ ...s.note, about: label(s) })), entry: set === "pile" ? from.map((s) => [label(s), s.problems.length ? `${s.problems.length} to settle` : "All agrees"]) : from[0].entry, pay: from.flatMap((s) => (s.pay ? [spot(s, s.pay)] : [])), missing: [], hand: from.flatMap((s) => s.notes), live: false, ms: 0, doubled: 0 };
}
