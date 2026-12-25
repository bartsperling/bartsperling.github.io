export const tegel = 32;
// Alleen dit tabblad. Dezelfde tegels, figuren en loopsnelheid in beide maten.
const opties = new URLSearchParams(globalThis.location?.search);
export const proefmenu = opties.get('proef') === '1';
export const proefrand = (opties.get('ruim') ?? (proefmenu ? '1' : '0')) === '1' ? 1 : 0;
const basis = { kolommen: 13, rijen: 7 };
export const scherm = { breedte: 640 + 2 * proefrand * tegel, hoogte: 360 + 2 * proefrand * tegel };
export const stappenPerSeconde = 60;
export const maxVerstrekenMs = 250;

export const opening = {
  inslag: 32, opstaan: 66, duur: 156, dichtbij: 2.4,
  knoppen: [
    { naam: 'START GAME', y: 215, stand: 'val' },
    { naam: 'TEST BENCH MODUS', y: 255, stand: 'proeven' },
    { naam: 'QUIT', y: 295, stand: 'uit' },
  ],
  knopBreedte: 228, knopHoogte: 32,
};

export const soundtrack = {
  nummers: ['stone-chamber-ostinato', 'shadows-of-the-deep-hall'],
  winkel: 'game-shop-bells',
  kennel: 'toybox-bark-loop',
  volume: 0.24, zachterVanaf: 0.16, opVolumeBij: 0.84,
};

export const koelkast = {
  kans: 0.15, herstel: 0.5, bereik: tegel * 1.5,
  opendraaien: 18, kijken: 36, tonen: 55,
};
export const kamer = {
  kolommen: basis.kolommen + 2 * proefrand, rijen: basis.rijen + 2 * proefrand, verdieping: 1,
  start: { kolom: 3 + proefrand, rij: 3 + proefrand },
  vijanden: [{ naam: 'Broccolisoldaat', kolom: 9 + proefrand, rij: 3 + proefrand }],
};
export const vloer = {
  x: (scherm.breedte - kamer.kolommen * tegel) / 2,
  y: (scherm.hoogte - kamer.rijen * tegel) / 2,
  breedte: kamer.kolommen * tegel,
  hoogte: kamer.rijen * tegel,
};

// Het licht beïnvloedt alle lagen in de kamer. Alleen de bediening blijft vrij.
export const licht = {
  bereik: 186 + proefrand * tegel, vlam: 38, lampHoogte: 46, kastHoogte: 17,
  schemer: [120, 139, 179], slagschaduw: [38, 83, 146], gloed: [77, 42, 16], kern: [93, 52, 18],
  sterkte: 0.79, flakkering: 0.135, gloedRondGlas: 0.20, vijandLicht: 0.07,
  wind: 37, trek: 12, vonk: 4,
  treffers: 4, raakMarge: 10, zwaai: 0.42, demping: 0.045, slinger: 0.28,
  ketting: 3, verkorting: 0.8, inzakken: 3, veertijd: 17,
  halfschaduw: 6, schaduwLagen: 12,
};

export const held = {
  breedte: 32, hoogte: 40, straal: 8,
  snelheid: 1, schadeFactor: 1, harten: 3,
  bescherming: stappenPerSeconde,
};
export const lopen = {
  pixelsPerSeconde: basis.kolommen * tegel / 2,
  aanloopStappen: 4,
  uitloopStappen: 4,
  dodeZone: 0.25,
  pasLengte: 22,
};

// Alleen voor het tekenen. De voeten blijven het vaste punt bij indrukken en terugveren.
export const houding = {
  waggel: 2, dein: 2, plat: 0.21, rek: 0.13,
  proefPas: 18, proefRust: 24, proefVeer: 36,
};

export const animatie = {
  pasPaar: 84, // afgelegde pixels per twee passen
  steunvoet: 0.2, // eerste contact, de andere schoen volgt een halve cyclus later
  kijkenNaPas: 28, draaiStap: 3, draaiRust: 5,
  schot: [0, 1, 2, 2, 2, 2, 2, 1, 3, 3, 3, 0, 0, 0],
  adem: 3 * stappenPerSeconde,
  rust: [5, 8, 6, 9].map(s => s * stappenPerSeconde),
  knipper: [0, 1, 2, 3, 3, 3, 4, 1, 0],
  knipperNa: [2.1, 4.2, 7.3].map(s => Math.round(s * stappenPerSeconde)),
  gebaren: ['flesje', 'krabben', 'proeven'],
  benenVanaf: 36, uitlopen: 5, veegDuur: 3,
  losVanTuit: 2, opVlieglijn: 10,
  rolRek: 0.44, rolHoogte: 5, rolLanding: 0.22,
  proef: { reeks: 120, schot: 22, pas: 2.5 },
};

export const stof = {
  duur: 22, minTempo: 2.2, achter: 10, naast: 5, hoogte: 8, dekking: 0.65,
};

export const groenteBeeld = {
  ringGroei: 9, ringBegin: 0.55,
  pasPaar: 26, wortelPas: 19, roosjePas: 17,
  adem: 105, knipperNa: 167, knipperDuur: 6, kijkNa: 232,
  zweven: 6, duikRek: 0.21, duikRem: 10,
  benenVanaf: 37, vleugelRand: 17, preiKruin: 18, roep: 15,
  tomaatAs: 3, tomaatOgen: [13, 30], smoothieOgen: [26, 35],
  mondHoogte: 1, mondLos: 7,
  slurp: [1, 3, 3, 4, 4, 3, 4, 5], spuug: [6, 6, 6, 7, 7, 3, 3, 4, 4, 5, 5, 5],
};

export const rol = {
  afstand: 2 * tegel,
  duur: Math.round(0.3 * stappenPerSeconde),
  wachten: stappenPerSeconde,
};

export const fles = {
  afstand: 18, hoogte: 14, straal: 5,
  pixelsPerSeconde: 330, meebewegen: 0.4,
  knijpStappen: 9, dalenVanaf: 0.8,
};

export const gevecht = {
  straal: 12, contactSchade: 0.5, veiligeAfstand: 3 * tegel,
  startVerschil: 28, // extra stappen rust tussen twee dezelfde vijanden
  kamerSeed: 3421,
};

// De aankondiging uit vijanden.json kiest het signaal. Tijden in spelstappen.
export const signalen = {
  'Geen, hij is traag': { duur: 1 },
  'Klappert dubbel snel': { duur: 42, beeld: 'klapperen' },
  'Roept en markeert de grond onder je voeten': { duur: Math.round(0.85 * stappenPerSeconde), beeld: 'markering', geluid: 'kreet' },
  'Zwelt op, knippert 0,4 seconde': { duur: Math.round(0.4 * stappenPerSeconde), beeld: 'zwellen' },
  'Slurpt hoorbaar': { duur: 40, beeld: 'slurpen', geluid: 'slurp' },
};

export const herstartStappen = Math.round(0.6 * stappenPerSeconde);

export const kamerVrij = {
  // Eén korte uitslag. Per spelstap de afstand in pixels en de mengsterkte.
  flits: [
    [2, 0.58], [3, 0.91], [3, 1], [3, 0.97], [3, 0.90], [2, 0.78],
    [2, 0.65], [2, 0.50], [1, 0.35], [1, 0.22], [1, 0.10], [1, 0.03],
  ],
  helderheid: 0.3, waas: 1.1, zachtheid: 0.34,
  trilling: [2, 1, -2, -2, 0, 1, 1, 0, -1, 0],
};

export const treffer = {
  flitsStappen: Math.round(0.1 * stappenPerSeconde),
  terugduw: 13,
  trilling: [2, -2, 1, -1, 1, 0],
  // Afwijking in pixels per spelstap. Eerst indrukken, dan even te ver terugveren.
  indrukken: [2, 5, 7, 7, 6, 4, 1, -2, -3, -2, -1, 0],
  wit: 2,
  popDuur: 17, popSpatten: 10, popStraal: 29,
  popVak: 5, popBoog: 9, popWorp: 18,
};

export const brokstukken = {
  delenPerKant: 4, spetters: 23, vlucht: 37, worp: 116,
  duw: 0.64, stuiter: 6,
};

export const ketchup = {
  stukken: 12, pitjes: 18, druppels: 52,
  worp: 2.3, // veelvouden van de knalstraal, alleen voor het beeld
  vlucht: 34, flits: 9, druipen: 55,
  voetstappen: 4, pasLengte: 14, voetAfstand: 4,
  spoorDuur: Math.round(0.7 * stappenPerSeconde),
  trilling: [5, -4, 3, -3, 2, -2, 1, -1, 1, 0],
};

export const grondsteek = {
  hoogte: 37, omhoog: 3, zakkenNa: 9, gruis: 18,
  trilling: [3, -2, 1, -1, 0],
};

export const smoothie = {
  boog: 23, uitvloeien: 10, spatten: 16, opdrogen: 30,
  muurHoogte: 9, muurSpetters: 2,
  samenloop: 1.5, // hoe ver de natte rand meetelt bij het samenvloeien
  spoorLengte: 22, spoorDuur: Math.round(1.25 * stappenPerSeconde),
};

export const olie = {
  straalSliert: 0.72, lengteSliert: 18, golfHoogte: 2.45, golfTijd: 11,
  dofNa: 2 * stappenPerSeconde,
  vervagenNa: 20 * stappenPerSeconde,
  vervaagDuur: 10 * stappenPerSeconde,
  spetters: 9,
  spetterStappen: 17,
  druipStappen: 36,
  maxLopers: 3,
  maxVloerdruppels: 5,
  spreiding: 1.05, // halve openingshoek van de waaier in radialen
  meeschuiven: 24, // pixels langs de muur bij een rakelings schot
  worpMuur: 17,
  worpTreffer: 28,
};
