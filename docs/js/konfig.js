/* Alles, was man am Spiel drehen kann: Kunden, Werkzeuge, Farben, Zeiten, Sprüche */
export const PROTO = 1, MAX_SPIELER = 8;
export const ZEITEN = { ansage: 5.5, behandlung: 80, feierabend: 10, schminke: 40, enthuellung: 3.4, urteil: 22, ergebnis: 9 };
export const CFG = { runden: 3, gegner: 3, staerke: 1, kunde: -1 };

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
export const KI_NAMEN = ['Dr. Glatt', 'Schwester Rosi', 'Prof. Straff', 'Salon Uschi', 'Der Praktikant', 'Frau Doktor Zupf', 'Meister Lack', 'Onkel Botox'];

/* Praxisdurchsagen, während gearbeitet wird */
export const DURCHSAGEN = [
  'Der Filler ist aus dem Absauger. Wir nennen das Kreislaufwirtschaft.', 'Bitte keine Körperteile im Wartezimmer liegen lassen.', 'Die Narkose macht heute der Praktikant. Mit Musik.', 'Ihr Vorher-Foto wurde absichtlich schlecht ausgeleuchtet.', 'Wer lächeln kann, war noch nicht dran.', 'Unser Chirurg hat ein Zertifikat. Wochenendkurs, aber mit Buffet.',
  'Ehrliche Beratung nur auf Privatrezept.', 'Die Kasse zahlt nicht. Die Kasse lacht.', 'Bitte nicht gegen den Kunden lehnen, er ist noch weich.', 'Gefundene Ohren bitte am Empfang abgeben.', 'Rabattcode FALTE10 gilt nur für die linke Gesichtshälfte.', 'Natürliche Schönheit bieten wir nicht mehr an, die Marge war schlecht.', 'Die Beileidskarten liegen neben den Gutscheinen.', 'Rückgabe nur im Originalgesicht.', 'Unser Hyaluron ist vegan. Der Rest nicht.', 'Falls es riecht: Das ist Wellness.',
];
/* Was unter dem Einwilligungsbogen steht */
export const NEBENWIRKUNGEN = ['Überraschter Blick bis 2031', 'Kann beim Niesen verrutschen', 'Gesichtserkennung ruft die Polizei', 'Leichtes Pfeifen bei Ostwind', 'Der Hund bellt wieder', 'Trauer nur noch schriftlich möglich', 'Selbstwertgefühl in Einzelfällen', 'Ähnlichkeit mit dem Chirurgen', 'Nase zeigt nach Norden', 'Lachen auf eigene Gefahr'];
/* Rechnungsposten: aus den echten Eingriffen, dazu Gebühren, die keiner versteht */
export const PREISE = { pickel: ['Entlüftung, je Stück', 49], warze: ['Warze, mit Abschiedsgespräch', 95], haar: ['Rodung, je Büschel', 120], falte: ['Lebenserfahrung entfernt', 480], fett: ['Fettumzug', 890], mangel: ['Volumen, frisch abgesaugt', 760], knick: ['Physiotherapie mit Hammer', 340], zahn: ['Zahnstein, Fundstücke nicht inbegriffen', 160], dreck: ['Facial „Tote Haut, neues Ich“', 290], platzt: ['Reinigung der Linse', 75], taub: ['Halbseitige Gelassenheit', 410], beule: ['Kreative Zusatzbeule', 220], schlag: ['Schlag ohne medizinischen Grund', 65] };
export const GEBUEHREN = [['Vorher-Foto, unvorteilhaft beleuchtet', 89], ['Nachher-Foto, gleiche Person, besseres Licht', 340], ['Schweigen des Praktikanten', 200], ['Wartezimmerzeitschrift von 1998', 12], ['Mitleidiger Blick der Empfangsdame', 35], ['Zuschlag „Sie haben ja gute Knochen“', 150], ['Umsatzsteuer auf Hoffnung', 119], ['Rat, den Sie nicht wollten', 60], ['Organspende-Kulanz', -40], ['Beruhigungswasser, still', 18], ['Entsorgung des alten Ichs', 77], ['Narkose light', 99]];
