/* GitHub hält Dateien zehn Minuten im Zwischenspeicher. Damit nach einer Änderung niemand alte und neue
   Teile gemischt lädt, hängt an jeder Datei ein Kürzel ihres Inhalts. Bei ES-Modulen steht der Name im
   import, deshalb übersetzt eine importmap jeden Modulnamen in „Name?v=Kürzel“.
     node werkzeug/version.mjs            Kürzel in docs/index.html neu setzen (vor jedem Commit)
     node werkzeug/version.mjs --pruefen  nur nachsehen, ob sie stimmen (Teil von npm test)
   Safari vor 16.4 kennt keine importmap, überspringt sie und lädt die Module ohne Kürzel. Das läuft genauso. */
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const docs = path.resolve(import.meta.dirname, '../docs'), seite = path.join(docs, 'index.html'), alt = fs.readFileSync(seite, 'utf8');
const kuerzel = f => crypto.createHash('sha256').update(fs.readFileSync(path.join(docs, f))).digest('hex').slice(0, 8);

/* Allen Imports von main.js aus folgen: nur was wirklich geladen wird, gehört in die Liste */
const module = new Set(), fehlt = [];
(function sammle(f) {
  if (module.has(f)) return; module.add(f); const text = fs.readFileSync(path.join(docs, f), 'utf8');
  for (const [, ziel] of text.matchAll(/(?:^|[;\s}])(?:import|export)\s*(?:[\w*{}\s,$]+?\s*from\s*)?["'](\.[^"']+)["']/g)) { const q = path.posix.join(path.posix.dirname(f), ziel); if (fs.existsSync(path.join(docs, q))) sammle(q); else fehlt.push(`${f} → ${ziel}`); }
  for (const [, ziel] of text.matchAll(/\bimport\(\s*["'](\.[^"']+)["']\s*\)/g)) { const q = path.posix.join(path.posix.dirname(f), ziel); if (fs.existsSync(path.join(docs, q))) sammle(q); }
})('js/main.js');
if (fehlt.length) { console.error('Import ins Leere: ' + fehlt.join(', ')); process.exit(1); }

const liste = [...module].filter(f => f !== 'js/main.js').sort(), karte = '<script type="importmap">\n' + JSON.stringify({ imports: Object.fromEntries(liste.map(f => ['./' + f, `./${f}?v=${kuerzel(f)}`])) }, null, 1) + '\n</script>';
/* Vorab laden spart die Wartekette main → ui → post → … Muss nach der importmap stehen. */
const vorab = liste.map(f => `<link rel="modulepreload" href="${f}?v=${kuerzel(f)}">`).join('\n');
const neu = alt.replace(/<!-- importmap:anfang -->[\s\S]*?<!-- importmap:ende -->/, () => `<!-- importmap:anfang -->\n${karte}\n${vorab}\n<!-- importmap:ende -->`)
  .replace(/(<script type="module" src="|<link rel="stylesheet" href=")((?:js|css)\/[\w./-]+?)(?:\?v=\w+)?"/g, (_, a, f) => `${a}${f}?v=${kuerzel(f)}"`);
if (process.argv.includes('--pruefen')) { if (neu !== alt) { console.error('Versionskürzel veraltet: node werkzeug/version.mjs ausführen'); process.exit(1); } console.log(`ok  Versionskürzel (${liste.length + 1} Module)`); }
else { fs.writeFileSync(seite, neu); console.log(neu === alt ? 'unverändert' : `neu gesetzt (${liste.length + 1} Module)`); }
