// Eigen klanken, CC0. Per slag: start (ms), duur (ms), grondtoon,
// eindtoon, aandeel ruis, sterkte. De zaadwaarde staat los van de run.
const tik = [0, 40, 710, 105, 0.45, 0.8];
const rinkel = [0, 190, 1320, 1318, 0.015, 0.65];
const plop = [0, 95, 220, 570, 0.05, 0.85];
const klik = [0, 46, 1180, 310, 0.55, 0.75];
const na = (ms, klank) => [ms, ...klank.slice(1)];
const bel = (ms, hz, duur = 200) => [ms, duur, hz * 1.01, hz, 0.01, 0.57];

const klanken = {
  afzet: [[0, 310, 134, 637, 0.41, 0.72], [30, 275, 189, 990, 0.26, 0.4]],
  landing: [[0, 360, 135, 32, 0.28, 1], [6, 483, 76, 35, 0.06, 0.9],
    [0, 127, 320, 70, 0.77, 0.82], [79, 310, 696, 230, 0.62, 0.38]],
  pletten: [[0, 100, 243, 42, 0.45, 1], [15, 134, 83, 34, 0.14, 0.8],
    [23, 71, 320, 763, 0.49, 0.53], [58, 89, 190, 590, 0.22, 0.56], [102, 67, 340, 140, 0.21, 0.34]],
  metaalslag: [[0, 180, 236, 59, 0.63, 1], [34, 529, 440, 199, 0.24, 0.49],
    [53, 530, 687, 426, 0.18, 0.32], [219, 91, 331, 132, 0.71, 0.43],
    [444, 150, 508, 470, 0.18, 0.31], [525, 237, 765, 740, 0.16, 0.24]],
  splinters: [[0, 165, 250, 83, 0.78, 0.92], [17, 211, 170, 45, 0.33, 1],
    ...Array.from({ length: 10 }, (_, i) => [51 + 4 * i * i, 80, 320 + i * 61, 105, 0.59, 0.47 - i * 0.034])],
  banden: [[0, 303, 520, 853, 0.18, 0.42], [258, 345, 852, 308, 0.23, 0.34], [0, 770, 186, 69, 0.19, 0.84]],
  motor: [[0, 174, 108, 61, 0.085, 0.88], [91, 131, 135, 71, 0.08, 0.77], [172, 107, 90, 144, 0.07, 0.62]],
  optrekken: [[0, 829, 73, 226, 0.084, 1], [0, 794, 145, 456, 0.14, 0.55], [107, 240, 680, 418, 0.4, 0.28]],
  frikandel: [tik, rinkel, bel(38, 1760, 130)],
  patatje: [tik, rinkel, bel(53, 1661), bel(108, 1976)],
  kroket: [tik, rinkel, bel(54, 1661), bel(105, 1976), bel(169, 2637, 320)],
  sleutels: [klik, bel(7, 2050, 110), bel(32, 2630, 130), na(78, klik), bel(87, 1810, 230)],
  bitterballen: [plop, [60, 120, 330, 810, 0.065, 0.6]],
  goud: [rinkel, bel(45, 1568), bel(93, 1976), bel(141, 2637, 400), bel(165, 1318, 350)],
  hart: [[0, 94, 95, 58, 0.06, 1], [92, 96, 123, 61, 0.05, 0.78], bel(0, 660), bel(80, 988, 275)],
  frietkrat: [[0, 85, 290, 92, 0.4, 1], na(56, tik), [90, 160, 530, 130, 0.71, 0.63], na(155, plop)],
  koelbox: [klik, na(45, klik), [97, 158, 195, 59, 0.33, 1], bel(183, 980), bel(242, 1470)],
  sieraad: [bel(0, 1760), bel(66, 2349, 290), bel(82, 3520, 205)],
  bon: [[0, 125, 530, 1680, 0.5, 0.55], na(65, tik), bel(94, 1047, 145)],
  plong: [[0, 155, 260, 850, 0.03, 1], bel(42, 1175, 225), bel(94, 1760, 340)],
  smak: [[0, 66, 740, 235, 0.65, 0.54], [42, 88, 350, 123, 0.24, 0.95], [104, 37, 178, 565, 0.16, 0.58]],
  tegenvaller: [[0, 153, 470, 372, 0.05, 0.8], [131, 310, 331, 154, 0.05, 0.75]],
  gebruiken: [plop, bel(55, 784), bel(110, 1175), bel(161, 1568, 340)],
  kassa: [tik, na(44, klik), [90, 145, 178, 86, 0.45, 0.85], bel(126, 1568, 440), bel(126, 2349, 300)],
  welkom: [bel(0, 1175, 260), bel(96, 880, 390), bel(97, 1760, 200)],
  kaart: [[0, 160, 423, 870, 0.66, 0.8], bel(75, 698, 168)],
  kiezen: [[0, 56, 475, 794, 0.01, 0.5], bel(14, 1047, 68)],
  ontdekt: [bel(122, 392, 290), bel(203, 587), bel(299, 784), bel(380, 1175, 385)],
  leggen: [[0, 104, 238, 66, 0.13, 1], [79, 45, 147, 80, 0.29, 0.5]],
  dicht: [[0, 89, 205, 127, 0.2, 0.9], [107, 75, 181, 108, 0.17, 0.72]],
  slot: [klik, na(62, tik), na(134, klik), bel(146, 1760), bel(164, 2349, 209)],
  schuif: [[0, 242, 122, 310, 0.69, 0.62], na(69, tik), na(132, tik), [215, 106, 175, 51, 0.19, 1]],
  duel: [[0, 435, 145, 32, 0.14, 1], [0, 185, 1570, 183, 0.83, 0.95],
    [6, 320, 86, 38, 0.05, 0.85], bel(17, 1320, 510), bel(21, 1976, 410)],
  aftellen: [[0, 225, 160, 49, 0.18, 0.83], bel(0, 440, 388), bel(0, 880, 239), tik],
  startsein: [[0, 387, 181, 47, 0.34, 1], [0, 155, 273, 1130, 0.55, 0.74],
    bel(0, 880, 470), bel(25, 1109, 414), bel(52, 1318, 456), bel(79, 1760, 391)],
};

export const frequentie = 24000;

// Korte klinkers met een lichte toonbuiging. De twee resonanties per
// klinker bepalen welke boventonen je het duidelijkst hoort.
const klinkers = { A: [820, 1340], E: [520, 1990], I: [340, 2340], O: [520, 930], U: [360, 770] };
function stemklank(eerste, tweede) {
  const data = new Float32Array(frequentie * 0.095);
  let fase = 0, piek = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    const hz = 298 + 40 * Math.sin(t * Math.PI) + 32 * t;
    fase += Math.PI * 2 * hz / frequentie;
    let stem = 0.54 * Math.sin(fase);
    for (let n = 1; n <= 9; n++) {
      const laag = (n * hz - eerste) / 170, hoog = (n * hz - tweede) / 240;
      stem += Math.sin(n * fase) * (0.75 * Math.exp(-laag * laag) + 0.32 * Math.exp(-hoog * hoog));
    }
    data[i] = stem * Math.sin(t * Math.PI) ** 2;
    piek = Math.max(piek, Math.abs(data[i]));
  }
  return data.map(x => x * 0.72 / piek);
}

// Lucht die bij het passeren snel van toonhoogte verandert. Twee
// meeschuivende frequentiebanden in ruis, zonder harde aanzet of tik.
function lucht(sis) {
  const data = new Float32Array(frequentie * (sis ? 0.42 : 0.31));
  let zaad = 731, laag = 0, band = 0, wind = 0, vorig = 0, piek = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    zaad = (Math.imul(1664525, zaad) + 1013904223) >>> 0;
    const ruis = zaad / 2147483648 - 1;
    const voorbij = 1 / (1 + Math.exp(19 * (t - 0.33)));
    const hz = 115 + 430 * voorbij + 255 * Math.exp(-(((t - 0.22) / 0.1) ** 2));
    const f = 2 * Math.sin(Math.PI * hz / frequentie);
    laag += f * band;
    band += f * (ruis - laag - 0.43 * band);
    wind += 0.27 * (ruis - wind);
    const kracht = t < 0.28 ? Math.sin(t / 0.28 * Math.PI / 2) ** 2 : ((1 - t) / 0.72) ** 2;
    data[i] = sis ? (ruis - vorig) * Math.min(1, i / 90) * (1 - t) ** 2 * (0.8 + 0.2 * Math.sin(t * 122))
      : (laag + 0.5 * band + 0.19 * wind) * kracht;
    vorig = ruis;
    piek = Math.max(piek, Math.abs(data[i]));
  }
  return data.map(x => x * (sis ? 0.4 : 0.73) / piek);
}

// Kort drukfront, dalende bastoon en een korrelige straal die uitdooft.
// De boventonen houden de dreun ook op kleine luidsprekers hoorbaar.
function sambalstraal() {
  const data = new Float32Array(frequentie * 0.41);
  let zaad = 619, fase = 0, laag = 0, hoog = 0, piek = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / frequentie;
    zaad = (Math.imul(1664525, zaad) + 1013904223) >>> 0;
    const ruis = zaad / 2147483648 - 1;
    laag += 0.068 * (ruis - laag);
    hoog += 0.48 * (ruis - hoog);
    const druk = Math.exp(-t * 37);
    fase += Math.PI * 2 * (65 + 165 * druk + 49 * Math.exp(-t * 7) + laag * 53) / frequentie;
    const dreun = Math.sin(fase) + 0.5 * Math.sin(2.01 * fase) + 0.22 * Math.sin(3.97 * fase);
    const sis = 1.85 * laag + (0.32 + druk) * (hoog - laag);
    const kracht = Math.min(1, t / 0.004) * Math.min(1, (0.41 - t) / 0.18) ** 2;
    data[i] = kracht * Math.tanh(dreun * (druk + 0.42) + sis);
    piek = Math.max(piek, Math.abs(data[i]));
  }
  return data.map(x => x * 0.81 / piek);
}

// Korte scheur, lage drukgolf en een losse regen van vallend metselwerk.
// Het gerommel dooft trager uit dan het metaal en de hoge steenslag.
function muurbreuk() {
  const geluid = new Float32Array(frequentie * 1.48);
  let zaad = 101;
  const ruis = () => {
    zaad = (Math.imul(1664525, zaad) + 1013904223) >>> 0;
    return zaad / 2147483648 - 1;
  };
  let laag = 0, midden = 0, fase = 0;
  for (let i = 0; i < geluid.length; i++) {
    const t = i / frequentie, n = ruis();
    laag += 0.031 * (n - laag);
    midden += 0.36 * (n - midden);
    fase += Math.PI * 2 * (36 + 138 * Math.exp(-t * 21) + 44 * Math.exp(-t * 3.8) + laag * 67) / frequentie;
    const dreun = Math.sin(fase) + 0.48 * Math.sin(2.04 * fase) + 0.28 * Math.sin(3.13 * fase);
    const scheur = (n - midden) * Math.exp(-t * 28) + midden * 2.4 * Math.exp(-t * 8);
    geluid[i] = Math.min(1, i / 18) * (dreun * Math.exp(-t * 5.2) + scheur + 4 * laag * Math.exp(-t * 3.35));
  }
  for (let k = 0; k < 84; k++) {
    const t = 0.028 + 1.22 * ruis() ** 2, start = Math.floor(t * frequentie);
    const hz = 128 + (1 + ruis()) * 530, duur = Math.floor(frequentie * (0.084 + ruis() * 0.05));
    const kracht = (0.35 + ruis() * 0.22) * (1.3 - t);
    for (let i = 0; i < duur; i++) {
      const golf = Math.sin(2 * Math.PI * hz * i / frequentie);
      geluid[start + i] += kracht * (1 - i / duur) ** 4 * (0.65 * golf + ruis());
    }
  }
  return geluid.map(x => 0.87 * Math.tanh(x * 1.15));
}

// Bernards korrelige arcadestem. Een trillende toon door drie resonanties
// vormt de klinkers. Gefilterde ruis maakt de schurende g, f en de slot-k.
function gaafEnUniek() {
  // Milliseconden, begin- en eindtoon, sterkte, drie resonanties, ruis.
  const klanken = [
    [83, 123, 151, 0.06, 470, 1450, 2650, 0.86], // g
    [179, 154, 216, 1, 830, 1360, 2670, 0.045],  // aa
    [90, 208, 165, 0, 730, 2550, 4800, 0.76],   // f
    [69, 163, 141, 0.61, 530, 1700, 2550, 0.04],
    [52, 141, 151, 0.38, 255, 1710, 2390, 0],
    [108, 157, 189, 0.75, 312, 1650, 2100, 0.03], // uu
    [67, 183, 162, 0.46, 260, 1830, 2320, 0],
    [178, 216, 122, 1, 305, 2300, 3050, 0.04], // ie
    [39, 120, 115, 0, 400, 1800, 2550, 0],
    [42, 115, 103, 0, 580, 1940, 3520, 0.93],
  ];
  const data = new Float32Array(klanken.reduce((n, k) => n + k[0], 0) * frequentie / 1000);
  let zaad = 901, fase = 0, index = 0, piek = 0;
  const filters = [100, 145, 210].map(b => ({ r: Math.exp(-Math.PI * b / frequentie), y: 0, z: 0 }));
  for (const [i, k] of klanken.entries()) {
    const [ms, van, tot, sterkte, , , , ruis] = k;
    const vorige = klanken[i - 1] ?? k;
    const n = ms * frequentie / 1000;
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const meng = Math.min(1, j / (frequentie * 0.02));
      zaad = (Math.imul(1664525, zaad) + 1013904223) >>> 0;
      const wind = zaad / 2147483648 - 1;
      const hz = van + (tot - van) * t + 6 * Math.sin(index * 47 / frequentie);
      fase = (fase + hz / frequentie) % 1;
      const luid = sterkte * meng + vorige[3] * (1 - meng);
      const bron = luid * (fase < 0.12 ? Math.sin(Math.PI * fase / 0.12) - 0.076 : -0.076)
        + wind * ruis * (i === 9 ? (1 - t) ** 3 : 0.38);
      let uit = 0;
      for (const [m, f] of filters.entries()) {
        const toon = k[m + 4] * meng + vorige[m + 4] * (1 - meng);
        const y = 2 * f.r * Math.cos(2 * Math.PI * toon / frequentie) * f.y - f.r ** 2 * f.z + bron;
        f.z = f.y;
        f.y = y;
        uit += (y - f.z) * (1 - f.r) * (1 - 0.22 * m);
      }
      data[index] = Math.tanh(uit * 8 + 0.13 * luid * Math.sin(2 * Math.PI * fase))
        * Math.min(1, index / 180, (data.length - index - 1) / 250);
      piek = Math.max(piek, Math.abs(data[index++]));
    }
  }
  return data.map(x => 0.84 * x / piek);
}

export function maakKlanken() {
  const buffers = { muurbreuk: muurbreuk(), zwaai: lucht(false), bakplaat: lucht(true), sambal: sambalstraal() };
  buffers.gaaf = gaafEnUniek();
  for (const [letter, vorm] of Object.entries(klinkers)) buffers['stem' + letter] = stemklank(...vorm);
  let zaad = 314;
  for (const [naam, slagen] of Object.entries(klanken)) {
    const ms = Math.max(...slagen.map(([start, duur]) => start + duur));
    const data = new Float32Array(ms * frequentie / 1000);
    for (const [start, duur, van, naar, ruis, volume] of slagen) {
      let fase = 0, filter = 0;
      const lengte = duur * frequentie / 1000;
      for (let i = 0; i < lengte; i++) {
        const t = i / lengte;
        fase += 2 * Math.PI * (van + (naar - van) * t) / frequentie;
        const toon = Math.sin(fase) + 0.24 * Math.sin(2.013 * fase) + 0.09 * Math.sin(3.92 * fase);
        zaad = (Math.imul(1664525, zaad) + 1013904223) >>> 0;
        filter = 0.55 * filter + 0.45 * (zaad / 2147483648 - 1);
        const kracht = volume * Math.min(1, i / 36) * (1 - t) ** 3;
        data[start * frequentie / 1000 + i] += kracht * (toon * (1 - ruis) + filter * ruis);
      }
    }
    const piek = data.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
    buffers[naam] = data.map(x => x * 0.72 / piek);
  }
  return buffers;
}
