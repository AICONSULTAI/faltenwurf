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

/* gewohnheit: welche Makel dieser Gast schon mitbringt (Gewichte). stimme: Tonhöhe des Gebrabbels */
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
];
