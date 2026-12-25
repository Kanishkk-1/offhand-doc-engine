const us = { from: "Vennard Precision", sub: ["18 Sample Works, Kettering, OH", "quotes@vennard.example"] };

export default {
  id: "machine-shops", name: "Machine shops", tint: "#BBD3FF", shade: "#2A4F9E",
  headline: "Quote it today, not Thursday.", mark: "today,",
  for: "For CNC, turning, sheet metal, fab and weld shops.",
  processes: [
    {
      id: "mill-cert", level: 1, name: "Mill certificate check", in: "Mill cert", against: "The spec on your PO", get: "Accept or hold",
      question: "Can you cut this bar?", intro: "Steel came in with its mill certificate. Your purchase order says what it had to be.",
      promise: "Every bar checked against your order before it reaches a saw.",
      hurts: ["Wrong material gets found after hours of machining, not at the dock.", "A missing test comes to light when your customer's inspector asks for it.", "The person who can read a mill cert is also the person running the shop."],
      helps: ["Every heat number is on file and easy to find for the next audit.", "Suppliers learn that short certs come straight back.", "Receiving stops waiting for the one person who knows."],
      by: { minutes: 10, week: 15, check: 2 }, verbs: ["Hold the bar", "Accept it"],
      rules: ["The grade, condition and size on the certificate must match the purchase order.", "Every chemistry result must sit inside its limits.", "Every mechanical result must meet the minimum on the purchase order.", "Every test the purchase order asks for must have a result. 'Not tested' or blank is a problem.", "The certificate must quote our purchase order number and be signed.", "The country of melt must meet the purchase order."],
      docs: {
        a: { as: "Mill certificate", role: "check", style: "cert", look: "scan", color: "#334155", from: "Harlan Steel Service", sub: ["Certification office, Gary, IN"], title: "Material test report", body: [
          { meta: [["Certificate", "MTR-66204"], ["Date", "December 7, 2026"], ["Your order", "PO 3318"], ["Heat number", "7K4419"], ["Grade", "4140, quenched and tempered"], ["Size", "2.500 in round bar"], ["Melted in", "United States"], ["Quantity", "6 bars, 12 ft"]] },
          { head: "Chemistry, percent" },
          { cols: ["Element", "Minimum>", "Maximum>", "Result>"], rows: [["Carbon", "0.38", "0.43", "0.41"], ["Manganese", "0.75", "1.00", "0.88"], ["Phosphorus", "", "0.035", "0.011"], ["Sulfur", "", "0.040", "0.022"], ["Silicon", "0.15", "0.35", "0.24"], ["Chromium", "0.80", "1.10", "0.97"], ["Molybdenum", "0.15", "0.25", "0.19"]] },
          { head: "Mechanical" },
          { cols: ["Test", "Result>"], rows: [["Tensile strength", "142 ksi"], ["Yield strength", "121 ksi"], ["Elongation", "18 %"], ["Hardness", "30 HRC"]] },
          { sign: [["B. Okafor", "Certification manager"]] }] },
        b: { as: "Your order", role: "agreed", style: "mono", ...us, title: "Purchase order", body: [
          { meta: [["PO number", "3318"], ["Date", "December 1, 2026"], ["Vendor", "Harlan Steel Service"], ["Needed by", "December 9, 2026"]] },
          { cols: ["Item", "Description", "Qty>", "Unit price>", "Amount>"], rows: [["1", "4140 Q&T round bar, 2.500 in x 12 ft", "6", "318.00", "1,908.00"]] },
          { totals: [["Order total", "$1,908.00", 1]] },
          { head: "The certificate must show" },
          { text: ["Chemistry inside the limits for 4140.", "Tensile strength 130 ksi or more. Yield strength 110 ksi or more.", "Elongation 16 % or more.", "Hardness between 28 and 32 HRC.", "Material melted in the United States.", "Our PO number and a signature."] }] },
      },
      agrees: [["Grade and condition", "4140, quenched and tempered", ["a|Grade", "b|4140 Q&T"]], ["Size", "2.500 in round bar", ["a|Size", "b|4140 Q&T"]], ["Tensile strength", "142 ksi", ["a|Tensile", "b|Tensile"]], ["Yield strength", "121 ksi", ["a|Yield", "b|Yield strength"]], ["Carbon", "0.41", ["a|Carbon"]], ["Hardness", "30 HRC", ["a|Hardness", "b|Hardness"]], ["Melted in", "United States", ["a|Melted in", "b|melted in"]]],
      problems: {
        carbon: { set: [["a", "Carbon", "0.41", "0.46"]], title: "Carbon", say: "The bar has 0.46 % carbon and the limit is 0.43 %. It could crack in heat treat or welding.", at: [["a|Carbon", "0.46"], ["b|Chemistry", "Inside the limits for 4140"]], ask: "Carbon is 0.46 %. The limit for 4140 is 0.43 %." },
        hard: { set: [["a", "Hardness", "30 HRC", "not tested"]], title: "Hardness", say: "You asked for a hardness result, and they didn't run the test.", at: [["a|Hardness", "Not tested"], ["b|Hardness", "28 to 32 HRC"]], ask: "Hardness wasn't tested. Our order asks for a result between 28 and 32 HRC." },
        melt: { set: [["a", "Melted in", "United States", "India"]], title: "Where it was melted", say: "Your order says United States. This heat was melted in India, so it can't go into a job that needs domestic steel.", at: [["a|Melted in", "India"], ["b|melted in", "United States"]], ask: "This heat was melted in India. Our order asks for material melted in the United States." },
        yield: { set: [["a", "Yield strength", "121 ksi", "104 ksi"]], title: "Yield strength", say: "It tested at 104 ksi, and your order asks for at least 110 ksi.", at: [["a|Yield", "104 ksi"], ["b|Yield strength", "110 ksi or more"]], ask: "Yield strength is 104 ksi. Our order asks for 110 ksi or more." },
      },
      note: { to: "Harlan Steel Service", subject: "Certificate MTR-66204, PO 3318", open: "We've checked certificate MTR-66204 against our PO 3318. We're holding the bar for now, because of these:", close: "Please tell us if you can replace the bar or send the missing results. We'll keep it separate until we hear from you." },
      entry: [["Supplier", "Harlan Steel Service"], ["Certificate", "MTR-66204"], ["Heat number", "7K4419"], ["Purchase order", "3318"]],
      sets: {
        clean: { swap: { "MTR-66204": "MTR-65871", "7K4419": "7J2086" } }, typical: ["carbon", "hard", "melt"],
        messy: { problems: ["yield"], looks: { a: "photo:steel" }, swap: { "Harlan Steel Service": "Corvane Metals", "Gary, IN": "Toledo, OH", "MTR-66204": "C-20917", "7K4419": "E81-552", 3318: "3342", "B. Okafor": "L. Marsh" } },
      },
    },
    {
      id: "traveler", level: 1, name: "Shop traveler check", in: "Finished traveler", against: "The routing", get: "Ready to ship, or what's missing",
      question: "Is this job really finished?", intro: "The traveler came back with the parts. The routing says every step they had to go through.",
      promise: "No job ships with a skipped step or a missing sign-off.",
      hurts: ["A missed deburr or inspection shows up at the customer.", "Part counts drift, and nobody knows at which step.", "Someone walks the floor chasing initials after the fact."],
      helps: ["You can see which step loses parts, week after week.", "Paperwork is ready the day a customer audits you.", "Shipping never has to ask if it's done."],
      by: { minutes: 6, week: 40, check: 1 }, verbs: ["Send it back", "Accept it"],
      rules: ["Every operation on the routing must appear on the traveler, in the same order.", "Every operation needs initials, a date and a good count.", "Operations marked 'inspect' on the routing need a second person's initials.", "The good count can only go down by the scrap written down at that step.", "Dates can't run backwards.", "Part number and revision must match."],
      docs: {
        a: { as: "Finished traveler", role: "check", style: "form", look: "scan", ...us, sub: ["Shop floor"], title: "Shop traveler", body: [
          { meta: [["Job", "24-1187"], ["Part", "HB-204 pump housing"], ["Revision", "D"], ["Started with", "60 blanks"]] },
          { cols: ["Op", "Operation", "Done by", "Date", "Good>", "Scrap>", "Checked by"], rows: [["10", "Saw", "~RT", "~Dec 2", "~60", "~0", ""], ["20", "Mill, first side", "~KP", "~Dec 3", "~59", "~1", "~MS"], ["30", "Mill, second side", "~KP", "~Dec 4", "~58", "~1", "~MS"], ["40", "Deburr", "~JL", "~Dec 7", "~58", "~0", ""], ["50", "Final inspection", "~MS", "~Dec 8", "~58", "~0", "~DW"], ["60", "Pack", "~JL", "~Dec 9", "~58", "~0", ""]] },
          { fields: [["Parts packed", "~58"], ["Notes", ""]] }] },
        b: { as: "The routing", role: "rules", style: "plain", ...us, sub: ["Process planning"], title: "Routing", body: [
          { meta: [["Part", "HB-204 pump housing"], ["Revision", "D"], ["Routing", "R-204-6"], ["Approved", "D. Weiss"]] },
          { cols: ["Op", "Operation", "Work center", "Second check"], rows: [["10", "Saw", "SAW-1", "No"], ["20", "Mill, first side", "VMC-3", "Yes"], ["30", "Mill, second side", "VMC-3", "Yes"], ["40", "Deburr", "BENCH", "No"], ["50", "Final inspection", "QC", "Yes"], ["60", "Pack", "SHIP", "No"]] },
          { text: ["Every step needs initials, a date and a good count.", "Write down scrap at the step where it happened."] }] },
      },
      agrees: [["Part and revision", "HB-204", ["a|Part: HB-204", "b|Part: HB-204"]], ["First side checked", "59 good, 1 scrap", ["a|Mill, first side", "b|Mill, first side"]], ["Second side checked", "58 good, 1 scrap", ["a|Mill, second side", "b|Mill, second side"]], ["Final inspection", "58 good", ["a|Final inspection", "b|Final inspection"]], ["Deburr", "58 good", ["a|Deburr", "b|Deburr"]]],
      problems: {
        deburr: { set: [["a", "Deburr", "~JL", ""], ["a", "Deburr", "~Dec 7", ""], ["a", "Deburr", "~58", ""], ["a", "Deburr", "~0", ""]], title: "Deburr was never signed", say: "Step 40 has no initials, date or count. Either it was skipped or nobody wrote it down.", at: [["a|40 Deburr", "Blank"], ["b|initials, a date", "Every step needs them"]], ask: "Step 40, deburr: no initials, date or count. Was it done?" },
        lost: { set: [["a", "Final inspection", "~58", "~56"], ["a", "Pack", "~58", "~56"], ["a", "Parts packed", "~58", "~56"]], title: "Two parts are missing", say: "58 went into final inspection and 56 came out, with no scrap written down. Two housings aren't accounted for.", at: [["a|Mill, second side", "58 good"], ["a|Final inspection", "56 good, 0 scrap"]], ask: "Step 50: 58 parts went in and 56 came out, with 0 scrap. Where are the other two?" },
        second: { set: [["a", "Mill, second side", "~MS", ""]], title: "Second side wasn't checked", say: "The routing wants a second person to check step 30, and that box is empty.", at: [["a|Mill, second side", "Checked by is blank"], ["b|Mill, second side", "Second check: yes"]], ask: "Step 30: the second check isn't signed." },
        rev: { set: [["a", "Revision", "D", "C"]], title: "Revision", say: "The traveler says rev C and the routing is for rev D. The parts may be made to the old drawing.", at: [["a|Revision", "Rev C"], ["b|Revision", "Rev D"]], ask: "The traveler says rev C. The routing is rev D. Which drawing was on the machine?" },
      },
      note: { to: "the floor", subject: "Job 24-1187 isn't ready to ship", open: "I checked the traveler for job 24-1187 against the routing. Before it ships, we need to sort these out:", close: "Please fix the traveler with today's date and your initials. If a step was skipped, tell me before anything moves." },
      entry: [["Job", "24-1187"], ["Part", "HB-204 pump housing"], ["Routing", "R-204-6"]],
      sets: {
        clean: { swap: { "24-1187": "24-1163" } }, typical: ["deburr", "lost"],
        messy: { problems: ["second", "rev"], looks: { a: "photo:cardboard" }, swap: { "24-1187": "24-1202", "HB-204": "MT-88", "pump housing": "motor mount", "R-204-6": "R-088-2" } },
      },
    },
    {
      id: "customer-order", level: 2, name: "Customer order against your quote", in: "Customer PO", against: "The quote you sent", get: "Job ready to open",
      question: "Did they order what you quoted?", intro: "You quoted a pump housing. The customer's order came back twelve days later. Same part, or not quite?",
      promise: "Every order checked against its quote before you buy material.",
      hurts: ["A changed revision gets noticed when the parts are already cut.", "Small price changes slip through and eat the margin on the whole job.", "Terms you never agreed to become the terms you're held to."],
      helps: ["Customers learn that you read what they send.", "You keep the price you quoted, job after job.", "New jobs open the same day the order lands."],
      by: { minutes: 15, week: 12, check: 3 }, verbs: ["Ask them", "Accept it"], money: "less than you quoted",
      rules: ["Match every part number, revision, quantity and unit price on the order to the quote.", "A lower price than quoted is a problem. Work out the difference for the whole quantity.", "Anything quoted as a charge that the order shows as free is a problem.", "Payment terms, freight and due date must match the quote. Work out the quoted due date from the order date and lead time.", "The order must arrive while the quote is still good.", "Anything on the order that was never quoted is a problem."],
      docs: {
        a: { as: "Customer's order", role: "check", style: "classic", from: "Brightwell Pumps", sub: ["Purchasing, Dayton, OH", "buying@brightwellpumps.example"], title: "Purchase order", body: [
          { meta: [["PO number", "7714"], ["Date", "December 14, 2026"], ["Your quote", "Q-2217"], ["Terms", "Net 30"]] },
          { sides: [["To", "Vennard Precision", "Kettering, OH"], ["Ship to", "Brightwell Pumps", "Plant 1, Dayton, OH"]] },
          { cols: ["Part number", "Description", "Qty>", "Unit price>", "Amount>"], rows: [["HB-204 rev C", "Pump housing, 6061-T6, clear anodize", "40", "44.00", "1,760.00"], ["HB-210 rev A", "Cover plate, 6061-T6", "40", "12.50", "500.00"], ["Certs", "Material certs, per lot", "1", "35.00", "35.00"]] },
          { totals: [["Order total", "$2,295.00", 1]] },
          { text: ["Due at our dock: January 11, 2027.", "Freight: customer pays, FOB your dock."] },
          { sign: [["Dana Wells", "Buyer"]] }] },
        b: { as: "Your quote", role: "agreed", style: "band", color: "#33415c", ...us, title: "Quote", body: [
          { meta: [["Quote number", "Q-2217"], ["Date", "December 2, 2026"], ["Good until", "January 1, 2027"], ["Terms", "Net 30"]] },
          { sides: [["For", "Brightwell Pumps", "Dana Wells"]] },
          { cols: ["Part number", "Description", "Qty>", "Unit price>", "Amount>"], rows: [["HB-204 rev C", "Pump housing, 6061-T6, clear anodize", "40", "44.00", "1,760.00"], ["HB-210 rev A", "Cover plate, 6061-T6", "40", "12.50", "500.00"], ["Certs", "Material certs, per lot", "1", "35.00", "35.00"]] },
          { totals: [["Quote total", "$2,295.00", 1]] },
          { text: ["Lead time: 4 weeks from the date of your order.", "Freight: FOB our dock, customer pays.", "Prices are for the revisions listed. A new revision needs a new quote."] }] },
      },
      agrees: [["HB-204 pump housing", "40 at $44.00", ["a|HB-204", "b|HB-204"]], ["HB-210 cover plate", "40 at $12.50", ["a|HB-210", "b|HB-210"]], ["Payment terms", "Net 30", ["a|Terms", "b|Terms"]], ["Due date", "January 11, 2027", ["a|Due at our dock", "b|Lead time"]], ["Freight", "Customer pays", ["a|Freight", "b|Freight"]], ["Material certs", "$35.00", ["a|Certs", "b|Certs"]]],
      problems: {
        price: { set: [["a", "HB-204", "44.00", "41.20"], ["a", "HB-204", "1,760.00", "1,648.00"], ["a", "Order total", "$2,295.00", "$2,183.00"]], title: "HB-204 price", say: "You quoted $44.00. They wrote $41.20. That's $112.00 less for you.", sum: "40*(44.00-41.20)", at: [["a|HB-204", "40 at $41.20 = $1,648.00"], ["b|HB-204", "40 at $44.00"]], ask: "HB-204: we quoted $44.00 each, and the order says $41.20." },
        certs: { set: [["a", "Certs", null], ["a", "Order total", "$2,183.00", "$2,148.00"], ["a", "Freight", "+", "Send material certs with the parts, at no charge."]], title: "Material certs", say: "You charge $35.00 for certs, and they expect them free.", sum: "35.00", at: [["a|material certs", "At no charge"], ["b|Certs", "$35.00 per lot"]], ask: "Material certs: our quote charges $35.00 per lot, and the order says no charge." },
        rev: { set: [["a", "HB-204 rev C", "HB-204 rev C", "HB-204 rev D"]], title: "HB-204 revision", say: "You priced rev C, and they ordered rev D. It may not be the same part.", at: [["a|HB-204", "Rev D"], ["b|HB-204", "Rev C"]], ask: "HB-204: we quoted rev C, and the order says rev D. Please send the rev D drawing so we can check the price." },
        due: { set: [["a", "Due at our dock", "January 11, 2027", "January 4, 2027"]], title: "Due date", say: "They want it on January 4. Four weeks from their order is January 11, a week later.", at: [["a|Due at our dock", "January 4, 2027"], ["b|Lead time", "4 weeks from the order"]], ask: "Due date: the order says January 4. Our lead time is 4 weeks from the order, which is January 11." },
        terms: { set: [["a", "Terms", "Net 30", "Net 60"]], title: "Payment terms", say: "You'd wait 30 days longer for your money.", at: [["a|Terms", "Net 60"], ["b|Terms", "Net 30"]], ask: "Payment terms: the order says Net 60. We quoted Net 30." },
        freight: { set: [["a", "Freight", "customer pays, FOB your dock", "paid by supplier"]], title: "Freight", say: "Your quote says they pay it. Their order says you do.", at: [["a|Freight", "Paid by supplier"], ["b|Freight", "Customer pays"]], ask: "Freight: we quoted FOB our dock, customer pays. The order says paid by supplier." },
        qty: { set: [["a", "HB-210", "40", "60"], ["a", "HB-210", "500.00", "750.00"], ["a", "Order total", "$2,295.00", "$2,545.00"]], title: "HB-210 quantity", say: "You quoted 40 cover plates. They ordered 60 at the price for 40.", at: [["a|HB-210", "60 at $12.50"], ["b|HB-210", "40 at $12.50"]], ask: "HB-210: we quoted 40, and the order is for 60. Is that right?" },
      },
      note: { to: "Brightwell Pumps", subject: "Your order 7714", open: "Thank you for order 7714. Before we start on it, a few things differ from our quote Q-2217:", close: "Could you confirm these, or send a corrected order? We'll start as soon as we hear from you." },
      entry: [["Customer", "Brightwell Pumps"], ["Order", "7714"], ["Quote", "Q-2217"], ["Order date", "December 14, 2026"]],
      sets: {
        clean: { swap: { 7714: "7698", "Q-2217": "Q-2209" } }, typical: ["price", "certs", "rev", "due", "terms", "freight"],
        messy: { problems: ["qty", "terms"], looks: { a: "fax" }, swap: { "Brightwell Pumps": "Calloway Hydraulics", "brightwellpumps": "callowayhydraulics", "Plant 1, Dayton, OH": "Building 4, Lima, OH", "Purchasing, Dayton, OH": "Purchasing, Lima, OH", "Dana Wells": "Rob Ennis", 7714: "CH-4410", "Q-2217": "Q-2224" } },
      },
    },
    {
      id: "quote-request", level: 2, name: "Quote request intake", in: "RFQ with a print", against: "Your price list and past quotes", get: "Draft quote",
      question: "What are they really asking for?", intro: "A request came in by email with a drawing. Your shop rates and the last job like it are on file.",
      promise: "A draft quote on your desk within minutes of the request.",
      hurts: ["The shop that answers first often gets the job, and quotes sit for days.", "The email and the drawing disagree, and nobody notices until the part is made.", "A tight tolerance hides in the notes and the job loses money."],
      helps: ["You answer more requests with the same people.", "Every quote is priced the same way, whoever writes it.", "You build a searchable history of what you quoted and won."],
      by: { minutes: 45, week: 10, check: 10 }, verbs: ["Ask them", "Accept it"],
      rules: ["List every part, quantity, material, finish, tolerance and date they ask for.", "Where the email and the drawing disagree, say so and ask.", "Mark any tolerance tighter than plus or minus 0.001 in, because it needs grinding priced separately.", "Compare with the past quote and say what has changed.", "Anything we need to price the job that isn't given is a question for the customer.", "Draft the quote from the shop rates. Show each line's sum."],
      docs: {
        a: { as: "Request email", role: "check", style: "email", from: "Inbox, quotes@vennard.example", title: "RFQ: shaft, 100 and 250 pieces", body: [
          { mail: [["From", "Priya Nair, Osgood Conveyor <priya@osgood.example>"], ["To", "quotes@vennard.example"], ["Date", "December 16, 2026, 8:42 AM"]] },
          { text: ["Hi,", "Please quote drive shaft DS-118 rev B, drawing attached.", "Quantities: 100 and 250 pieces.", "Material: 4140 pre-hard.", "Finish: black oxide.", "We need parts by January 29, 2027.", "Please quote by Friday, December 18.", "Thanks, Priya"] }] },
        b: { as: "Drawing", role: "check", style: "drawing", from: "Osgood Conveyor", title: "DS-118 drive shaft", body: [
          { draw: { shape: "shaft", w: "11.250 ±.010", h: "Ø1.500", calls: ["Bearing fits, 2 places: Ø1.2500 ±.0010", "Keyway .250 wide", "Break all edges .015"] } },
          { meta: [["Part", "DS-118"], ["Revision", "B"], ["Material", "4140 pre-hard"], ["Finish", "Black oxide"]] },
          { text: ["Unless noted, tolerances are ±.005."] }] },
        c: { as: "Shop rates and last quote", role: "agreed", style: "sheet", from: "Vennard Precision", title: "Rates and history, turning", body: [
          { cols: ["Shop rate", "Price>"], rows: [["Turning, an hour", "$95.00"], ["Milling, an hour", "$105.00"], ["Grinding, an hour", "$120.00"], ["Setup, each", "$190.00"]] },
          { cols: ["Past quote", "Part", "Date", "Pieces>", "Each>"], rows: [["Q-1984", "DS-117 rev A, 4140 pre-hard, black oxide", "June 3, 2026", "100", "$61.40"], ["Q-1984", "DS-117 rev A, 4140 pre-hard, black oxide", "June 3, 2026", "250", "$54.10"]] },
          { text: ["DS-117 is the same shaft, 1.000 in shorter."] }] },
      },
      agrees: [["Part and revision", "DS-118 rev B", ["a|DS-118", "b|Revision"]], ["Material", "4140 pre-hard", ["a|Material", "b|Material"]], ["Finish", "Black oxide", ["a|Finish", "b|Finish"]], ["Bearing fits", "Ø1.2500 ±.0010", ["b|Bearing fits"]], ["Closest past job, 100 pieces", "$61.40 each", ["c|100 $61.40"]], ["Closest past job, 250 pieces", "$54.10 each", ["c|250 $54.10"]]],
      problems: {
        material: { set: [["b", "Material", "4140 pre-hard", "17-4 PH stainless"]], title: "Material", say: "The email says 4140 pre-hard. The drawing says 17-4 PH stainless, which costs more and cuts slower.", at: [["a|Material", "4140 pre-hard"], ["b|Material", "17-4 PH stainless"]], ask: "Material: your email says 4140 pre-hard, and the drawing says 17-4 PH stainless. Which one do you want?" },
        tight: { set: [["b", "Bearing fits", "±.0010", "±.0003"]], title: "Bearing fits need grinding", say: "Two diameters are held to ±.0003 in. That's grinding work, and your last quote for this family had none in it.", at: [["b|Bearing fits", "±.0003"], ["c|Grinding", "$120.00 an hour"]], ask: "The two bearing fits are ±.0003. We'd need to grind them. Is that tolerance needed on both?" },
        finish: { set: [["a", "Finish", "black oxide", "zinc plate"]], title: "Finish", say: "The email asks for zinc plate, and the drawing calls for black oxide. They're different outside processes, with different prices.", at: [["a|Finish", "Zinc plate"], ["b|Finish", "Black oxide"]], ask: "Finish: your email says zinc plate, and the drawing says black oxide. Which one do you want?" },
        rev: { set: [["b", "Revision", "B", "A"]], title: "Drawing revision", say: "They asked for rev B, and the drawing they attached is rev A.", at: [["a|DS-118", "Rev B"], ["b|Revision", "Rev A"]], ask: "You asked for rev B, and the drawing attached is rev A. Could you send rev B?" },
        qty: { set: [["a", "Quantities", "100 and 250 pieces", "about the same as last time"]], title: "Quantity", say: "They wrote \"about the same as last time\". Your last quote had two quantities, so this needs a number.", at: [["a|Quantities", "About the same as last time"], ["c|100 $61.40", "100 pieces"]], ask: "Quantity: last time we quoted 100 and 250 pieces. Would you like the same again?" },
      },
      note: { to: "Priya Nair", subject: "Re: RFQ, DS-118", open: "Thank you for the request for DS-118. We're working on your quote. Before we send it, could you help with these?", close: "As soon as we hear back, we'll send the finished quote the same day." },
      entry: [["Customer", "Osgood Conveyor"], ["Part", "DS-118 drive shaft"], ["Quote due", "December 18, 2026"], ["Parts due", "January 29, 2027"], ["Closest past job", "Q-1984, DS-117"]],
      sets: {
        clean: {}, typical: ["material", "tight", "finish"],
        messy: { problems: ["rev", "qty"], looks: { b: "photo:desk" }, swap: { "Osgood Conveyor": "Fenner Lift", osgood: "fennerlift", "Priya Nair": "Tom Hale", Priya: "Tom", priya: "tom", "DS-118": "LS-402", "DS-117": "LS-401", "drive shaft": "lift shaft", "Q-1984": "Q-2051" } },
      },
    },
    {
      id: "supplier-quotes", level: 2, name: "Supplier quote comparison", in: "Three supplier quotes", against: "Each other, and what you asked for", get: "The real lowest cost",
      question: "Which quote is really the cheapest?", intro: "You asked three shops to anodize 400 brackets. The prices look clear, until you add everything up.",
      promise: "Every bid laid side by side, with the extras counted in.",
      hurts: ["The lowest unit price wins, and the extras arrive on the bill.", "Lead times and minimums sit in small print nobody compares.", "Comparing by hand takes so long that people stop asking for three quotes."],
      helps: ["You pay the real lowest price, not the best-looking one.", "You can show why you chose a supplier.", "Asking for three quotes becomes easy enough to do every time."],
      by: { minutes: 35, week: 4, check: 5 }, verbs: ["Ask them", "Accept it"], money: "in extras outside the unit price",
      rules: ["Work out the full cost of each quote for the quantity we asked for: unit price, setup, minimums, freight and certs.", "Rank the quotes by full cost, not unit price.", "Mark anything a supplier left out, or quoted differently from the request.", "Lead time must meet the date on our request.", "Mark a quote that ends before we'd place the order.", "Mark extra charges that aren't in the unit price."],
      docs: {
        r: { as: "Your request", role: "agreed", style: "plain", ...us, title: "Request for quote", body: [
          { meta: [["Request", "RQ-508"], ["Date", "December 3, 2026"], ["Parts needed back", "10 working days"], ["Order date", "December 21, 2026"]] },
          { cols: ["Part", "Work wanted", "Qty>"], rows: [["BK-31 bracket, 6061", "Clear anodize, type II, with certs", "400"]] }] },
        a: { as: "Quote from Alder", role: "check", style: "band", color: "#7a3b1d", from: "Alder Finishing", sub: ["Dayton, OH"], title: "Quotation", body: [
          { meta: [["Quote", "AF-7730"], ["Date", "December 7, 2026"], ["Good until", "January 31, 2027"], ["Lead time", "8 working days"]] },
          { cols: ["Work", "Qty>", "Unit price>", "Amount>"], rows: [["Clear anodize, type II, BK-31", "400", "2.10", "840.00"], ["Certs", "1", "0.00", "0.00"]] },
          { totals: [["Total", "$840.00", 1]] }, { text: ["Pickup and delivery included."] }] },
        b: { as: "Quote from Brookline", role: "check", style: "classic", from: "Brookline Metal Finishing", sub: ["Springfield, OH"], title: "Quote", body: [
          { meta: [["Quote", "4471"], ["Date", "December 8, 2026"], ["Good until", "January 15, 2027"], ["Lead time", "10 working days"]] },
          { cols: ["Work", "Qty>", "Unit price>", "Amount>"], rows: [["Clear anodize, type II, BK-31", "400", "2.35", "940.00"]] },
          { totals: [["Total", "$940.00", 1]] }, { text: ["Certs and delivery included."] }] },
        c: { as: "Quote from Castell", role: "check", style: "mono", from: "Castell Plating", sub: ["Columbus, OH"], title: "Quotation", body: [
          { meta: [["Quote", "C-1190"], ["Date", "December 7, 2026"], ["Good until", "January 31, 2027"], ["Lead time", "7 working days"]] },
          { cols: ["Work", "Qty>", "Unit price>", "Amount>"], rows: [["Clear anodize, type II, BK-31", "400", "2.60", "1,040.00"]] },
          { totals: [["Total", "$1,040.00", 1]] }, { text: ["Certs and delivery included."] }] },
      },
      agrees: [["Alder, full cost", "$840.00", ["a|Total", "r|BK-31"]], ["Alder, lead time", "8 working days", ["a|Lead time", "r|Parts needed"]], ["Brookline, full cost", "$940.00", ["b|Total", "r|BK-31"]], ["Brookline, lead time", "10 working days", ["b|Lead time", "r|Parts needed"]], ["Castell, full cost", "$1,040.00", ["c|Total", "r|BK-31"]], ["Castell, lead time", "7 working days", ["c|Lead time", "r|Parts needed"]]],
      problems: {
        extras: { set: [["a", "Pickup and delivery", "Pickup and delivery included.", "Rack setup $145.00 and delivery $95.00 are extra."]], title: "Alder's extras", say: "Alder has the lowest unit price, but setup and delivery add $240.00. The full cost is $1,080.00, the highest of the three.", sum: "145.00+95.00", at: [["a|Rack setup", "Setup $145.00, delivery $95.00"], ["b|Total", "$940.00, all in"]], ask: "Your $840.00 leaves out rack setup and delivery. What's your best price with everything included?" },
        nocert: { set: [["c", "Certs and delivery", "Certs and delivery included.", "Delivery included. Certs $60.00 per lot."]], title: "Castell charges for certs", say: "You asked for certs. Castell adds $60.00 for them, outside its total.", sum: "60.00", at: [["c|Certs", "$60.00 per lot"], ["r|BK-31", "With certs"]], ask: "Our request included certs. Your quote adds $60.00 for them. Can you include them?" },
        late: { set: [["b", "Lead time", "10 working days", "15 working days"]], title: "Brookline is too slow", say: "You need parts back in 10 working days, and Brookline quotes 15.", at: [["b|Lead time", "15 working days"], ["r|Parts needed", "10 working days"]], ask: "We need the parts back in 10 working days, and you quoted 15. Can you do it faster?" },
        type3: { set: [["c", "Clear anodize", "type II", "type III"]], title: "Castell quoted a different finish", say: "You asked for type II anodize. Castell priced type III, a thicker hard coat that changes the part's size.", at: [["c|anodize", "Type III"], ["r|BK-31", "Type II"]], ask: "We asked for type II anodize, and you quoted type III. Please requote for type II." },
        expired: { set: [["b", "Good until", "January 15, 2027", "December 18, 2026"]], title: "Brookline's quote ends too soon", say: "It's good until December 18, and you plan to order on December 21.", at: [["b|Good until", "December 18, 2026"], ["r|Order date", "December 21, 2026"]], ask: "Your quote ends December 18, and we'd order on December 21. Can you hold the price?" },
      },
      note: { to: "the suppliers", subject: "Your quote for RQ-508", open: "Thank you for quoting RQ-508, 400 BK-31 brackets. Before we choose, could you clear these up?", close: "We'll place the order on December 21, so a reply before then would help." },
      entry: [["Request", "RQ-508"], ["Part", "BK-31 bracket"], ["Quantity", "400"], ["Quotes compared", "3"]],
      sets: {
        clean: {}, typical: ["extras", "late", "nocert"],
        messy: { problems: ["type3", "expired"], looks: { b: "scan", c: "photo:concrete" }, swap: { "RQ-508": "RQ-521", "BK-31": "GP-12", bracket: "guard plate", "AF-7730": "AF-7758", "C-1190": "C-1204", 4471: "4490" } },
      },
    },
    {
      id: "first-article", level: 3, name: "First article inspection", in: "Inspection report", against: "The drawing and the material cert", get: "Pass, or what to measure again",
      question: "Does the first part pass?", intro: "The first part off a new job was measured. The report has to cover every dimension on the drawing.",
      promise: "Every dimension on the drawing accounted for before you run the rest.",
      hurts: ["A dimension marked 'accept' is out of tolerance, and the whole lot follows it.", "Customers reject reports for gaps, and the job waits.", "It takes hours of a good inspector's day to cross-check by eye."],
      helps: ["First articles go out right the first time.", "Inspectors spend their time measuring, not proofreading.", "Every report is ready for a customer audit."],
      by: { minutes: 90, week: 2, check: 15 }, verbs: ["Measure again", "Accept it"],
      rules: ["Every numbered characteristic on the drawing must be on the report with a measured value.", "Work out the limits from the nominal and tolerance, and check each measured value yourself. Don't trust the 'accept' mark.", "The part number and revision must match on the report and drawing.", "The material on the report must match the drawing, with a certificate number.", "Each measurement needs a gauge number.", "The report must be signed and dated."],
      docs: {
        a: { as: "Inspection report", role: "check", style: "form", look: "scan", ...us, sub: ["Inspection"], title: "First article report", body: [
          { meta: [["Part", "GX-40 gearbox flange"], ["Revision", "C"], ["Serial", "FA-001"], ["Material", "6061-T6, cert 88217"]] },
          { cols: ["No.", "Requirement", "Measured>", "Gauge", "Result"], rows: [["1", "Outside diameter 6.000 ±.005", "~6.002", "~C-14", "~Accept"], ["2", "Bore 2.5000 +.0008 -.0000", "~2.5005", "~B-07", "~Accept"], ["3", "Thickness .750 ±.005", "~.748", "~M-22", "~Accept"], ["4", "Bolt circle 4.750 ±.005", "~4.751", "~CMM", "~Accept"], ["5", "Hole diameter .406 ±.003, 4 places", "~.407", "~P-11", "~Accept"], ["6", "Flatness .002", "~.0012", "~CMM", "~Accept"], ["7", "Surface finish 63 maximum", "~48", "~S-03", "~Accept"], ["8", "Clear anodize, type II", "~Cert 5120", "", "~Accept"], ["9", "Break sharp edges .010", "~.010", "~V-03", "~Accept"]] },
          { sign: [["M. Soto", "Inspector"], ["Dec 10, 2026", "Date"]] }] },
        b: { as: "Drawing", role: "rules", style: "drawing", from: "Aldine Motion", title: "GX-40 gearbox flange", body: [
          { draw: { shape: "flange", w: "Ø6.000 ±.005", h: ".750 ±.005", calls: ["Bore Ø2.5000 +.0008 -.0000", "4 holes Ø.406 ±.003", "Bolt circle Ø4.750 ±.005"] } },
          { meta: [["Part", "GX-40"], ["Revision", "C"], ["Material", "6061-T6"], ["Finish", "Clear anodize, type II"]] },
          { text: ["Notes: 1. Flatness of mounting face .002.  2. Surface finish 63 maximum.  3. Break sharp edges .010."] }] },
        c: { as: "Material cert", role: "proof", style: "cert", color: "#3d5a45", from: "Tessel Aluminum", title: "Certificate of conformance", body: [
          { meta: [["Certificate", "88217"], ["Date", "November 24, 2026"], ["Alloy", "6061-T6 plate"], ["Lot", "A-6620"]] },
          { text: ["We certify that this material meets the alloy and temper shown above."] }, { sign: [["J. Pruitt", "Quality"]] }] },
      },
      agrees: [["1. Outside diameter", "6.002", ["a|Outside diameter", "b|Overall length"]], ["2. Bore", "2.5005", ["a|Bore", "b|Bore"]], ["3. Thickness", ".748", ["a|Thickness", "b|Overall height"]], ["4. Bolt circle", "4.751", ["a|Bolt circle", "b|Bolt circle"]], ["5. Holes", ".407", ["a|Hole diameter", "b|4 holes"]], ["6. Flatness", ".0012", ["a|Flatness", "b|Flatness"]], ["7. Surface finish", "48", ["a|Surface finish", "b|Surface finish"]], ["Material", "6061-T6, cert 88217", ["a|Material", "c|Certificate: 88217"]]],
      problems: {
        bore: { set: [["a", "Bore", "~2.5005", "~2.5011"]], title: "2. Bore is too big", say: "It measured 2.5011 and the most allowed is 2.5008. The report still says \"Accept\".", at: [["a|Bore", "2.5011, marked accept"], ["b|Bore", "2.5000 +.0008 -.0000"]], ask: "Bore measured 2.5011. The limit is 2.5008. Please measure it again and stop the run if it's right." },
        flat: { set: [["a", "Flatness", "~.0012", ""], ["a", "Flatness", "~CMM", ""]], title: "6. Flatness was never measured", say: "The box is empty, but it's marked \"Accept\".", at: [["a|Flatness", "Measured is blank"], ["b|Flatness", "Flatness .002"]], ask: "Flatness has no measured value or gauge. Please measure it." },
        alloy: { set: [["c", "Alloy", "6061-T6 plate", "6061-T651 plate"], ["c", "Certificate", "88217", "88271"]], title: "Material certificate", say: "The report quotes cert 88217. The one in the file is 88271, and it shows 6061-T651, not T6.", at: [["a|Material", "Cert 88217"], ["c|Certificate: ", "88271"], ["c|Alloy", "6061-T651"]], ask: "The report quotes cert 88217, and the one on file is 88271 for 6061-T651. Which is right, and does the customer accept T651?" },
        rev: { set: [["a", "Revision", "C", "B"]], title: "Drawing revision", say: "The part was measured to rev B, and the drawing on file is rev C.", at: [["a|Revision", "Rev B"], ["b|Revision", "Rev C"]], ask: "The report says rev B, and the drawing is rev C. Please confirm which one was used." },
        thick: { set: [["a", "Thickness", "~.748", "~.743"]], title: "3. Thickness is too thin", say: "It measured .743 and the least allowed is .745.", at: [["a|Thickness", ".743"], ["b|Overall height", ".750 ±.005"]], ask: "Thickness measured .743. The lowest allowed is .745." },
      },
      note: { to: "inspection", subject: "First article FA-001, GX-40", open: "I checked the first article report for GX-40 against the drawing. Please look at these before we run the rest:", close: "Please hold the run until these are settled, and sign any change on the report." },
      entry: [["Part", "GX-40 gearbox flange"], ["Serial", "FA-001"], ["Drawing revision", "C"], ["Characteristics", "9"]],
      sets: {
        clean: { swap: { "FA-001": "FA-003" } }, typical: ["bore", "flat", "alloy"],
        messy: { problems: ["thick", "rev"], looks: { a: "photo:steel", c: "scan" }, swap: { "GX-40": "RB-15", "gearbox flange": "rotor flange", "Aldine Motion": "Kestrel Drives", "FA-001": "FA-011", 88217: "90455", "A-6620": "A-7104" } },
      },
    },
    {
      id: "engineering-change", level: 3, name: "Engineering change impact", in: "Change notice", against: "Parts lists, stock and open orders", get: "Everything the change touches",
      question: "What does this change really touch?", intro: "A customer changed one bushing. It goes into two assemblies, and you have stock and open orders.",
      promise: "Every order, part and drawing a change touches, on one page, the same day.",
      hurts: ["Old parts ship after the change date, and come back.", "Stock gets scrapped because nobody saw the change coming.", "One person holds it all in their head."],
      helps: ["Changes cost less, because you see them while there's time.", "You can bill customers for the stock their change scraps.", "Nothing depends on one person's memory."],
      by: { minutes: 120, week: 1, check: 15 }, verbs: ["Act on it", "Leave it"], money: "of stock the change makes obsolete",
      rules: ["Find every parts list that uses the changed part.", "Find every open order for the part or its assemblies that ships on or after the change date.", "Work out the value of stock on hand at the old revision.", "Mark supplier orders still open at the old revision.", "Mark any parts list that still shows the old revision after the change date.", "Say what can still ship as it is, and until when."],
      docs: {
        a: { as: "Change notice", role: "check", style: "letter", color: "#5b3a8c", from: "Aldine Motion", sub: ["Engineering"], title: "Change notice CN-330", body: [
          { meta: [["Part", "BU-12 bushing"], ["Old revision", "B"], ["New revision", "C"], ["Takes effect", "January 11, 2027"]] },
          { text: ["Bore opens from .5000 to .5015 to stop binding in the cold.", "Parts shipped on or after the effective date must be revision C.", "Revision B parts can't be reworked."] }, { sign: [["H. Lindqvist", "Engineering manager"]] }] },
        b: { as: "Where it's used", role: "agreed", style: "sheet", from: "Vennard Precision", title: "Parts lists, BU-12", body: [
          { cols: ["Assembly", "Name", "Uses", "Each>", "Shows revision"], rows: [["AS-700", "Pivot arm", "BU-12", "2", "C from January 11, 2027"], ["AS-715", "Idler arm", "BU-12", "1", "C from January 11, 2027"]] }] },
        c: { as: "Stock and open orders", role: "proof", style: "mono", from: "Vennard Precision", title: "Stock and open orders", body: [
          { meta: [["Printed", "December 17, 2026"], ["Part", "BU-12"]] },
          { cols: ["Stock", "Revision", "On hand>", "Cost each>", "Value>"], rows: [["BU-12", "B", "0", "7.25", "0.00"]] },
          { cols: ["Order", "Customer", "Item", "Pieces>", "Ships", "Revision"], rows: [["SO-5520", "Aldine Motion", "AS-700", "50", "January 6, 2027", "B"], ["SO-5533", "Aldine Motion", "AS-715", "120", "January 20, 2027", "C"]] },
          { cols: ["Buying", "Supplier", "Item", "Pieces>", "Arrives", "Revision"], rows: [["PO 3340", "Norcross Bronze", "BU-12", "300", "January 8, 2027", "C"]] }] },
      },
      agrees: [["SO-5520 can ship as it is", "50 on January 6", ["c|SO-5520", "a|Takes effect"]], ["SO-5533 is on the new revision", "120, rev C", ["c|SO-5533"]], ["PO 3340 is on the new revision", "300, rev C", ["c|PO 3340"]], ["AS-700 parts list", "2 each", ["b|AS-700"]], ["AS-715 parts list", "1 each", ["b|AS-715"]]],
      problems: {
        stock: { set: [["c", "7.25", "0", "184"], ["c", "7.25", "0.00", "1,334.00"]], title: "Old bushings in stock", say: "You have 184 rev B bushings that can't be reworked. That's $1,334.00, and SO-5520 will only use 100 of them.", sum: "184*7.25", at: [["c|BU-12 B 184", "184 at $7.25 = $1,334.00"], ["a|reworked", "Can't be reworked"]], ask: "We hold 184 rev B bushings worth $1,334.00 that your change makes unusable after January 11. Can we agree on a last order or a charge?" },
        late: { set: [["c", "SO-5533", "C", "B"]], title: "SO-5533 is on the old revision", say: "It ships on January 20, after the change takes effect, and it still calls for rev B.", at: [["c|SO-5533", "January 20, 2027, rev B"], ["a|Takes effect", "January 11, 2027"]], ask: "SO-5533 ships January 20 and must move to rev C." },
        buy: { set: [["c", "PO 3340", "C", "B"]], title: "PO 3340 will bring in old parts", say: "Norcross is making 300 at rev B. Stop them before they arrive on January 8.", at: [["c|PO 3340", "300, rev B"], ["a|New revision", "Rev C"]], ask: "PO 3340: please change the 300 BU-12 bushings to rev C before you ship." },
        list: { set: [["b", "AS-715", "C from January 11, 2027", "B"]], title: "AS-715 parts list is out of date", say: "The idler arm still calls for rev B, with no change date.", at: [["b|AS-715", "Rev B"], ["a|New revision", "Rev C"]], ask: "Update the AS-715 parts list to rev C from January 11." },
      },
      note: { to: "the team", subject: "CN-330: what changes on January 11", open: "BU-12 moves to rev C on January 11. I checked our parts lists, stock and open orders. These need action:", close: "Please reply with your part done, so we can close CN-330 before the date." },
      entry: [["Change notice", "CN-330"], ["Part", "BU-12 bushing"], ["Takes effect", "January 11, 2027"], ["Assemblies using it", "2"]],
      sets: {
        clean: {}, typical: ["stock", "late", "buy"],
        messy: { problems: ["list", "buy"], looks: { a: "photo:wood" }, swap: { "BU-12": "WP-06", bushing: "wear plate", "CN-330": "CN-341", "SO-5520": "SO-5561", "SO-5533": "SO-5570", "PO 3340": "PO 3352", "Norcross Bronze": "Hadley Castings", Norcross: "Hadley" } },
      },
    },
    {
      id: "ppap", level: 3, name: "Part approval packet (PPAP)", in: "The full packet", against: "The customer's checklist", get: "Ready to submit, or the gaps",
      question: "Would your customer approve this?", intro: "A new part needs approval before you can ship it. The packet has to satisfy the customer's own checklist.",
      promise: "Packets that get approved the first time you send them.",
      hurts: ["One missing form sends the whole packet back, and shipments wait.", "Old versions of plans get mixed in with new ones.", "Your best engineer spends days assembling paper."],
      helps: ["New parts start earning sooner.", "Your approval record gets better with every packet.", "The next packet starts from a clean one, not a blank page."],
      by: { minutes: 240, week: 1, check: 30 }, verbs: ["Fix it first", "Accept it"],
      rules: ["Every item on the customer's checklist must be in the packet.", "Every study must meet the number on the checklist.", "Every document must be for the same part number and revision.", "Plans must be newer than, or the same date as, the drawing.", "The warrant must be signed and dated.", "Mark anything the checklist asks for that's marked 'not applicable' without a reason."],
      docs: {
        a: { as: "Packet summary", role: "check", style: "form", ...us, sub: ["Quality"], title: "Approval packet", body: [
          { meta: [["Part", "TR-9 trunnion"], ["Revision", "B"], ["Customer", "Marlin Axle"], ["Level", "3"]] },
          { cols: ["No.", "Item", "Revision", "Date", "Result"], rows: [["1", "Drawing", "B", "October 20, 2026", "Included"], ["2", "Process flow", "B", "October 27, 2026", "Included"], ["3", "Failure analysis (PFMEA)", "B", "October 28, 2026", "Included"], ["4", "Control plan", "B", "October 30, 2026", "Included"], ["5", "Gauge study", "B", "November 18, 2026", "8.4 %"], ["6", "Dimension results", "B", "November 20, 2026", "All pass"], ["7", "Material results", "B", "November 12, 2026", "All pass"], ["8", "Capability study, Ø.8750 bore", "B", "November 23, 2026", "Cpk 1.82"], ["9", "Sample parts", "B", "November 24, 2026", "3 pieces"]] }] },
        b: { as: "Warrant", role: "check", style: "form", look: "scan", from: "Vennard Precision", title: "Part submission warrant", body: [
          { meta: [["Part", "TR-9 trunnion"], ["Revision", "B"], ["Weight", "1.284 kg"], ["Reason", "New part"]] },
          { checks: [["x", "Results meet all drawing and spec requirements"], ["x", "Samples were made with production tools and process"]] },
          { sign: [["D. Weiss", "Quality manager"], ["Nov 30, 2026", "Date"]] }] },
        c: { as: "Customer's checklist", role: "rules", style: "band", color: "#8a1538", from: "Marlin Axle", sub: ["Supplier quality"], title: "What we need", body: [
          { cols: ["Item", "What we accept"], rows: [["Drawing", "Current revision"], ["Process flow, PFMEA, control plan", "Dated on or after the drawing"], ["Gauge study", "10 % or less"], ["Dimension results", "Every dimension, all passing"], ["Material results", "All passing"], ["Capability", "Cpk 1.67 or more on marked features"], ["Sample parts", "3 pieces"], ["Warrant", "Signed and dated"]] }] },
      },
      agrees: [["Drawing", "Rev B", ["a|Drawing", "c|Drawing"]], ["Gauge study", "8.4 %", ["a|Gauge study", "c|Gauge study"]], ["Dimension results", "All pass", ["a|Dimension results", "c|Dimension results"]], ["Material results", "All pass", ["a|Material results", "c|Material results"]], ["Capability", "Cpk 1.82", ["a|Capability", "c|Capability"]], ["Control plan", "October 30, 2026", ["a|Control plan", "c|control plan"]], ["Sample parts", "3 pieces", ["a|Sample parts", "c|Sample parts"]], ["Warrant", "Signed", ["b|Quality manager", "c|Warrant"]]],
      problems: {
        cpk: { set: [["a", "Capability", "Cpk 1.82", "Cpk 1.41"]], title: "Capability is too low", say: "The bore scored 1.41, and the customer wants 1.67 or more.", at: [["a|Capability", "Cpk 1.41"], ["c|Capability", "Cpk 1.67 or more"]], ask: "Capability on the Ø.8750 bore is 1.41, and Marlin needs 1.67. We need to center the process or agree on extra checks with them." },
        gauge: { set: [["a", "Gauge study", null]], title: "Gauge study is missing", say: "It's on the customer's list, and it isn't in the packet.", at: [["c|Gauge study", "10 % or less"]], ask: "The gauge study is missing. Marlin needs 10 % or less." },
        plan: { set: [["a", "Control plan", "October 30, 2026", "September 14, 2026"], ["a", "Control plan", "B", "A"]], title: "Control plan is out of date", say: "It's rev A from September 14. The drawing moved to rev B on October 20.", at: [["a|Control plan", "Rev A, September 14, 2026"], ["a|Drawing", "Rev B, October 20, 2026"]], ask: "The control plan is still rev A, from before the drawing changed. Please update it to rev B." },
        sign: { set: [["b", "Quality manager", "D. Weiss", ""], ["b", "Date", "Nov 30, 2026", ""]], title: "Warrant isn't signed", say: "Both boxes on the warrant are empty: the signature and the date.", at: [["b|Quality manager", "Not signed"], ["c|Warrant", "Signed and dated"]], ask: "The warrant needs a signature and a date." },
        samples: { set: [["a", "Sample parts", "3 pieces", "2 pieces"]], title: "One sample short", say: "The packet has 2 pieces, and the customer asks for 3.", at: [["a|Sample parts", "2 pieces"], ["c|Sample parts", "3 pieces"]], ask: "We have 2 sample parts, and Marlin needs 3." },
      },
      note: { to: "quality", subject: "TR-9 packet isn't ready yet", open: "I checked the TR-9 approval packet against Marlin's list. They'd send it back as it is, because of these:", close: "Once these are fixed, the packet is ready to go." },
      entry: [["Part", "TR-9 trunnion"], ["Revision", "B"], ["Customer", "Marlin Axle"], ["Items on the checklist", "8"]],
      sets: {
        clean: {}, typical: ["cpk", "gauge", "plan"],
        messy: { problems: ["sign", "samples"], looks: { a: "scan", b: "photo:desk" }, swap: { "TR-9": "SH-27", trunnion: "shift fork", "Marlin Axle": "Ostrander Gear", Marlin: "Ostrander", "1.284 kg": "0.612 kg" } },
      },
    },
  ],
};
