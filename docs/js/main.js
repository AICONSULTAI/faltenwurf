/* Einstieg: ein Bild, ein Takt. Entweder Titelseite oder Spiel. */
import { Buehne } from './buehne.js';
import { Landung } from './landung.js';
import { ZEUG } from './konfig.js';

const $ = s => document.querySelector(s), titel = $('#titel'), fest = $('.fest');
for (const [h, t] of [...ZEUG.map(z => z.lehre), ['Retten', 'Zum Schluss Perücke, Lippenstift und sehr viel Glitzer. Das Wartezimmer stimmt ab: schönstes Gesicht, irrstes Gesicht. Beides zählt gleich viel.']]) { const a = document.createElement('article'); a.className = 'akt'; a.innerHTML = '<h2></h2><p></p>'; a.children[0].textContent = h; a.children[1].textContent = t; fest.append(a); }
let buehne, landung, modus = 'titel', letzte = 0;
function bild(t) { requestAnimationFrame(bild); const dt = Math.min(0.05, (t - letzte) / 1000 || 0.016); if (letzte) buehne.miss(t - letzte); letzte = t; landung.takt(dt); buehne.takt(dt); buehne.male(() => landung.male(dt)); }
await Promise.race([document.fonts.load('80px Shrikhand', 'Faltenwurf'), new Promise(r => setTimeout(r, 2500))]);
buehne = new Buehne($('#bild')); landung = new Landung(buehne, titel); landung.an(); globalThis.FW = { buehne, landung }; requestAnimationFrame(bild); landung.lade().then(() => { document.documentElement.dataset.bereit = '1'; });
