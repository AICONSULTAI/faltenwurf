/* Einstieg: ein Bild, ein Takt. Entweder Titelseite oder Spiel. */
import { Buehne } from './buehne.js';
import { Landung } from './landung.js';
import { Spiel, merke } from './spiel.js';
import { ZEUG } from './konfig.js';
import { saubererCode } from './netz.js';
import { wecke, stelle, musikTakt, TON } from './ton.js';

const $ = s => document.querySelector(s), titel = $('#titel'), fest = $('.fest'), fehler = $('#codefehler'), code = $('#code');
for (const [h, t] of [...ZEUG.map(z => z.lehre), ['Aufmachen', 'Große OP, alle gleichzeitig: halbes Gesicht oder Schädel. Wer die A. facialis nicht kennt, lernt sie kennen. Sie spritzt.'], ['Retten', 'Zum Schluss Perücke, Lippenstift und sehr viel Glitzer. Das Wartezimmer stimmt ab: schönstes Gesicht, irrstes Gesicht. Beides zählt gleich viel.']]) { const a = document.createElement('article'); a.className = 'akt'; a.innerHTML = '<h2></h2><p></p>'; a.children[0].textContent = h; a.children[1].textContent = t; fest.append(a); }
Object.assign(TON, merke.lies('ton', {}));
let buehne, landung, spiel, letzte = 0, arbeitet = false;
function bild(t) { requestAnimationFrame(bild); const roh = t - letzte, dt = Math.min(0.05, roh / 1000 || 0.016); if (letzte && roh < 400) buehne.miss(roh); letzte = t; if (spiel.laeuft) spiel.takt(dt); else landung.takt(dt); buehne.takt(dt); buehne.male(spiel.laeuft ? null : () => landung.male(dt)); musikTakt(); }
async function hinein(f) { if (arbeitet || spiel.laeuft) return; arbeitet = true; wecke(); stelle({}); fehler.textContent = ''; document.body.classList.add('laedt'); try { landung.aus(); await f(); scrollTo(0, 0); } catch (e) { landung.an(); fehler.textContent = e.message || 'Das hat nicht geklappt. Versuch es gleich noch einmal.'; scrollTo(0, 0); } arbeitet = false; document.body.classList.remove('laedt'); }
const beitreten = c => { c = saubererCode(c); if (c.length < 4) { fehler.textContent = 'Der Code hat vier Buchstaben.'; code.focus(); return; } hinein(() => spiel.tritt(c)); };
titel.addEventListener('click', e => { const t = e.target.closest('[data-tu]')?.dataset.tu; if (t === 'eroeffnen') hinein(() => spiel.eroeffne()); if (t === 'ueben') hinein(async () => spiel.ueben()); });
$('.beitritt').addEventListener('submit', e => { e.preventDefault(); beitreten(code.value); }); code.addEventListener('input', () => { const c = saubererCode(code.value); if (c !== code.value) code.value = c; fehler.textContent = ''; });

await Promise.race([document.fonts.load('80px Shrikhand', 'Faltenwurf'), new Promise(r => setTimeout(r, 2500))]);
try { buehne = new Buehne($('#bild')); } catch { document.documentElement.classList.add('ohnerelief'); fehler.textContent = 'Dieser Browser kann kein 3D zeichnen. Ohne WebGL gibt es keine Gesichter.'; throw new Error('Kein WebGL'); }
landung = new Landung(buehne, titel); spiel = new Spiel({ buehne, wurzel: $('#spiel'), ansager: $('#ansager'), beiRaus: text => { landung.an(); fehler.textContent = text || ''; scrollTo(0, 0); } }); landung.an(); globalThis.FW = { buehne, landung, spiel }; requestAnimationFrame(bild);
const m = saubererCode(location.hash); if (m.length === 4) { code.value = m; beitreten(m); } addEventListener('hashchange', () => { const c = saubererCode(location.hash); if (c.length === 4 && !spiel.laeuft) beitreten(c); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { letzte = 0; if (TON.fx || TON.musik) wecke(); } });
landung.lade().then(() => { document.documentElement.dataset.bereit = '1'; });
