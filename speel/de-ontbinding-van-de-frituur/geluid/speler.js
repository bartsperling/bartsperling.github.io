import { frequentie, maakKlanken } from './economie.js';

// De bestanden worden vooraf opgehaald. Audio start pas bij de eerste bediening.
export function maakGeluid() {
  const sterkte = {
    knijp: 0.62, raak: 0.8, spat: 0.26, pijn: 0.57, dood: 0.43, rol: 0.52,
    stap: 0.065, doof: 0.31,
    slurp: 0.83, blop: 0.43, kreet: 0.68, knal: 0.8, steek: 0.66, vrij: 0.66,
  };
  const laatsteTreffer = 0.4;
  const passen = [0.96, 1.03, 0.98, 1.05, 0.95, 1.02];
  const bestanden = Object.keys(sterkte).map(async naam => {
    const antwoord = await fetch(new URL(naam + '.wav', import.meta.url));
    if (!antwoord.ok) throw new Error('Kan geluid niet laden: ' + naam);
    return [naam, await antwoord.arrayBuffer()];
  });
  let context;
  let gereed;
  let teller = 0;
  let roep = 0;
  let pas = 0;
  let lettergreep = 0;
  const intonatie = [1.01, 1.12, 1.05, 0.98, 1.04, 1.15, 1.11, 1, 0.95];
  let generatie = 0;
  const laden = Promise.all(bestanden).catch(fout => {
    console.warn(fout);
    return [];
  });

  function activeer() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' });
      gereed = laden.then(async bestanden => {
        const buffers = {};
        for (const [naam, data] of Object.entries(maakKlanken())) {
          const klank = context.createBuffer(1, data.length, frequentie);
          klank.copyToChannel(data, 0);
          buffers[naam] = klank;
          sterkte[naam] = ({ motor: 0.09, muurbreuk: 0.63, metaalslag: 0.54, splinters: 0.45, optrekken: 0.43, landing: 0.65 })[naam]
            ?? (naam.startsWith('stem') ? 0.13 : 0.29);
        }
        await Promise.all(bestanden.map(async ([naam, bytes]) => {
          buffers[naam] = await context.decodeAudioData(bytes);
        }));
        return buffers;
      }).catch(fout => {
        console.warn(fout);
        return {};
      });
    }
    if (context.state === 'suspended') context.resume();
  }

  async function speel(gebeurtenissen) {
    if (!gebeurtenissen.length || !gereed) return;
    const ronde = generatie;
    const buffers = await gereed;
    if (ronde !== generatie || context.state !== 'running') return;
    const soorten = new Set(gebeurtenissen.map(g => g.soort));
    for (const soort of soorten) {
      const sist = soort === 'sissen';
      const zwaai = soort === 'knijp' && gebeurtenissen.some(g => g.zwaai);
      const sambal = soort === 'knijp' && gebeurtenissen.some(g => g.sambal);
      const buffer = buffers[soort === 'brul' ? 'pijn' : sist ? 'raak' : zwaai ? 'zwaai' : sambal ? 'sambal' : soort];
      if (!buffer) continue;
      const bron = context.createBufferSource();
      const volume = context.createGain();
      bron.buffer = buffer;
      // De laatste spat valt precies samen met de lage bonk.
      const heet = soort === 'raak' && gebeurtenissen.some(g => g.spatel);
      volume.gain.value = soort === 'brul' ? 0.82 : sambal ? 0.52 : zwaai ? 0.49 : heet ? 0.32 : sist ? 0.6 :
        soort === 'raak' && soorten.has('vrij') ? laatsteTreffer : sterkte[soort];
      if (sist) bron.playbackRate.value = 0.88;
      if (soort === 'brul') bron.playbackRate.value = 0.42;
      if (soort === 'gaaf') bron.playbackRate.value = [1, 1.075, 0.97][roep++ % 3];
      if (gebeurtenissen.some(g => g.soort === soort && g.gang)) {
        volume.gain.value *= 0.52;
        bron.playbackRate.value = passen[pas++ % passen.length];
      }
      if (soort.startsWith('stem')) bron.playbackRate.value = intonatie[lettergreep++ % intonatie.length];
      if (soort === 'knal' && gebeurtenissen.some(g => g.ragout)) bron.playbackRate.value = 0.8;
      if (soort === 'spat' && soorten.has('doof')) volume.gain.value *= 0.5;
      if (soort === 'stap') bron.playbackRate.value = passen[pas++ % passen.length];
      if (soort === 'knijp' && !zwaai && !sambal && ++teller % 10 === 0) bron.playbackRate.value = 0.8;
      bron.connect(volume).connect(context.destination);
      bron.start(0, sist ? buffer.duration * 0.35 : 0);
      if (heet && buffers.bakplaat) {
        // Eén sis per inslag, ook als er drie banen tegelijk treffen.
        const sis = context.createBufferSource();
        sis.buffer = buffers.bakplaat;
        const sterkteSis = context.createGain();
        sterkteSis.gain.value = 0.38;
        sis.connect(sterkteSis).connect(context.destination);
        sis.start(context.currentTime + 0.015);
      }
    }
  }

  return {
    activeer, speel,
    reset() { generatie++; teller = 0; roep = 0; },
  };
}
