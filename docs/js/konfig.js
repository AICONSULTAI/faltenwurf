/* Alles, was man am Spiel drehen kann: Kunden, Werkzeuge, Farben, Zeiten, Sprüche */
export const PROTO = 2, MAX_SPIELER = 8;
export const ZEITEN = { ansage: 5.5, behandlung: 60, feierabend: 10, flug: 58, flugSchluss: 12, op: 78, opSchluss: 18, schminke: 40, enthuellung: 3.4, urteil: 22, ergebnis: 9 };
export const CFG = { runden: 3, gegner: 3, staerke: 1, kunde: -1, op: 1 };
/* Sekunden zwischen Titel und Start der Kapsel */
export const VORLAUF = 3.6;
/* Schwierigkeit. zone: Breite der grünen Zonen; eng: erlaubter Abstand; zappel: wie sehr der Kunde ausweicht; vorfall: Zwischenfälle je Behandlung;
   puls: Sekunden je Herzschlag (0: egal, wann man zugreift); hinweis: Sekunden bis zum Hinweis; flug: Tempo; loch: Weite der Ringe; wechsel: Regelwechsel im Flug; parade: Fingerweite beim Abwehren */
export const STUFEN = [
  { name: 'Praktikum', text: 'Ruhige Kunden, breite Zonen, schnelle Hinweise.', zone: 1, eng: 1.35, zappel: 0.3, vorfall: 2, puls: 0, hinweis: 4, flug: 0.82, loch: 0.5, wechsel: 0, parade: 74, wurf: 1.55 },
  { name: 'Approbiert', text: 'Kunden zappeln und niesen. Enge Zonen, und im Flug wechselt die Regel.', zone: 0.62, eng: 1, zappel: 0.75, vorfall: 4, puls: 0.95, hinweis: 7, flug: 1, loch: 0.42, wechsel: 1, parade: 58, wurf: 1.3 },
  { name: 'Chefarzt', text: 'Schmale Zonen, schneller Puls, kaum Pausen zwischen den Zwischenfällen.', zone: 0.44, eng: 0.76, zappel: 1.2, vorfall: 5, puls: 0.8, hinweis: 12, flug: 1.2, loch: 0.36, wechsel: 2, parade: 48, wurf: 1.08 },
  { name: 'Halbgott', text: 'Alles davon, schneller, und ohne einen einzigen Hinweis.', zone: 0.32, eng: 0.6, zappel: 1.65, vorfall: 7, puls: 0.68, hinweis: 1e9, flug: 1.4, loch: 0.31, wechsel: 3, parade: 40, wurf: 0.9 },
];
/* Jeder weitere Kunde ist etwas schwieriger als der davor */
export const stufeFuer = (st, runde = 1) => { const S = STUFEN[st] || STUFEN[1], k = Math.min(5, Math.max(0, runde - 1)); return { ...S, nr: STUFEN.indexOf(S), zone: S.zone * 0.94 ** k, eng: S.eng * 0.96 ** k, zappel: S.zappel * (1 + 0.1 * k), flug: S.flug * (1 + 0.05 * k), loch: S.loch * 0.97 ** k }; };
/* Große OPs und Ausflüge mit der Kapsel */
export const OPARTEN = { 1: 'Halbes Gesicht', 2: 'Schädel auf', 3: 'Brust auf' }, FLUGORTE = [{ name: 'Darmspiegelung', wo: 'im Dickdarm', hin: 'zum Blinddarm' }, { name: 'Gefäßreise', wo: 'in der Arterie', hin: 'zum Herzen' }, { name: 'Nasenfahrt', wo: 'in der Nase', hin: 'zur Stirnhöhle' }];

/* Jeder Mensch und jeder Computer hat seinen Satin */
export const FARBEN = [
  { name: 'Kirsch', hex: '#D9143F' }, { name: 'Dotter', hex: '#F4AE12' }, { name: 'Kornblume', hex: '#2F62E8' }, { name: 'Pistazie', hex: '#7DB928' },
  { name: 'Flieder', hex: '#9A63E6' }, { name: 'Pfirsich', hex: '#FF7A45' }, { name: 'Petrol', hex: '#0C8E94' }, { name: 'Altrosa', hex: '#EE6FA6' },
];
export const TUCH_OP = '#0E8A6E', TUCH_SCHMINKE = '#8E55D8', TUCH_GALA = '#C40F3C';

/* stimme: Tonhöhe des Gebrabbels */
export const KUNDEN = [
  { name: 'Gundula Knorz', anlass: 'Klassentreffen um acht. Damals hieß sie schon „die Kartoffel“.', haut: '#E8A08A', haut2: '#D27B6E', lippe: '#B5484F', iris: '#5C7A2C', haar: '#5A2E14', stimme: 300,
    form: { schaedel: [0.82, 0.74, 0.86], schaedelY: 0.24, kiefer: [0.78, 0.62, 0.68], kieferY: -0.4, wange: [0.5, -0.26, 0.42, 0.34], kinn: [0, -0.84, 0.44, 0.2], nase: { oben: [0.14, 0.76], spitze: [-0.12, 1.0], r0: 0.09, r1: 0.2, fluegel: 0.13 }, auge: [0.3, 0.13, 0.66, 0.185] } },
  { name: 'Freiherr von Schlupp', anlass: 'Lässt sich malen, in Öl, vier Meter breit.', haut: '#B9A2D8', haut2: '#8F78BE', lippe: '#7A3F86', iris: '#C98A1B', haar: '#E8E2D6', stimme: 105,
    form: { schaedel: [0.7, 0.92, 0.82], schaedelY: 0.42, kiefer: [0.52, 0.72, 0.58], kieferY: -0.5, kinn: [0, -1.06, 0.46, 0.2], wange: [0.38, -0.22, 0.46, 0.22], nase: { oben: [0.24, 0.74], spitze: [-0.24, 1.16], r0: 0.09, r1: 0.19, fluegel: 0.11, hoecker: 0.13 }, auge: [0.28, 0.17, 0.62, 0.19], mundY: -0.56, brauen: 0.12, brauenY: 0.04, ohr: [0.7, 0.04, -0.04, 0.3, 0.18] } },
  { name: 'Tante Wulst', anlass: 'Zweites erstes Date mit demselben Mann. Er hat sie nicht erkannt.', haut: '#93B25A', haut2: '#6B8F3C', lippe: '#7C5A2E', iris: '#E0B012', haar: '#2B2320', stimme: 230,
    form: { schaedel: [0.92, 0.66, 0.84], schaedelY: 0.2, kiefer: [0.9, 0.56, 0.7], kieferY: -0.38, wange: [0.58, -0.3, 0.36, 0.34], kinn: [0, -0.78, 0.5, 0.18], nase: { oben: [0.1, 0.8], spitze: [-0.04, 0.96], r0: 0.08, r1: 0.12, fluegel: 0.09 }, auge: [0.42, 0.24, 0.56, 0.24], mundB: 0.38, schnauze: [0.52, 0.26, 0.28], ohr: [0.96, -0.06, -0.12, 0.17, 0.12] } },
  { name: 'Dr. Runkel', anlass: 'Bewerbungsfoto. Seit elf Jahren dasselbe, seit elf Jahren keine Antwort.', haut: '#D2567F', haut2: '#9C2F63', lippe: '#6E1840', iris: '#3E78B8', haar: '#E07A1F', stimme: 150,
    form: { schaedel: [0.68, 0.8, 0.78], schaedelY: 0.36, spitz: 0.22, kiefer: [0.8, 0.66, 0.74], kieferY: -0.44, wange: [0.54, -0.34, 0.4, 0.34], kinn: [0, -0.92, 0.46, 0.24], nase: { oben: [0.18, 0.76], spitze: [-0.1, 1.04], r0: 0.1, r1: 0.24, fluegel: 0.12 }, auge: [0.27, 0.16, 0.64, 0.17], ohr: [0.86, 0.02, -0.04, 0.34, 0.24] } },
  { name: 'Zacharias Moder', anlass: 'Seine Mutter kommt zu Besuch. Zum ersten Mal seit der Beerdigung.', haut: '#8FB6C2', haut2: '#5F8AA0', lippe: '#4C5F80', iris: '#B8324A', haar: '#1E2A33', stimme: 88,
    form: { schaedel: [0.84, 0.9, 0.9], schaedelY: 0.36, kiefer: [0.5, 0.58, 0.56], kieferY: -0.46, wange: [0.5, -0.04, 0.44, 0.17], kinn: [0, -0.94, 0.42, 0.17], brauen: 0.16, brauenZ: 0.05, nase: { oben: [0.18, 0.8], spitze: [-0.06, 1.0], r0: 0.07, r1: 0.12, fluegel: 0.08, hoecker: 0.1 }, auge: [0.32, 0.1, 0.62, 0.21], hals: 0.32, ohr: [0.78, 0.04, -0.06, 0.24, 0.17] } },
  { name: 'Püppi Grantl', anlass: 'Will in die Zeitung. Diesmal nicht in den Polizeibericht.', haut: '#F0B04A', haut2: '#D98B2B', lippe: '#C2502A', iris: '#2E8C7A', haar: '#8A1F2D', stimme: 340,
    form: { schaedel: [0.66, 0.62, 0.72], schaedelY: 0.3, kiefer: [0.74, 0.78, 0.7], kieferY: -0.46, kinn: [0, -1.04, 0.56, 0.32], wange: [0.44, -0.26, 0.46, 0.28], nase: { oben: [0.18, 0.74], spitze: [0.02, 1.02], r0: 0.08, r1: 0.14, fluegel: 0.1 }, auge: [0.25, 0.2, 0.62, 0.17], mundY: -0.52, ohr: [0.72, 0.1, -0.04, 0.26, 0.18], hals: 0.44 } },
  { name: 'Fenja Filterlos', anlass: 'Zwei Millionen Follower. Keiner hat sie je ohne Filter gesehen. In einer Stunde ist sie live.', haut: '#E98B4E', haut2: '#C9632F', lippe: '#A83A5E', iris: '#4FA3D1', haar: '#F0D9A0', stimme: 280,
    form: { schaedel: [0.78, 0.82, 0.84], schaedelY: 0.34, kiefer: [0.6, 0.6, 0.62], kieferY: -0.44, wange: [0.52, -0.14, 0.44, 0.24], kinn: [0, -0.98, 0.5, 0.16], nase: { oben: [0.16, 0.76], spitze: [-0.1, 0.94], r0: 0.07, r1: 0.11, fluegel: 0.07 }, auge: [0.34, 0.16, 0.6, 0.23], mundB: 0.32, ohr: [0.78, 0.04, -0.06, 0.28, 0.2] } },
];

/* Acht Werkzeuge, acht Gesten. gegen: wofür; tu: der Satz, der unter dem Werkzeug steht; lehre: der Text auf der Titelseite */
export const ZEUG = [
  { id: 'finger', name: 'Finger', gegen: 'Pickel und Warzen', tu: 'Halten. Im grünen Bereich loslassen.', lehre: ['Drücken', 'Pickel halten, im grünen Bereich loslassen. Zu früh, und er wird böse. Zu spät, und du trägst ihn.'] },
  { id: 'wachs', name: 'Wachs', gegen: 'Haare', tu: 'Halten, bis es klebt. Dann mit Schwung abreißen.', lehre: ['Reißen', 'Wachs andrücken, kurz warten, dann ein Ruck. Wer langsam zieht, zieht nur die Haut lang.'] },
  { id: 'botox', name: 'Botox', gegen: 'Falten', tu: 'Die Falte erwischen und halten. Sie weicht aus.', lehre: ['Lähmen', 'Falten haben Angst vor Nadeln und schlängeln sich weg. Stichst du daneben, hängt das halbe Gesicht. Der Kunde kann sich dann aber auch nicht mehr beschweren.'] },
  { id: 'sauger', name: 'Absauger', gegen: 'Doppelkinn, Hamsterbacken, Tränensäcke', tu: 'Ansetzen, halten, im grünen Bereich absetzen.', lehre: ['Absaugen', 'Doppelkinn, Hamsterbacken, Tränensäcke. Rechtzeitig absetzen, sonst kommt etwas mit, das noch gebraucht wird.'] },
  { id: 'filler', name: 'Filler', gegen: 'eingefallene Lippen und Wangen', tu: 'Halten zum Füllen. Im grünen Bereich loslassen.', lehre: ['Aufpolstern', 'Was wir eben abgesaugt haben, kommt jetzt in die Lippen. Geht überall im Gesicht. Wirklich überall. Zu viel platzt.'] },
  { id: 'hammer', name: 'Hammer', gegen: 'krumme Nasen, Segelohren', tu: 'Von der Seite antippen. Länger halten schlägt fester.', lehre: ['Richten', 'Krumme Nase, abstehendes Ohr: von der richtigen Seite zuschlagen, mit der richtigen Kraft. Falls ein Auge rauskommt, geht es von allein wieder rein.'] },
  { id: 'maske', name: 'Maske', gegen: 'Dreck und alles darunter', tu: 'Gesicht einstreichen, trocknen lassen, abziehen.', lehre: ['Facial', 'Einstreichen, trocknen lassen, in einem Stück abziehen. Die obere Schicht war sowieso tot. Solange die Maske sitzt, prallt jeder Wurf ab.'] },
  { id: 'buerste', name: 'Bürste', gegen: 'Zahnbelag', tu: 'Schrubben, bis es weiß ist.', lehre: ['Schrubben', 'Mund auf, hin und her, bis man die Zähne wieder zählen kann. Fehlende gehen aufs Haus.'] },
];
export const WERKZEUG_FUER = { pickel: 0, warze: 0, haar: 1, falte: 2, fett: 3, mangel: 4, knick: 5, dreck: 6, zahn: 7 };
export const KI_NAMEN = ['Dr. Glatt', 'Rosi', 'Dr. Straff', 'Uschi', 'Prakti', 'Dr. Zupf', 'Onkel Bo', 'Prof. Öl'];

/* Praxisdurchsagen, während gearbeitet wird */
export const DURCHSAGEN = [
  'Der Filler ist aus dem Absauger. Wir nennen das Kreislaufwirtschaft.', 'Bitte keine Körperteile im Wartezimmer liegen lassen.', 'Die Narkose macht heute der Praktikant. Mit Musik.', 'Ihr Vorher-Foto wurde absichtlich schlecht ausgeleuchtet.', 'Wer lächeln kann, war noch nicht dran.', 'Unser Chirurg hat ein Zertifikat. Wochenendkurs, aber mit Buffet.',
  'Ehrliche Beratung nur auf Privatrezept.', 'Die Kasse zahlt nicht. Die Kasse lacht.', 'Bitte nicht gegen den Kunden lehnen, er ist noch weich.', 'Gefundene Ohren bitte am Empfang abgeben.', 'Rabattcode FALTE10 gilt nur für die linke Gesichtshälfte.', 'Natürliche Schönheit bieten wir nicht mehr an, die Marge war schlecht.', 'Die Beileidskarten liegen neben den Gutscheinen.', 'Rückgabe nur im Originalgesicht.', 'Unser Hyaluron ist vegan. Der Rest nicht.', 'Falls es riecht: Das ist Wellness.',
];
/* Was unter dem Einwilligungsbogen steht */
export const NEBENWIRKUNGEN = ['Überraschter Blick bis 2031', 'Kann beim Niesen verrutschen', 'Gesichtserkennung ruft die Polizei', 'Leichtes Pfeifen bei Ostwind', 'Der Hund bellt wieder', 'Trauer nur noch schriftlich möglich', 'Selbstwertgefühl in Einzelfällen', 'Ähnlichkeit mit dem Chirurgen', 'Nase zeigt nach Norden', 'Lachen auf eigene Gefahr'];
/* Rechnungsposten: aus den echten Eingriffen, dazu Gebühren, die keiner versteht */
export const PREISE = { pickel: ['Entlüftung, je Stück', 49], warze: ['Warze, mit Abschiedsgespräch', 95], haar: ['Rodung, je Büschel', 120], falte: ['Lebenserfahrung entfernt', 480], fett: ['Fettumzug', 890], mangel: ['Volumen, frisch abgesaugt', 760], knick: ['Physiotherapie mit Hammer', 340], zahn: ['Zahnstein, Fundstücke nicht inbegriffen', 160], dreck: ['Facial „Tote Haut, neues Ich“', 290], platzt: ['Reinigung der Linse', 75], taub: ['Halbseitige Gelassenheit', 410], beule: ['Kreative Zusatzbeule', 220], schlag: ['Schlag ohne medizinischen Grund', 65], op_gut: ['Muskel versetzt, sogar den richtigen', 1250], op_hirn: ['Gedanken umgeräumt', 2400], op_falsch: ['Anatomiekurs am lebenden Objekt', 640], blutung: ['Blutung gestillt, selbst verursacht', 380], stich: ['Stickerei, je Stich', 45], offen: ['Patient offen übergeben', 1], keim: ['Keim, einzeln verabschiedet', 35], privat: ['Privatkeim erschossen, Entschädigung', 900], fund: ['Fundstück, bitte abholen', 60], wand: ['Lackschaden an der Darmwand', 280], kissen: ['Zierkissen, mit Einbau', 3900], herz: ['Neustart', 1990], rippe: ['Rippe, neuwertig', 450], ausrutscher: ['Künstlerische Linienführung', 240], fliege: ['Kammerjäger, freiberuflich', 55], nieser: ['Nieser aus nächster Nähe', 15] };
export const GEBUEHREN = [['Vorher-Foto, unvorteilhaft beleuchtet', 89], ['Nachher-Foto, gleiche Person, besseres Licht', 340], ['Schweigen des Praktikanten', 200], ['Wartezimmerzeitschrift von 1998', 12], ['Mitleidiger Blick der Empfangsdame', 35], ['Zuschlag „Sie haben ja gute Knochen“', 150], ['Umsatzsteuer auf Hoffnung', 119], ['Rat, den Sie nicht wollten', 60], ['Organspende-Kulanz', -40], ['Beruhigungswasser, still', 18], ['Entsorgung des alten Ichs', 77], ['Narkose light', 99]];

/* Was der Kunde dazu sagt */
export const SPRUECHE = {
  perfekt: ['Den hatte ich seit der Konfirmation.', 'Ich spüre nichts. Herrlich.', 'Darf ich den behalten?', 'Riecht nach früher.', 'Der hatte schon einen Namen.', 'Jetzt fühle ich mich leer.'], haar: ['Das war mein Winterfell.', 'Da hing ich dran.', 'Da wohnte jemand drin.'], falte: ['Das war meine Jugend.', 'Ich kann nicht mehr staunen.', 'Die hatte ich von meiner Frau.'], fett: ['War da ein Kiefer drin?', 'Mein Nacken fühlt sich allein.', 'Das war Weihnachten 2019.'], mangel: ['Meine Lippe war vorher ein Bauch?', 'Ich höre mich selbst küssen.', 'Prall. Wie im Sarg.'], knick: ['Ich rieche jetzt geradeaus.', 'Knack ist gut, oder?', 'Es zeigt wieder nach vorn!'], zahn: ['Da ist ja noch einer!', 'Minze. Widerlich.', 'Den Belag hatte ich gegen Zugluft.'],
  frueh: ['Noch nicht!', 'Er war noch nicht so weit.', 'Au. Und umsonst.'], spaet: ['Da kam zu viel mit.', 'Das hing noch an was.', 'Ups ist kein Fachwort.'], platzt: ['Jetzt haben Sie es auch.', 'Mund zu beim Arbeiten.', 'Mahlzeit.'], langsam: ['Schneller! Ich lebe ja noch!', 'Einzeln tut es mehr weh.'], schlag: ['Ich sehe meine Oma. Sie winkt.', 'War das die Narkose?', 'Machen Sie das beruflich?', 'Links wackelt jetzt was.'], taub: ['Mmmpf.', 'Ik fpüre michts.', 'Lächle ich gerade?'], zurueck: ['Nicht zögern!', 'Das zwiebelt.'],
  getroffen: ['Wo kommt das denn her?', 'Das gehört mir nicht.', 'Ist das ansteckend?', 'Das ist von jemand anderem!'], beule: ['Modern.', 'Ist da jemand drin?', 'Kann das so bleiben?'], delle: ['Da passt jetzt ein Ei rein.', 'Brauchte ich das nicht?'], geplatzt: ['Das war das teure.', 'Es läuft mir ins Ohr.'], maske: ['Das war mein Gesicht!', 'Zieht es hier, oder bin ich offen?'], trocken: ['Ich kann nicht mehr blinzeln.'], rutsch: ['Halten Sie still! Nein, ich.', 'Ich zapple nicht, ich lebe.', 'Knapp daneben ist auch in mir.'], schoen: ['Bin das ich?', 'Meine Mutter wird mich nicht erkennen. Gut.', 'So will ich beerdigt werden.'],
};
export const RANG = ['bekommt die Chefarztstelle', 'darf weiter spritzen', 'nur noch unter Aufsicht', 'wechselt in die Tierkosmetik', 'schreibt jetzt Ratgeber', 'hat ein Attest', 'Zulassung in der Post verloren', 'war nie hier'];
