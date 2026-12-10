// Frietchinees Legacy — data/traits.js
// Genetische afwijkingen van de bloedlijn. De shader-uniforms bestaan al in de PostFX
// (oplevering 1); het volledige TraitSystem volgt in oplevering 3.
(function (FL) {
  'use strict';

  FL.TraitDefs = {
    NEARSIGHTED: { name: 'Frietbril-Bijziend', desc: 'Alles verder dan een frietzak van je af is wazig.', fx: 'near', incompatible: ['FARSIGHTED'] },
    FARSIGHTED: { name: 'Verziend', desc: 'Dichtbij is alles wazig. Ver weg: haarscherp.', fx: 'far', incompatible: ['NEARSIGHTED'] },
    COLOR_BLIND: { name: 'Groene Crisis', desc: 'Sinds de broccoli van 2025 ziet deze erfgenaam geen kleur meer.', fx: 'gray', incompatible: ['NOSTALGIC'] },
    NOSTALGIC: { name: 'Opa Joop-Nostalgie', desc: 'Alles lijkt op een oude film uit de tijd van de kroketten-sluis.', fx: 'sepia', incompatible: ['COLOR_BLIND'] },
    VERTIGO: { name: 'Vetdag-Kater', desc: 'Na 4 liter frituurvet staat de wereld op z\'n kop.', fx: 'flip', incompatible: [] },
    DWARFISM: { name: 'Bitterbal-Formaat', desc: 'Klein (0,55x). Past door geheime lage doorgangen.', scale: 0.55, incompatible: ['GIGANTISM'] },
    GIGANTISM: { name: 'Mega-Kroket-Formaat', desc: 'Groot (1,45x), met groter bereik.', scale: 1.45, incompatible: ['DWARFISM'] },
    ECTOMORPH: { name: 'Frietstengel', desc: 'Zo dun als een friet: dubbele knockback op jezelf.', kbTaken: 2.0, incompatible: ['ENDOMORPH'] },
    ENDOMORPH: { name: 'Vetklomp', desc: 'Onverzettelijk als gestold vet: geen knockback.', kbTaken: 0.0, incompatible: ['ECTOMORPH'] },
    HYPERGONADISM: { name: 'Sambal-Overdosis', desc: 'Je klappen blazen vijanden 3x zo ver weg.', kbDealt: 3.0, incompatible: [] },
    FLEXIBLE: { name: 'Spaghetti-Soepel', desc: 'Getraind in Spaghetti en de Clown: draai tijdens je aanval.', flexible: true, incompatible: [] },
    DYSLEXIA: { name: 'Letterbami', desc: 'Letters in woorden raken door elkaar als bami in de wok.', text: 'shuffle', incompatible: [] },
    STEREO_BLIND: { name: 'Kartonnen Bakje', desc: 'Alles is plat als een frietbakje.', flat: true, incompatible: [] },
    COPROLALIA: { name: 'Knakbert-Mond', desc: 'Scheldt bij elke klap die je krijgt.', swear: true, incompatible: [] },
    IBS: { name: 'Bamigas', desc: 'Elke dash laat een bruine wolk achter.', fart: true, incompatible: [] },
    CIP: { name: 'Gevoelloze Tong', desc: 'Voelt geen pijn: geen HP-balk, geen pijngeluiden.', hideHP: true, incompatible: [] },
    DEMENTIA: { name: 'Frituurpsychose', desc: 'Ziet vijanden die er niet zijn — het visioen van Shinkie.', hallucinate: true, incompatible: [] },
    SAVANT: { name: 'Snackgoden-Savant', desc: 'Elke spreuk is een gok van de Snackgoden.', randomSpell: true, incompatible: [] },
    TUNNEL_VISION: { name: 'Frietzak-Blik', desc: 'Geen waarschuwingen voor gevaar buiten beeld.', noIndicators: true, incompatible: [] }
  };

  FL.TraitOrder = Object.keys(FL.TraitDefs);
})(window.FL = window.FL || {});
