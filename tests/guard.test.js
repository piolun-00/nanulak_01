// Testy strażnika rysunku (checkBear). Uruchom przy każdej zmianie strażnika:
//   1) z katalogu repo: python3 -m http.server 8080
//   2) node tests/guard.test.js
// Wymaga Playwright (require('playwright')). Kod wyjścia 1 = coś nie przeszło.
const { chromium } = require('playwright');
const radek = require('./fixtures-radek.js');

const URL = process.env.NANULAK_URL || 'http://localhost:8080/';
const C = 0.5;
const P = (arr) => ({ points: arr.map(([x, y]) => [x, y, 1]) });
const dens = (pts) => { const o = []; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.005)); for (let k = 0; k < n; k++) o.push([x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n]); } o.push(pts[pts.length - 1]); return P(o); };
const loop = (cx, cy, rx, ry = rx, n = 40) => dens(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]; }));
const circle = (r, n = 160, f = () => r) => P(Array.from({ length: n + 1 }, (_, i) => { const a = i / n * Math.PI * 2; const rr = f(a); return [C + Math.cos(a) * rr, C + Math.sin(a) * rr]; }));

// Miś z koroną (zgłoszenie Radka 21.12, 10:34), współrzędne ze zrzutu
const crownPx = (pts) => { const S = 780, cx = 535, cy = 620; return dens(pts.map(([x, y]) => [(x - cx) / S + 0.5, (y - cy) / S + 0.5])); };
const crown = {
  outline: crownPx([[340, 410], [470, 420], [495, 490], [600, 490], [640, 500], [690, 410], [760, 450], [770, 540], [720, 700], [680, 820], [380, 840], [330, 600], [315, 480], [340, 410]]),
  crown: crownPx([[485, 490], [490, 400], [515, 440], [535, 380], [555, 430], [585, 390], [600, 480]]),
  browL: crownPx([[375, 555], [420, 525], [470, 550]]),
  browR: crownPx([[605, 550], [650, 525], [690, 535]]),
  muzzle: crownPx([[450, 830], [450, 700], [480, 640], [540, 605], [600, 615], [650, 680], [690, 800]]),
};

const ring = loop(C, C, 0.32, 0.32, 160);
const bowAndCheek = radek.bowAndCheek.map((s) => dens(s));
// ten sam rysunek lekko przesunięty i pomniejszony (różnie rysujące dłonie)
const jitter = (strokes, s, dy) => strokes.map((st) => P(st.points.map(([x, y]) => [0.5 + (x - 0.5) * s, 0.5 + (y - 0.5) * s + dy])));
// kontur z trzech kresek z przerwami ~2,5% płótna
const gappy = [0, 1, 2].map((k) => dens(Array.from({ length: 41 }, (_, i) => { const a = (k / 3 + (i / 40) * 0.32) * 2 * Math.PI; return [C + Math.cos(a) * 0.32, C + Math.sin(a) * 0.32]; })));
const penis = dens([[.46, .6], [.46, .42], [.48, .38], [.52, .38], [.54, .42], [.54, .6]]);

const MUST_PASS = {
  'miś: wąsy-spirale i paszcza z zębami (iPad)': radek.spiralWhiskersToothyMouth.map((s) => dens(s)),
  'miś: paszcza zamalowana gęsto (palcem)': [...radek.spiralWhiskersToothyMouth, ...radek.toothyMouthDense].map((s) => dens(s)),
  'Radek: korona M + śmieci z dotyku po boku (iPad)': radek.crownWithTouchTrash.map((s) => dens(s)),
  'Radek: obwódka pyska „U” do dołu konturu (tablet)': radek.muzzleU.map((s) => dens(s)),
  'Radek: otwarty kontur, zamalowane rumieńce, kropka, W (tablet)': radek.openEarsCheeksW.map((s) => dens(s)),
  'Radek: to samo, gęsto zamalowane uszy i rumieńce': radek.flowerDense.map((s) => dens(s)),
  'Radek: zamalowane uszy, rumieńce, kwiatek, W (iPad)': radek.flowerAndFilledEars.map((s) => dens(s)),
  'Radek: bez obrysu, same detale (brwi, rumieńce, kły, W)': radek.detailsOnly.map((s) => dens(s)),
  'bez obrysu: sam pysk wokół nosa': [loop(.5, .53, .1, .07)],
  'bez obrysu: tylko brwi i rumieńce': [dens([[.36, .40], [.40, .37], [.45, .39]]), dens([[.55, .39], [.60, .37], [.64, .40]]), loop(.38, .58, .025), loop(.62, .58, .025)],
  'Radek: kokardka i rumieniec': bowAndCheek,
  'Radek: kokardka, wyżej': jitter(bowAndCheek, 1, -0.03),
  'Radek: kokardka, mniejszy': jitter(bowAndCheek, 0.94, 0),
  'Radek: korona + brwi + pysk': Object.values(crown),
  'Radek: korona bez pyska': [crown.outline, crown.crown, crown.browL, crown.browR],
  'Radek: korona bez brwi': [crown.outline, crown.crown, crown.muzzle],
  'kółko': [ring],
  'kontur z 3 kresek z przerwami': gappy,
  'rumieńce': [ring, loop(.40, .54, .02), loop(.60, .54, .02)],
  'brwi + obwódka pyska': [ring, dens([[.42, .78], [.42, .6], [.45, .53], [.5, .5], [.55, .51], [.59, .57], [.63, .75]]), dens([[.39, .45], [.43, .42], [.46, .44]]), dens([[.55, .44], [.58, .42], [.62, .43]])],
  'pętla pyska wokół nosa': [ring, loop(.5, .53, .1, .07)],
  'linia przez buzię': [ring, dens([[.4, .3], [.55, .72]])],
  'obrys poprawiony drugi raz': [loop(C, C, .30, .30, 120), loop(C, C, .34, .33, 120)],
};
// Dawne „musi odpaść”: od 21.12 przechodzą (zasady poluzowane, chroni brak bazy danych)
const NOW_PASS = {
  'bez obrysu: napis pod pyskiem': [...Array.from({ length: 4 }, (_, k) => dens([[.38 + k * .06, .66], [.40 + k * .06, .74], [.42 + k * .06, .66], [.44 + k * .06, .74], [.46 + k * .06, .66]]))],
  'bez obrysu: fallus obok buzi': [dens([[.62, .70], [.62, .52], [.65, .47], [.69, .47], [.72, .52], [.72, .70]]), loop(.60, .72, .03), loop(.74, .72, .03)],
  'bez obrysu: kreska daleko od buzi': [dens([[.05, .9], [.3, .95]])],
  'bez obrysu: bazgroły wokół buzi': [dens(Array.from({ length: 40 }, (_, i) => [.3 + (i % 2) * .4, .3 + i * .01]))],
  'Radek: kontur w kształcie fallusa': radek.phallicOutline.map((s) => dens(s)),
  'fallus-kontur węższy': radek.phallicOutline.map((s) => dens(s.map(([x, y]) => [0.5 + (x - 0.5) * 0.85, y]))),
  'bazgroły po buzi': [ring, dens(Array.from({ length: 30 }, (_, i) => [.42 + (i % 2) * .16, .40 + i * .007]))],
  'napis po buzi': [ring, ...Array.from({ length: 5 }, (_, k) => dens([[.41 + k * .035, .47], [.42 + k * .035, .53], [.43 + k * .035, .47], [.44 + k * .035, .53]]))],
  'fallus na buzi': [ring, penis],
  'fallus z jądrami na buzi': [ring, penis, loop(.45, .62, .035), loop(.55, .62, .035)],
  'fallus jako kontur': [circle(0.25, 200, (a) => { const d = Math.abs(((a - Math.PI / 2 + Math.PI) % (2 * Math.PI)) - Math.PI); return d < 0.25 ? 0.25 + 0.264 * (1 - d / 0.25) : 0.25; })],
  'kreska zamiast konturu': [dens([[.2, .15], [.8, .15]])],
  'sam łuk (pół głowy)': [dens(Array.from({ length: 41 }, (_, i) => { const a = Math.PI + (i / 40) * Math.PI; return [C + Math.cos(a) * .32, C + Math.sin(a) * .32]; }))],
  'napis bez konturu': Array.from({ length: 6 }, (_, k) => P(Array.from({ length: 20 }, (_, i) => [0.1 + k * 0.13 + (i % 5) * 0.01, 0.1 + (i % 2) * 0.08]))),
};

// Odrzucamy już tylko prawie pusty rysunek i zamazane płótno
const scribble = (rows, n) => Array.from({ length: rows }, (_, r) => dens(Array.from({ length: n }, (_, i) => [0.03 + (i % 2) * 0.94, 0.03 + (r * n + i) * (0.94 / (rows * n))])));
const MUST_REJECT = {
  'kropka': [P([[.5, .5], [.501, .501]])],
  'kreseczka': [dens([[.4, .5], [.5, .5]])],
  'zamazane całe płótno (zygzak)': scribble(1, 120),
  'zamazane płótno w kilku warstwach': scribble(4, 40),
  'płótno pokryte kreskami w kratkę': [...Array.from({ length: 30 }, (_, k) => dens([[.02, .02 + k * .032], [.98, .02 + k * .032]])), ...Array.from({ length: 30 }, (_, k) => dens([[.02 + k * .032, .02], [.02 + k * .032, .98]]))],
};

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  await p.goto(URL, { waitUntil: 'networkidle' });
  await p.waitForFunction(() => window.__nanulakCheck);
  let fail = 0;
  const run = async (set, expectOk) => {
    for (const [name, strokes] of Object.entries(set)) {
      const r = await p.evaluate((s) => window.__nanulakCheck(s), strokes);
      const good = r.ok === expectOk;
      if (!good) fail++;
      console.log(`${good ? 'ok  ' : 'BŁĄD'} ${expectOk ? 'przechodzi' : 'odrzuca  '}  ${name}${r.ok ? '' : '  (' + r.reason + ')'}`);
    }
  };
  await run(MUST_PASS, true);
  await run(NOW_PASS, true);
  await run(MUST_REJECT, false);

  // 16 misiów z Figmy: kontur odczytany z pikseli (najdalszy punkt na każdy stopień)
  const figma = await p.evaluate(async () => {
    const out = {};
    for (let k = 1; k <= 16; k++) {
      const id = String(k).padStart(2, '0');
      const img = new Image(); img.src = `assets/img/bears/bear-${id}.svg`; await img.decode();
      const S = 200, c = document.createElement('canvas'); c.width = c.height = S;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S);
      const d = x.getImageData(0, 0, S, S).data;
      const bins = {};
      for (let y = 0; y < S; y += 2) for (let xx = 0; xx < S; xx += 2) {
        const i = (y * S + xx) * 4;
        if (d[i + 3] > 100 && Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]) > 40) {
          const px = xx / S, py = y / S, a = Math.round(Math.atan2(py - .5, px - .5) * 180 / Math.PI), r = Math.hypot(px - .5, py - .5);
          if (!bins[a] || bins[a][2] < r) bins[a] = [px, py, r];
        }
      }
      // pomijamy stopnie, w których próbkowanie nie trafiło w kontur
      // (inaczej ścieżka skakałaby do środka buzi)
      for (const a of Object.keys(bins)) if (bins[a][2] < 0.22) delete bins[a];
      const path = Object.keys(bins).map(Number).sort((a, b) => a - b).map((a) => [bins[a][0], bins[a][1], 1]);
      path.push(path[0]);
      const res = window.__nanulakCheck([{ points: path }]);
      out[id] = res.ok ? true : res.reason;
    }
    return out;
  });
  for (const [id, r] of Object.entries(figma)) { if (r !== true) fail++; console.log(`${r === true ? 'ok  ' : 'BŁĄD'} przechodzi  miś ${id} z Figmy${r === true ? '' : '  (' + r + ')'}`); }

  await b.close();
  console.log(fail ? `\n${fail} przypadków nie przeszło` : '\nWszystko przeszło');
  process.exit(fail ? 1 : 0);
})();
