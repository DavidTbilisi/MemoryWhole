// ── Peg Matrix (00–99) ────────────────────────────────────────────────────────
// A 10×10 grid that combines two peg systems:
//   Peg Audio  (tens digit, rhyme-based): 0=Hero  1=Sun   2=Shoe  3=Tree  4=Door
//                                         5=Hive  6=Sticks 7=Heaven 8=Gate 9=Vine
//   Peg Visual (units digit, shape-based):0=Donut 1=Magic Wand 2=Swan 3=Sideways Heart 4=Sail
//                                         5=Hook  6=Cartoon Bomb  7=Axe   8=Hourglass 9=Balloon
//
// Quiz answer = "AudioPeg + VisualPeg"  (key = zero-padded two-digit string)

const PEG_AUDIO = {
  0: 'Hero',   1: 'Sun',    2: 'Shoe',   3: 'Tree',  4: 'Door',
  5: 'Hive',   6: 'Sticks', 7: 'Heaven', 8: 'Gate',  9: 'Vine'
};

const PEG_VISUAL = {
  0: 'Donut',  1: 'Magic Wand', 2: 'Swan',      3: 'Sideways Heart', 4: 'Sail',
  5: 'Hook',   6: 'Cartoon Bomb',       7: 'Axe',        8: 'Hourglass', 9: 'Balloon'
};

const PEG_IMAGES = {
  audio: {
    0: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/ba/Achilles_fighting_against_Memnon_Leiden_Rijksmuseum_voor_Oudheden.jpg/330px-Achilles_fighting_against_Memnon_Leiden_Rijksmuseum_voor_Oudheden.jpg",
    1: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/The_Sun_in_white_light.jpg/330px-The_Sun_in_white_light.jpg",
    2: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Skor_fr%C3%A5n_1700-_till_1960-talet_-_Nordiska_Museet_-_NMA.0056302.jpg/330px-Skor_fr%C3%A5n_1700-_till_1960-talet_-_Nordiska_Museet_-_NMA.0056302.jpg",
    3: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7f/Usamljeni_jasen_-_panoramio_%28cropped%29.jpg/330px-Usamljeni_jasen_-_panoramio_%28cropped%29.jpg",
    4: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/L-door.png/330px-L-door.png",
    5: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Beehives_in_Butte_County_%282025%29-104A8312.jpg/330px-Beehives_in_Butte_County_%282025%29-104A8312.jpg",
    6: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/ef/Une_canne_de_marchand_Ch%C3%A2lus.jpg/330px-Une_canne_de_marchand_Ch%C3%A2lus.jpg",
    7: "https://upload.wikimedia.org/wikipedia/commons/thumb/e/eb/Paradiso_Canto_31_%28148200393%29.jpg/330px-Paradiso_Canto_31_%28148200393%29.jpg",
    8: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/94/Gate_of_the_BCR_Headquarters_Building_%28Bucharest%2C_Romania%29.jpg/330px-Gate_of_the_BCR_Headquarters_Building_%28Bucharest%2C_Romania%29.jpg",
    9: "https://upload.wikimedia.org/wikipedia/commons/thumb/d/dd/Cabernet_Sauvignon_Gaillac.jpg/330px-Cabernet_Sauvignon_Gaillac.jpg"
  },
  visual: {
    0: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Glazed-Donut.jpg/330px-Glazed-Donut.jpg",
    1: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f8/John_William_Waterhouse_-_Magic_Circle.JPG/330px-John_William_Waterhouse_-_Magic_Circle.JPG",
    2: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/7b/Mute_Swan_Emsworth2.JPG/330px-Mute_Swan_Emsworth2.JPG",
    3: "https://upload.wikimedia.org/wikipedia/commons/thumb/f/f1/Heart_coraz%C3%B3n.svg/330px-Heart_coraz%C3%B3n.svg.png",
    4: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/05/Chesapeake.jpg/330px-Chesapeake.jpg",
    5: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/KamAZ-53213_Kranaufbau.jpg/330px-KamAZ-53213_Kranaufbau.jpg",
    6: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/65/Bomb_icon.svg/330px-Bomb_icon.svg.png",
    7: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Felling_axe.jpg/330px-Felling_axe.jpg",
    8: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/9e/Half-hour_sand_glass_MET_ES268.jpg/330px-Half-hour_sand_glass_MET_ES268.jpg",
    9: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/50/Congrats_bqt.jpg/330px-Congrats_bqt.jpg"
  }
};

// Generate all 100 combinations
const PEG_MATRIX_DATA = (() => {
  const d = {};
  for (let i = 0; i <= 99; i++) {
    const key = String(i).padStart(2, '0');
    d[key] = `${PEG_AUDIO[Math.floor(i / 10)]} + ${PEG_VISUAL[i % 10]}`;
  }
  return d;
})();

// Generate pegmatrix images by combining audio (tens digit) and visual (units digit) side by side
const PEG_MATRIX_IMAGES = (() => {
  const out = {};
  for (let i = 0; i <= 99; i++) {
    const key = String(i).padStart(2, '0');
    const audioIdx = Math.floor(i / 10);
    const visualIdx = i % 10;
    out[key] = {
      audio: PEG_IMAGES.audio[audioIdx],
      visual: PEG_IMAGES.visual[visualIdx]
    };
  }
  return out;
})();

export { PEG_AUDIO, PEG_VISUAL, PEG_IMAGES, PEG_MATRIX_DATA, PEG_MATRIX_IMAGES }
