// Straight Path Memory — the 77 verses.
// Only references live here. The ESV text is loaded from Crossway's ESV API
// (see netlify/functions/esv.mjs) and cached on the device.
export const LINES = [
  { id: "gospel", name: "The Good News", blurb: "What God has done for us in Christ.", refs: [
    ["prov3-5", "Proverbs 3:5–6"], ["jn3-16", "John 3:16"], ["rom3-23", "Romans 3:23"], ["rom6-23", "Romans 6:23"],
    ["rom5-8", "Romans 5:8"], ["eph2-8", "Ephesians 2:8–9"], ["rom10-9", "Romans 10:9"] ] },
  { id: "newlife", name: "New Life", blurb: "Who you are now that you belong to Him.", refs: [
    ["2cor5-17", "2 Corinthians 5:17"], ["gal2-20", "Galatians 2:20"], ["1jn1-9", "1 John 1:9"], ["jn1-12", "John 1:12"],
    ["jn10-10", "John 10:10"], ["rom8-1", "Romans 8:1"], ["jn11-25", "John 11:25"] ] },
  { id: "trust", name: "Trust", blurb: "Leaning on God when you can't see ahead.", refs: [
    ["jn14-6", "John 14:6"], ["jer29-11", "Jeremiah 29:11"], ["rom8-28", "Romans 8:28"], ["ps46-10", "Psalm 46:10"],
    ["isa26-3", "Isaiah 26:3"], ["ps37-4", "Psalm 37:4"], ["ps56-3", "Psalm 56:3"] ] },
  { id: "peace", name: "Peace", blurb: "For anxious days and restless nights.", refs: [
    ["phil4-6", "Philippians 4:6–7"], ["mt11-28", "Matthew 11:28"], ["1pet5-7", "1 Peter 5:7"], ["mt6-33", "Matthew 6:33"],
    ["mt6-34", "Matthew 6:34"], ["jn14-27", "John 14:27"], ["jn16-33", "John 16:33"] ] },
  { id: "courage", name: "Courage", blurb: "Strength to stand when you're afraid.", refs: [
    ["josh1-9", "Joshua 1:9"], ["isa41-10", "Isaiah 41:10"], ["deut31-6", "Deuteronomy 31:6"], ["ps27-1", "Psalm 27:1"],
    ["2tim1-7", "2 Timothy 1:7"], ["isa40-31", "Isaiah 40:31"], ["ps23-4", "Psalm 23:4"] ] },
  { id: "psalms", name: "Songs of the Shepherd", blurb: "Favorite lines from the Psalms.", refs: [
    ["ps23-1", "Psalm 23:1"], ["ps46-1", "Psalm 46:1"], ["ps119-105", "Psalm 119:105"], ["ps121-1", "Psalm 121:1–2"],
    ["ps34-8", "Psalm 34:8"], ["ps51-10", "Psalm 51:10"], ["ps139-14", "Psalm 139:14"] ] },
  { id: "word", name: "The Word", blurb: "In the beginning, and still living and active.", refs: [
    ["gen1-1", "Genesis 1:1"], ["jn1-1", "John 1:1"], ["2tim3-16", "2 Timothy 3:16–17"], ["heb4-12", "Hebrews 4:12"],
    ["josh1-8", "Joshua 1:8"], ["isa40-8", "Isaiah 40:8"], ["ps119-11", "Psalm 119:11"] ] },
  { id: "hope", name: "Strength & Hope", blurb: "Promises that hold when you are weak.", refs: [
    ["phil4-13", "Philippians 4:13"], ["rom8-38", "Romans 8:38–39"], ["2cor12-9", "2 Corinthians 12:9"], ["lam3-22", "Lamentations 3:22–23"],
    ["rom15-13", "Romans 15:13"], ["heb11-1", "Hebrews 11:1"], ["heb13-8", "Hebrews 13:8"] ] },
  { id: "love", name: "Love", blurb: "Loved by God, and learning to love.", refs: [
    ["mt22-37", "Matthew 22:37–39"], ["jn13-34", "John 13:34–35"], ["1cor13-4", "1 Corinthians 13:4–5"], ["1cor13-13", "1 Corinthians 13:13"],
    ["1jn4-19", "1 John 4:19"], ["jn15-13", "John 15:13"], ["eph4-32", "Ephesians 4:32"] ] },
  { id: "walk", name: "Walking the Path", blurb: "Living out what you believe.", refs: [
    ["rom12-1", "Romans 12:1"], ["rom12-2", "Romans 12:2"], ["mic6-8", "Micah 6:8"], ["gal5-22", "Galatians 5:22–23"],
    ["col3-23", "Colossians 3:23"], ["mt5-16", "Matthew 5:16"], ["eph2-10", "Ephesians 2:10"] ] },
  { id: "king", name: "The King & His Mission", blurb: "Who Jesus is, and where He sends us.", refs: [
    ["isa9-6", "Isaiah 9:6"], ["isa53-5", "Isaiah 53:5"], ["mt28-19", "Matthew 28:19–20"], ["acts1-8", "Acts 1:8"],
    ["rom1-16", "Romans 1:16"], ["1pet3-15", "1 Peter 3:15"], ["rev21-4", "Revelation 21:4"] ] },
];

export const STATIONS = LINES.flatMap((line, li) =>
  line.refs.map(([id, ref], i) => ({ id, ref, line: li, n: li * 7 + i + 1 })));

// "Ephesians 2:8–9" -> "Ephesians 2:8-9" for the API
export const apiRef = (ref) => ref.replace(/–/g, "-");
