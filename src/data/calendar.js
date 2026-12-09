// ── Calendar Months ───────────────────────────────────────────────────────────
// Quiz answer = Jungian archetype for each month (fixed mapping, do not relabel).
// Source: Neural-OS-Research wiki jungian-12-archetypes-as-month-mnemonics + calendar-memory.
// Chain: Jan starts pure → Feb loves → Mar fights → Apr protects → May explores → Jun creates
//        → Jul rules → Aug transforms → Sep studies → Oct belongs → Nov laughs → Dec breaks the old system

const CALENDAR_DATA = {
   "1":"Innocent",    // January  – a child opening a clean white calendar
   "2":"Lover",       // February – a warm heart glowing in winter
   "3":"Hero",        // March    – a warrior marching into spring
   "4":"Caregiver",   // April    – someone holding an umbrella over another person
   "5":"Explorer",    // May      – a traveler walking into green fields
   "6":"Creator",     // June     – an artist painting sunlight
   "7":"Ruler",       // July     – a king or queen arranging a kingdom map
   "8":"Magician",    // August   – a figure turning fire into stars
   "9":"Sage",        // September– a scholar opening a heavy book
  "10":"Everyman",    // October  – a friendly neighbor sharing bread
  "11":"Jester",      // November – a fool juggling autumn leaves
  "12":"Outlaw"       // December – a cloaked rebel cutting chains before the new year
};


const CALENDAR_IMAGES = {
  1: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/d8/Children_of_Bihar_2026_%281%29.jpg/330px-Children_of_Bihar_2026_%281%29.jpg",
  2: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Heart_coraz%C3%B3n.svg/330px-Heart_coraz%C3%B3n.svg.png",
  3: "https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/Codex_Manesse_Hartmann_von_Aue.jpg/330px-Codex_Manesse_Hartmann_von_Aue.jpg",
  4: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e1/St_John_of_God_Hauora_Trust.jpg/330px-St_John_of_God_Hauora_Trust.jpg",
  5: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Hiking_to_the_Ice_Lakes._San_Juan_National_Forest%2C_Colorado.jpg/330px-Hiking_to_the_Ice_Lakes._San_Juan_National_Forest%2C_Colorado.jpg",
  6: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ec/Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg/330px-Mona_Lisa%2C_by_Leonardo_da_Vinci%2C_from_C2RMF_retouched.jpg",
  7: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Aachen_Domschatz_Bueste1.jpg/330px-Aachen_Domschatz_Bueste1.jpg",
  8: "https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/The_Enchanted_Garden_of_Messer_Ansaldo_by_Marie_Spartali_Stillman_%281889%29.jpg/330px-The_Enchanted_Garden_of_Messer_Ansaldo_by_Marie_Spartali_Stillman_%281889%29.jpg",
  9: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c6/Gerbrand_van_den_Eeckhout_003.jpg/330px-Gerbrand_van_den_Eeckhout_003.jpg",
  10: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/Korb_mit_Br%C3%B6tchen.JPG/330px-Korb_mit_Br%C3%B6tchen.JPG",
  11: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c0/Heinrich_Vogtherr_d._J._Schalksnarr.JPG/330px-Heinrich_Vogtherr_d._J._Schalksnarr.JPG",
  12: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Robin_Hood_on_a_Horse.jpg/330px-Robin_Hood_on_a_Horse.jpg"
};

export { CALENDAR_DATA, CALENDAR_IMAGES }
