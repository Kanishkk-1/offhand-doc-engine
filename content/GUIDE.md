# Writing an industry

One file per industry: `content/<id>.mjs`, exporting one object. **`content/machine-shops.mjs` is the finished example. Read all of it first and match its depth, tone and shape.** Each industry has exactly 8 processes.

## A process
| Field | What it is |
| --- | --- |
| `id`, `level` (1 simple, 2 medium, 3 complex), `name` | |
| `in`, `against`, `get` | The three table columns: what comes in, what it's checked against, what the client gets. Two to six words each |
| `question` | The page heading, a question the client would ask. Under 50 characters |
| `intro` | One or two short sentences setting the scene |
| `promise` | The outcome we sell, one sentence |
| `hurts` (3), `helps` (3) | What goes wrong when nobody has time to check. What gets better in the long run. **No statistics, no percentages, no invented figures** |
| `by` | `{minutes, week, check}`: sensible starting guesses for minutes by hand, papers a week, minutes to look over our result. The client changes them |
| `verbs` | Two button labels: `["Hold it","Let it through"]`, `["Send it back","Accept it"]`, `["Ask them","Accept it"]` ... |
| `money` | Only if problems carry dollar amounts: words that follow the total, such as `"in question"`, `"owed to you"`, `"you can bill"` |
| `pay` | Only for bills you pay: the line holding the total, such as `"a|Total due"` |
| `regulated: true` | Medical, pharma, food safety, chemical safety, lending or hiring decisions |
| `rules` (4 to 7) | Instructions for the live AI: precisely what to compare and what counts as a problem. Write them for any client's papers, not only this sample |
| `docs` | 2 to 4 papers. The key is a letter. `a` is always the paper being checked |
| `agrees` (5 to 8) | `[title, value, [refs]]`: things that agree when nothing is wrong |
| `problems` (4 to 6) | Planted mistakes, see below |
| `note` | `{to, subject, open, close}`: the message sent when something is held. The `ask` lines are listed between `open` and `close` |
| `entry` | A few `[label, value]` pairs for the client's file or accounting software |
| `notes` | Optional list of handwritten remarks that appear on the papers |
| `sets` | `clean`, `typical`, `messy`, see below |

## A paper
`{ as, role, style, look, color, from, sub, title, body }`
- `as`: what we call it on screen. `role`: `check`, `agreed`, `received`, `rules` or `proof`
- `style`: `band` (colored header), `classic` (centered serif), `mono` (computer printout), `plain`, `form` (boxed form, good for handwriting), `letter`, `email`, `sheet` (spreadsheet), `cert` (certificate border), `ticket` (narrow receipt), `label` (drum or product label), `drawing`, `typed` (typewriter). Use a mix, so every paper in a process looks like it came from a different company
- `look`: `clean`, `scan`, `fax`, or `photo`
- `body`: a list of blocks

| Block | Shape |
| --- | --- |
| Two-column details | `{ meta: [["PO number","3318"], ...] }` |
| Addresses | `{ sides: [["Bill to","line","line"], ["Ship to","line"]] }` |
| Table | `{ cols: ["Item","Qty>","Amount>"], rows: [[...]] }` (`>` aligns right) |
| Totals | `{ totals: [["Freight","38.50"],["Total due","$1,105.90",1]] }` (third value makes it bold) |
| Paragraphs | `{ text: ["One sentence.", ...] }` |
| Heading | `{ head: "Chemistry" }` |
| Boxed form fields | `{ fields: [["Additional insured",""], ...] }` (empty stays blank) |
| Tick boxes | `{ checks: [["x","Ticked"],["","Not ticked"]] }` |
| Signatures | `{ sign: [["R. Tarn","Approved by"],["","Checked by"]] }` (empty is unsigned) |
| Stamp | `{ stamp: ["RECEIVED","DEC 8 2026","red"] }` plus `stampTop: 250` on the paper to move it down. It sits at the right, so keep it off text |
| Handwritten note | `{ hand: "2 boxes wet, sent back. JM" }` |
| Email header | `{ mail: [["From",".."],["To",".."],["Date",".."]] }` |
| Hazard diamonds | `{ hazards: ["flame","corrosive","exclamation","health","environment","oxidizer","skull","gas"], word: "DANGER" }` |
| Drawing | `{ draw: { shape: "bracket|plate|shaft|flange|housing", w, h, calls: [] } }` |
| Barcode, line | `{ barcode: "PS5518" }`, `{ rule: 1 }` |

A cell starting with `~` is handwriting. `"30=>28"` is a printed 30 struck out by pen with 28 beside it.
Papers should fill at least two thirds of a page: 6 to 16 rows of real detail. Complex processes need denser papers.

## Problems
```js
short: {
  set: [["a","CE-22","120","96"]],            // changes to the papers
  title: "CE-22 copper elbow",
  say: "96 arrived, and they billed 120. ...", // plain, under 200 characters
  sum: "(120*1.92)-(96*1.84)",                 // only for money. Code works it out, and `say` must contain the result
  at: [["a|CE-22","120 at $1.92"],["c|CE-22","96 arrived"]], // proof: line, and what it says there
  ask: "CE-22: you billed 120, and 96 arrived.",   // one line for the note
}
```
- An edit is `["paper","text in the row","old cell","new cell"]`. `null` as the third value removes the row. `"+"` adds a row after it, with the fourth value as the new row (an array for tables, a string for paragraphs).
- A ref such as `"a|CE-22"` means the first line in paper `a` that contains that text. Table rows read as their cells joined by spaces, details and form fields as `Label: value`, signatures as `Label: signed Name` or `Label: (not signed)`, and blank cells as `Column (blank)`.
- Every number in a proof must be on the line it points to. Every number in `sum` must be on a cited line.
- If you change a quantity or price, change the row amount and the totals too. If the arithmetic mistake *is* the problem, put `free: true` on that table or totals block.
- Titles name the thing, not the verdict ("Freight", "Second signature on step 4").

## Sets
- `clean`: no problems. `{}` or a `swap` to vary numbers
- `typical`: a list of 2 to 6 problem ids
- `messy`: `{ problems: [...], looks: { a: "photo:wood" }, swap: { "Old Name": "New Name" } }`. Use different problems from `typical` where you can. At least one paper is `photo:wood|steel|concrete|cardboard|desk`, `fax` or `scan`. `swap` replaces text everywhere, so the messy set looks like another supplier or job
- Every problem is used in at least one set

## Rules that matter
- Everything is invented: companies, people, numbers. Emails end in `.example`, phone numbers use 555. No real company, insurer, retailer, drug brand or person.
- United States, dollars, dates in November 2026 to January 2027. Check weekdays and day counts.
- An expert in the trade should nod. Use the real document names, codes and limits, and get the arithmetic right.
- A failed test can't be "corrected". In regulated work the note asks for an investigation, a replacement lot or a review, and never tells anyone to change a record. Late entries are dated and signed as late.
- Never decide who gets care, a loan, a job or cover. Say what the papers show, and who has to decide.
- Plain words, short sentences, no jargon a new hire wouldn't know, no em dashes, no hype.

## Check your work
```bash
node tools/check.mjs <id>          # must end with 0 errors
node tools/make-papers.mjs <id>    # photographs the papers
```

To look at the papers, lay a few processes out in one picture and open it:
```bash
node tools/contact-sheet.mjs <id> <process>,<process>,<process> <output>.jpg 420
```
Each process shows two rows: the typical set, then the messy set. Don't edit anything in `tools/`, `lib/`, or another industry's file.
