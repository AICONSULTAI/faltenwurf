/* Hintergrundrechner: backt Köpfe und kämmt Perücken, während vorn das Bild weiterläuft */
import { formVon, abstand, netz, backe } from './form.js';
import { KUNDEN } from './konfig.js';
import { perueckeGeo } from './dinge.js';
onmessage = ({ data: a }) => {
  let d = null; try { const F = formVon(KUNDEN[a.nr].form); if (a.art === 'kopf') { const s = abstand(F), m = netz(s, a.fein ? 0.034 : 0.055), b = backe(s, m.punkte, F); d = { punkte: m.punkte, dreiecke: m.dreiecke, normalen: b.normalen, licht: b.licht, mund: b.mund }; } else { const g = perueckeGeo(a.typ, a.nr, F); d = { index: new Uint32Array(g.index.array) }; for (const k of ['position', 'normal', 'ton', 'stoffart']) d[k] = new Float32Array(g.attributes[k].array); } } catch { d = null; }
  postMessage({ id: a.id, d }, d ? [...new Set(Object.values(d).map(x => x.buffer))] : []);
};
