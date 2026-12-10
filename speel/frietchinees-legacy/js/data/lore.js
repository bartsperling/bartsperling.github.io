// Frietchinees Legacy — data/lore.js
// CANONIEKE BASELINE: alles hieronder komt uit "De Grote Frietchinees Lore" en wordt
// door alle systemen (biomen, bazen, vijanden, namen, teksten, audio) gebruikt.
(function (FL) {
  'use strict';

  const Lore = {
    title: 'FRIETCHINEES',
    titleSub: 'LEGACY',
    tagline: 'De Queeste naar de Mega-Mosterdkroket',
    world: 'Frietopolis',

    characters: {
      frietchinees: {
        name: 'De Frietchinees',
        role: 'Held & stamvader van de bloedlijn',
        desc: 'De centrale held van Frietopolis. Plomp, vrolijk, korte zwarte haren, een gezicht vol vreugde en een schort vol vetvlekken waarop "LEKKEL!!" staat. Zijn kracht komt uit de frituur en de sausgeheimen die hij beheerst.',
        quest: 'Het terughalen van de Mega-Mosterdkroket.',
        apron: 'LEKKEL!!'
      },
      pekingDeluxe: {
        name: 'Mevrouw Peking Deluxe',
        role: 'Echtgenote van de Frietchinees',
        desc: 'Pittig, kille blik, vlijmscherpe tong. Zowel steun als tegenkracht. Berucht om haar Peking Deluxe Kick — een aanval met loeihete sambal.'
      },
      patattyChan: {
        name: 'Patatty-Chan',
        role: 'Ex-geliefde',
        desc: 'Charmant maar tragisch: verslaafd aan de speciale mayo van de Frietchinees en wordt steeds teruggetrokken naar Frietopolis.'
      },
      kartoffelKarel: {
        name: 'Kartoffel-Karel',
        role: 'Duitse aardappelheer',
        desc: 'Bekend om zijn schnitzels en currywurst. Zijn dronken nacht met de Frietchinees leidde tot de geboorte van Patat Jap.'
      },
      patatJap: {
        name: 'Patat Jap',
        role: 'Duistere zoon — hoofdschurk',
        desc: 'Zoon van de Frietchinees en Kartoffel-Karel. Draagt een zwart schort met paarse letters "HEELLEKK!!". Wil zijn vader overtreffen, heerst vanuit de schaduw en bewaart de Mega-Mosterdkroket.',
        apron: 'HEELLEKK!!'
      },
      opaJoop: {
        name: 'Opa Joop',
        alias: 'Vlek 37',
        role: 'Grootvader van Bart',
        desc: 'Bedenker van de walgelijke snack Joops Deluxe (met afwasmiddel). Deed ooit een legendarische breakdance move in de kroketten-sluis. Zit opgesloten in de Frikandellengevangenis, waar hij respect afdwingt maar streng gestraft wordt.'
      },
      tako: {
        name: 'Tako de Worsthond',
        role: 'Sidekick',
        desc: 'Hond-sidekick van de Frietchinees. Bestuurt de Asperge 101, een auto in aspergevorm, en raadpleegt de geest van Oma Rina voor wijze raad.',
        vehicle: 'Asperge 101'
      },
      omaRina: {
        name: 'De geest van Oma Rina',
        role: 'Raadgeefster uit het hiernamaals',
        desc: 'Wordt door Tako geraadpleegd voor wijze raad.'
      },
      joris: {
        name: 'Gevangenisbewaker Joris',
        role: 'Bewaker van de Frikandellengevangenis',
        desc: 'Houdt toezicht vanuit het Mayonaiseslot en is de enige die het geheim van de kern kent.'
      },
      sven: {
        name: 'Sven',
        role: 'Gevangene',
        desc: 'Zit samen met Opa Joop vast in de Frikandellengevangenis.'
      }
    },

    allies: {
      shinkie: { name: 'Friethoudster Shinkie', desc: 'Filosofische pitbull/stafford-mix die zit als een mens. Waakt over frieten sinds haar visioen van de Frituurpsychose-Tempel.' },
      bamibrokbram: { name: 'Bamibrokbram', desc: 'Specialist in bamiblokken; leeft voor de kunst van blokvormige snacks.' },
      bramTeunissen: { name: 'Bram Teunissen', desc: "Maker van Bram's Golden Delight, een saus die goddelijk smaakt." },
      suzanFreek: { name: 'Suzan & Freek', desc: 'Muzikaal duo dat tijdens het Knarsfestival de Sambalballade zingt.' },
      jemayLoman: { name: 'Jemay Loman', desc: 'Componeerde het volkslied van Frietopolis.' },
      sausophie: { name: 'Sausophie', desc: 'De Zachte Zwelm van Zuringdorp, een mysterieuze sausmagiër.' },
      bernard: { name: 'Bernard Eikenhout', desc: 'Ex-Praxis-medewerker die flesdoppen leest voor boodschappen van de Snackgoden. Woont met zijn egel Prikkie.' },
      prikkie: { name: 'Prikkie', desc: 'De egel van Bernard Eikenhout.' },
      marlon: { name: 'Marlon de Kapsalontovenaar', desc: 'Enorme neus, MSN-obsessie, en een innige band met zijn goudvis.' }
    },

    locations: {
      snackbarLekkel: { name: 'Snackbar Lekkel', desc: 'Het thuis van de Frietchinees. Hier worden de beste snacks van Frietopolis gebakken.' },
      frietopolis: { name: 'Frietopolis', desc: 'Het rijk der snacks. Elke straathoek heeft een frituur en de lucht ruikt naar mayo, satésaus en knoflook.' },
      frikandellengevangenis: { name: 'De Frikandellengevangenis', desc: 'Een duistere kerker waar Opa Joop, Sven en anderen vastzitten.' },
      mayonaiseslot: { name: 'Het Mayonaiseslot', desc: 'Een groot kasteel volledig opgebouwd uit mayolagen. Glibberig, gevaarlijk en mysterieus.' },
      frietofjord: { name: 'De Frietofjord', desc: 'Heilige plek waar Bernard Eikenhout flesdoppen verzamelt. Het water ruikt naar frituurvet.' },
      frituurpsychoseTempel: { name: 'De Frituurpsychose-Tempel', desc: 'Het visioen van Friethoudster Shinkie; een tempel waar de werkelijkheid in hete olie wiebelt.' },
      krokettenSluis: { name: 'De Kroketten-sluis', desc: 'Waar Opa Joop ooit zijn legendarische breakdance move deed.' },
      zuringdorp: { name: 'Zuringdorp', desc: 'Woonplaats van Sausophie, de Zachte Zwelm.' },
      bunker: { name: 'De Bunker van Patat Jap', desc: 'Hier verbergen Patat Jap en Cheddar de Mega-Mosterdkroket.' },
      proefkeuken: { name: 'De Proefkeuken', desc: 'De trainingskeuken achter Snackbar Lekkel. Wie niet kan bakken, kan niet vechten.' }
    },

    enemiesCanon: {
      patatJap: 'Duistere zoon van de Frietchinees; heeft de Mega-Mosterdkroket in handen.',
      cheddar: 'Cheddar de Corgi — verrader die de kant van Patat Jap koos.',
      vettigeVier: ['Snarlsjel de Ui', 'Eierbrij de Slijmer', 'Smeltor de Kaasschicht', 'Kapitein Zoutwond'],
      krudebulk: 'Krudebulk — samen met de Vettige Vier de ultieme eindbazen van Frietopolis.',
      knakbert: 'Knakbert — de Bezitter van de Ongewassen Piemel. Zijn geur is een plaag. Verbannen uit Snackbar Lekkel.',
      knakworstbert: 'Knakworstbert — zijn tegenhanger, bekend om zijn ongewassen anus.'
    },

    artefacts: {
      megaMosterdkroket: { name: 'Mega-Mosterdkroket', desc: 'Het ultieme symbool van vrede, smaak en kracht.' },
      worstmayoSambalFusion: { name: 'Worstmayo-Sambal Fusion', desc: 'Gecreëerd door Tako en Cheddar. Kan Patat Jap letterlijk verzuren.' },
      joopsDeluxe: { name: 'Joops Deluxe', desc: 'Walgelijke snack van Opa Joop, gemaakt met afwasmiddel.' },
      bramsGoldenDelight: { name: "Bram's Golden Delight", desc: 'Goddelijke saus van Bram Teunissen.' }
    },

    events: [
      { name: 'De Strijd tussen de Frietchinees en Patat Jap', desc: 'Vader en zoon tegenover elkaar.' },
      { name: 'De Groene Crisis (2025)', desc: 'De Frietchinees at broccoli; door saus werd het toch LEKKEL.' },
      { name: 'De Sambalballade', desc: 'Jaarlijks ritueel tijdens het Knarsfestival, geleid door Suzan & Freek.' },
      { name: 'De Queeste naar de Mega-Mosterdkroket', desc: 'De centrale missie van dit moment.' },
      { name: 'Nationale Vetdag', desc: 'Elke inwoner drinkt 4 liter oud frituurvet.' },
      { name: 'Het Spel Spaghetti en de Clown', desc: 'Legendarisch duelspel van groot belang in Frietopolis.' }
    ],

    // Biomen (mechanisch: kasteel / bos / toren / donkere kerker + eindroute).
    biomes: [
      { id: 'mayonaiseslot', name: 'Het Mayonaiseslot', slot: 'start', direction: 'midden', boss: 'smeltor', dark: false,
        desc: 'Glibberige mayolagen, druipende kantelen en het geheim van de kern.' },
      { id: 'frietofjord', name: 'De Frietofjord', slot: 'oost', direction: 'rechts', boss: 'zoutwond', dark: false,
        desc: 'Heilige wateren die naar frituurvet ruiken; flesdoppen en boodschappen van de Snackgoden.' },
      { id: 'tempel', name: 'De Frituurpsychose-Tempel', slot: 'boven', direction: 'omhoog', boss: 'snarlsjel', dark: false,
        desc: 'Het visioen van Friethoudster Shinkie: zwevende frieten en wiebelende werkelijkheid.' },
      { id: 'gevangenis', name: 'De Frikandellengevangenis', slot: 'onder', direction: 'omlaag', boss: 'eierbrij', dark: true,
        desc: 'Pikdonkere kerker onder het slot. Alleen een lichtcirkel houdt je bij je verstand.' },
      { id: 'bunker', name: 'De Bunker van Patat Jap', slot: 'finale', direction: 'poort', boss: 'patatjap', dark: false,
        desc: 'Achter de grote poort: de Mega-Mosterdkroket, Patat Jap en Krudebulk.' }
    ],

    bosses: {
      smeltor: { name: 'Smeltor de Kaasschicht', title: 'Eerste van de Vettige Vier', biome: 'mayonaiseslot',
        pattern: 'Projectielringen en salvo\'s van gesmolten kaas.' },
      zoutwond: { name: 'Kapitein Zoutwond', title: 'Tweede van de Vettige Vier', biome: 'frietofjord',
        pattern: 'Roept zoutvaatjes-bemanning en zoutkristal-gevaren op.' },
      snarlsjel: { name: 'Snarlsjel de Ui', title: 'Derde van de Vettige Vier', biome: 'tempel',
        pattern: 'Achtervolging met tranende uiendampen die blijven hangen.' },
      eierbrij: { name: 'Eierbrij de Slijmer', title: 'Vierde van de Vettige Vier', biome: 'gevangenis',
        pattern: 'Splitst zich in kleinere slijmers bij HP-drempels.' },
      patatjap: { name: 'Patat Jap', title: 'Duistere Zoon — Fase 1', biome: 'bunker',
        pattern: 'Spiegelgevecht: hij kopieert de bloedlijn van de Frietchinees.',
        phase2: { name: 'Mega Patat Jap', title: 'Opgeblazen door de Mosterdkroket — Fase 2',
          pattern: 'Patat Jap eet een stuk van de Mega-Mosterdkroket, laat een dikke ruft en zwelt op tot een reus.' },
        phase3: { name: 'Krudebulk', title: 'De Ultieme Vetentiteit — Fase 3',
          pattern: 'De leeggelopen Patat Jap versmelt met Krudebulk tot een kolossale vetentiteit.' } }
    },

    // 15 vijand-archetypes (AI in oplevering 4).
    enemies: [
      { id: 'knakbert', name: 'Knakbert', kind: 'grond', desc: 'Sjokt rond in een plaag van stank. Verbannen uit Snackbar Lekkel.' },
      { id: 'knakworstbert', name: 'Knakworstbert', kind: 'schutter', desc: 'Lanceert stinkbollen… uit de verkeerde kant.' },
      { id: 'mayoklodder', name: 'Mayo-Klodder', kind: 'springer', desc: 'Een levende klodder mayonaise uit de muren van het slot.' },
      { id: 'bitterbalvleermuis', name: 'Bitterbal-Vleermuis', kind: 'vlieger', desc: 'Fladdert in sinusbanen, krokant en kwaadaardig.' },
      { id: 'kroketkanon', name: 'Kroketten-Kanon', kind: 'geschut', desc: 'Vuurt kroketten af in een vast ritme.' },
      { id: 'frikandelbewaker', name: 'Frikandel-Bewaker', kind: 'schild', desc: 'Een van Joris\' bewakers, met een pannendeksel als schild.' },
      { id: 'vetdruppel', name: 'Vetdruppel', kind: 'hinderlaag', desc: 'Hangt aan het plafond en valt als je eronder loopt.' },
      { id: 'patatzakmimic', name: 'Patatzak-Mimic', kind: 'hinderlaag', desc: 'Lijkt een schatkist. Is het niet.' },
      { id: 'uienringspook', name: 'Uienring-Spook', kind: 'vlieger', desc: 'Dienaar van Snarlsjel; zweeft dwars door muren.' },
      { id: 'kaasplak', name: 'Kaasschicht-Plak', kind: 'glijder', desc: 'Glijdt over vloeren en plafonds en blijft overal plakken.' },
      { id: 'sambalpepertje', name: 'Sambal-Pepertje', kind: 'kamikaze', desc: 'Rent op je af en ontploft in loeihete sambal.' },
      { id: 'flesdopkraai', name: 'Flesdop-Kraai', kind: 'duikvlucht', desc: 'Steelt flesdoppen van Bernard en duikt op indringers.' },
      { id: 'bamiblokgolem', name: 'Bamiblok-Golem', kind: 'zwaar', desc: 'Een mislukt experiment van Bamibrokbram. Traag, maar raakt hard.' },
      { id: 'corgipup', name: 'Cheddar-Pup', kind: 'stormer', desc: 'Welp van Cheddar de Corgi. Snel, fel en verraderlijk schattig.' },
      { id: 'zoutvaatje', name: 'Zoutvaatje-Schutter', kind: 'salvo', desc: 'Bemanning van Kapitein Zoutwond. Strooit zout in salvo\'s.' }
    ],

    heirNames: {
      m: ['Bami', 'Saté', 'Kroket', 'Frikandel', 'Joop', 'Freek', 'Bram', 'Bernard', 'Marlon', 'Karel',
        'Kipcorn', 'Mexicano', 'Berenhap', 'Bitterbal', 'Loempia', 'Knoflook', 'Teun', 'Jemay', 'Sven', 'Curry'],
      f: ['Rina', 'Shinkie', 'Suzan', 'Sophie', 'Mayonna', 'Sambalina', 'Patatty', 'Pekinga', 'Joppie', 'Satéa',
        'Mosterda', 'Kaassouffla', 'Zuringa', 'Prikkie', 'Lekkela', 'Oorlogje', 'Speciaaltje', 'Pindasa', 'Frita', 'Vetje']
    },
    heirTitles: { m: 'Heer', f: 'Vrouwe' },
    heirEpithets: ['de Knapperige', 'de Vette', 'van Frietopolis', 'de Gesauste', 'Dubbelgebakken', 'van de Frietofjord',
      'de Ongepelde', 'met de Gouden Mand', 'de Zoutloze', 'van Zuringdorp', 'Extra Mayo', 'de Lekkele'],

    causesOfDeath: {
      spikes: 'Gespietst op de frietvorken',
      mayo: 'Bedolven onder een klodder Mayonaiseslot-mayo',
      surrender: 'Gaf de frituurmand door aan de volgende generatie',
      smeltor: 'Versmolten onder de gesmolten kaas van Smeltor',
      zoutwond: 'Gepekeld door Kapitein Zoutwond',
      snarlsjel: 'Huilend ten onder gegaan aan de uiendampen van Snarlsjel',
      eierbrij: 'Verdronken in de eierbrij van Eierbrij de Slijmer',
      patatjap: 'Verslagen door zijn eigen spiegelbeeld: Patat Jap',
      megajap: 'Platgestampt door Mega Patat Jap, opgeblazen door de Mosterdkroket',
      krudebulk: 'Opgeslokt door Krudebulk, de ultieme vetentiteit',
      overwinning: 'Versloeg Patat Jap en Krudebulk en bracht de Mega-Mosterdkroket terug naar Frietopolis',
      fall: 'Verdronken in het oude frituurvet van Nationale Vetdag',
      mayoklodder: 'Opgeslokt door een Mayo-Klodder',
      vleermuis: 'Doodgefladderd door een Bitterbal-Vleermuis',
      kroket: 'Neergeschoten door een Kroketten-Kanon',
      bewaker: 'Doorgeprikt door de frietvork van een Frikandel-Bewaker',
      knakbert: 'Bezweken aan de stank van Knakbert',
      knakworstbert: 'Geraakt door een stinkbol van Knakworstbert',
      vetdruppel: 'Bedolven door een vallende Vetdruppel',
      mimic: 'Opgevreten door een kist die geen kist was',
      uienring: 'In tranen opgelost door een Uienring-Spook',
      kaasplak: 'Vastgeplakt onder een Kaasschicht-Plak',
      sambal: 'Ontploft samen met een Sambal-Pepertje',
      kraai: 'Gepikt door een Flesdop-Kraai',
      golem: 'Platgestampt door een Bamiblok-Golem',
      corgi: 'Omvergelopen door een Cheddar-Pup',
      zout: 'Doodgestrooid door een Zoutvaatje-Schutter',
      vorkval: 'Opgeprikt door een Frietvork-val',
      stekelbal: 'Gespietst door een Stekelbitterbal',
      vetspuwer: 'Gefrituurd door een Vetspuwer',
      portret: 'Opgeslokt door een behekst portret',
      generic: 'Bezweken aan een overdosis vet'
    },

    epitaphs: [
      'Knapperig van buiten, zacht van binnen.',
      'Hier ligt een held. Graag met extra mayo.',
      'Gefrituurd, maar nooit vergeten.',
      'Zijn saus was dik, zijn moed nog dikker.',
      'LEKKEL!! tot het bittere einde.',
      'Ging uit als een frietje zonder zout.',
      'De Snackgoden riepen. Hij nam een bakje mee.'
    ],

    // Lore-gecensureerde uitroepen voor de COPROLALIA-trait (oplevering 3).
    coprolalia: ['@#$%!', 'F*CK!', 'B*LLOCKS!', 'K*TFRIET!', 'G*DVERD*MME MAYO!', 'S*MBALSL*K!',
      'KR*KETTENKL*TE!', 'J*OPS D*LUXE!', '#@!% FRIKANDEL!', 'HEELL*KK!!'],

    // Dagboeken van de Frietchinees, verspreid door het Mayonaiseslot.
    diaries: {
      dag1: { title: 'Dagboek van de Frietchinees - dag 1', lines: [
        'Het Mayonaiseslot. De muren druipen van de mayo, en ergens hierbinnen begint het spoor naar de Mega-Mosterdkroket.',
        'Mijn wokspatel ligt goed in de hand. PIJLTJES of WASD om te lopen, SPATIE om te springen. Hoe langer ik vasthoud, hoe hoger ik kom.',
        'J slaat met de spatel. In de lucht OMLAAG + J: dan stuiter ik op alles wat onder me zit. L gooit een spreuk, SHIFT is een snelle dash.',
        'Meubels breken als ik erop sla, en er zit altijd wel goud tussen. Tako zegt: elk muntje telt voor de volgende generatie.'
      ] },
      dag2: { title: 'Dagboek van de Frietchinees - dag 2', lines: [
        'In deze bibliotheek staat alles over sausgeheimen. Alles, behalve het recept dat Patat Jap heeft meegenomen.',
        'Patat Jap. Mijn eigen zoon, met dat zwarte schort en die paarse letters: HEELLEKK!! Hij wil me overtreffen.',
        'Cheddar de Corgi wees hem de weg naar de bunker. Verrader. Ik had hem nog wel een frikandel gegeven.',
        'Smeltor de Kaasschicht, eerste van de Vettige Vier, heerst over dit slot. Zijn zaal ligt dieper. Ik moet sterker worden.'
      ] }
    },

    takoTips: [
      'Woef! Oma Rina zegt: "Een Frietchinees die springt, landt altijd in het vet." Hoe langer je SPRINGEN vasthoudt, hoe hoger je gaat.',
      'Oma Rina fluistert: "In de lucht OMLAAG + AANVAL, jongen. Dan stuiter je op alles als een bitterbal op de frituurbodem."',
      'Tip van de Asperge 101: met SHIFT dash je. Na elke landing of pogo-stuiter krijg je je dash én dubbele sprong terug.',
      'Oma Rina zegt: "Saus is kracht." Druk L of C voor je spreuk. In dit deel van het slot wissel je spreuken met Q om ze uit te proberen.',
      'Breek de meubels, jongen! In tafels, stoelen en tonnen zit goud, en soms een frikandel speciaal (HP) of een flesje saus (MP).',
      'Pas op voor de Kroketten-Kanonnen aan de muren. Hun kroketten kun je kapot stuiteren: in de lucht OMLAAG + AANVAL.',
      'De Frikandel-Bewakers houden een pannendeksel voor zich. Sla ze in de rug, of stuiter op hun vergiet-helm.',
      'Druk M of TAB voor de kaart. Oma Rina heeft hem zelf getekend, in mayo. Kisten staan erop tot je ze opent.',
      'OMLAAG + SPRINGEN op een plank, en je zakt erdoorheen. Handig in de Frikandellengevangenis, zegt Oma Rina.',
      'Oma Rina zegt: "Patat Jap zit met de Mega-Mosterdkroket in een bunker. Je hele bloedlijn rekent op je, jongen."'
    ],

    prologue: [
      'Frietopolis. Het rijk der snacks, waar op elke straathoek een frituur sist en de lucht ruikt naar mayo, satésaus en knoflook.',
      'Ooit heerste hier vrede, smaak en kracht — belichaamd in één heilig artefact: de Mega-Mosterdkroket.',
      'Maar Patat Jap, de duistere zoon van de Frietchinees en Kartoffel-Karel, stal de kroket en verborg hem in zijn bunker — geholpen door de verrader Cheddar de Corgi.',
      'De Vettige Vier — Smeltor de Kaasschicht, Kapitein Zoutwond, Snarlsjel de Ui en Eierbrij de Slijmer — bewaken de weg. Daarachter wacht Krudebulk.',
      'De Frietchinees knoopt zijn schort om. LEKKEL!! staat erop, in vetvlekken. Valt hij, dan neemt zijn bloedlijn de frituurmand over.',
      'Maar eerst: de poort van het Mayonaiseslot, waar de muren druipen van de mayo. Wie hier niet kan vechten, komt nooit bij de kroket.'
    ]
  };

  FL.Lore = Lore;
})(window.FL = window.FL || {});
