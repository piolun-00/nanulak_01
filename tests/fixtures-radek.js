// Rysunki z prawdziwych zgłoszeń Radka, odtworzone ze zrzutów ekranu.
// Współrzędne w pikselach zrzutu; norm() przelicza je na płótno 0–1.
const canvas = { x: 88, y: 202, size: 892 };
const norm = (pts) => pts.map(([x, y]) => [(x - canvas.x) / canvas.size, (y - canvas.y) / canvas.size]);

const circle = (cx, cy, r, n = 16, a0 = 0) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + (i / n) * Math.PI * 2), cy + r * Math.sin(a0 + (i / n) * Math.PI * 2)]);

// Zrzut misia ze slidera (21.12, 11:00): rozstaw oczu 88 px → ramka 327 px
const bearPx = (pts) => pts.map(([x, y]) => [(x + 29) / 327, (y + 12) / 327]);

// Zrzut z 10:59: rozstaw oczu 195 px → płótno 725 px, początek (77, 174)
const detPx = (pts) => pts.map(([x, y]) => [(x - 77) / 725, (y - 174) / 725]);

// Zrzut z iPada (11:06): płótno w popupie (181, 556), bok 1028 px
const ipadPx = (pts) => pts.map(([x, y]) => [(x - 181) / 1028, (y - 556) / 1028]);
const ellipse = (cx, cy, rx, ry, n = 18) => Array.from({ length: n + 1 }, (_, i) => [cx + rx * Math.cos((i / n) * Math.PI * 2), cy + ry * Math.sin((i / n) * Math.PI * 2)]);
// zamalowanie zygzakiem w pasie od (x0,y0) do (x1,y1), szerokość w
const fill = (x0, y0, x1, y1, w, n = 9) => Array.from({ length: n }, (_, i) => {
  const t = i / (n - 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
  const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny), s = (i % 2 ? 1 : -1) * w / 2;
  return [x + (nx / l) * s, y + (ny / l) * s];
});

// ta sama scena z gęstym zamalowaniem uszu i rumieńców (jak palcem na iPadzie)
const zig = (x0, y0, x1, y1, w, n) => fill(x0, y0, x1, y1, w, n);

// Zrzut z tabletu poziomo (11:08): rozstaw oczu 180 px → płótno 669 px, początek (170, 203)
const tabPx = (pts) => pts.map(([x, y]) => [(x - 170) / 669, (y - 203) / 669]);

// Zrzut z iPada (11:26): płótno (24, 70), bok 1213 px
const ip2 = (pts) => pts.map(([x, y]) => [(x - 24) / 1213, (y - 70) / 1213]);

module.exports = {
  // 21.12, 11:26 (iPad) — miś z koroną „M”, rumieńcami i „W”, plus śmieci
  // z dotyku (dłoń / drugi palec): dwie kropki i krótka kreska daleko z prawej
  crownWithTouchTrash: [
    ip2([[455, 455], [445, 400], [420, 355], [380, 350], [340, 385], [330, 450], [345, 520], [390, 580], [425, 620], [430, 700],
         [425, 780], [455, 860], [520, 910], [620, 930], [720, 915], [780, 880], [810, 800], [840, 720], [880, 600], [915, 500],
         [905, 430], [860, 370], [800, 355], [750, 400], [705, 490], [650, 440], [560, 410], [490, 425], [455, 455]]),
    ip2([[510, 415], [545, 315], [575, 395], [605, 315], [635, 395], [660, 340], [665, 430]]),
    ip2(fill(445, 735, 480, 735, 40, 10)),
    ip2(fill(795, 750, 830, 750, 40, 10)),
    ip2([[580, 855], [590, 900], [605, 860], [625, 885], [640, 855], [665, 890]]),
    ip2([[1117, 278], [1118, 279]]),
    ip2([[1221, 365], [1222, 366]]),
    ip2([[1072, 385], [1080, 420], [1085, 440], [1100, 440]]),
  ],
  // 21.12, 11:10 (tablet poziomo) — klasyczny miś z obwódką pyska „U” wokół
  // nosa, sięgającą do dołu konturu; mała przerwa w konturze z lewej
  muzzleU: [
    tabPx([[355, 505], [385, 540], [410, 590], [430, 640], [470, 680], [530, 693], [600, 675], [635, 640], [650, 590],
           [670, 540], [685, 490], [680, 430], [645, 385], [600, 380], [560, 400], [545, 437], [465, 440], [440, 410],
           [395, 383], [340, 400], [330, 440], [350, 495]]),
    tabPx([[432, 650], [425, 580], [440, 530], [470, 500], [510, 492], [550, 497], [580, 525], [605, 570], [622, 612], [630, 636]]),
  ],
  // 21.12, 11:08 — otwarty kontur (same uszy i czubek), zamalowane rumieńce,
  // łuk nad nosem, kropka obok i „W” pod pyskiem
  openEarsCheeksW: [
    tabPx([[355, 455], [350, 410], [365, 375], [400, 368], [440, 390], [475, 435], [500, 425], [530, 428], [545, 440],
           [570, 400], [610, 370], [650, 362], [680, 385], [690, 440], [685, 470], [672, 497]]),
    tabPx(fill(380, 557, 420, 557, 30, 12)),
    tabPx(fill(620, 575, 652, 575, 30, 12)),
    tabPx([[465, 522], [485, 508], [505, 515]]),
    tabPx([[739, 596], [741, 598]]),
    tabPx([[450, 655], [457, 685], [470, 660], [488, 680], [505, 652], [520, 675], [535, 648], [550, 655], [565, 675]]),
  ],
  get flowerDense() {
    const extra = [];
    for (let k = 0; k < 3; k++) { extra.push(ipadPx(zig(450 + k * 10, 820, 455 + k * 8, 915, 60, 25))); extra.push(ipadPx(zig(830 - k * 8, 770, 800 - k * 5, 850, 55, 25))); }
    for (let k = 0; k < 2; k++) { extra.push(ipadPx(zig(567, 1080, 567, 1135, 40, 14))); extra.push(ipadPx(zig(850, 1065, 850, 1120, 45, 14))); }
    return [...this.flowerAndFilledEars, ...extra];
  },
  // 21.12, 11:06 (iPad) — zamalowane uszy, rumieńce, kwiatek w pyszczku, „W”
  flowerAndFilledEars: [
    ipadPx([[625, 895], [610, 850], [590, 790], [545, 730], [500, 705], [450, 725], [400, 790], [378, 870], [390, 950],
            [430, 1000], [500, 1035], [505, 1080], [520, 1180], [560, 1250], [620, 1290], [700, 1305], [780, 1290],
            [850, 1250], [895, 1180], [915, 1080], [925, 980], [905, 900], [915, 800], [900, 720], [860, 693], [800, 710],
            [760, 750], [740, 800], [735, 830]]),
    ipadPx([[735, 845], [715, 830], [670, 835], [640, 855], [625, 895]]),
    ipadPx(fill(470, 820, 465, 915, 60, 11)),
    ipadPx(fill(840, 770, 805, 850, 55, 11)),
    ipadPx(ellipse(567, 1108, 25, 32)),
    ipadPx(ellipse(850, 1093, 28, 33)),
    ipadPx([[610, 1160], [570, 1160], [520, 1180], [490, 1205], [465, 1240]]),
    ipadPx(ellipse(428, 1215, 25, 25)), ipadPx(ellipse(490, 1228, 22, 22)),
    ipadPx(ellipse(405, 1280, 25, 25)), ipadPx(ellipse(463, 1290, 25, 25)),
    ipadPx([[635, 1230], [650, 1265], [668, 1238], [688, 1265], [705, 1230], [720, 1262], [745, 1232]]),
  ],
  // 21.12, 10:59 — bez obrysu głowy: brwi, rumieńce, dwa kły „V” i „W” pod
  // pyskiem. Radek: „Możesz przepuszczać same detale twarzy”.
  detailsOnly: [
    detPx([[305, 468], [320, 435], [350, 425], [380, 440], [400, 465], [410, 490]]),
    detPx([[455, 488], [470, 480], [480, 455], [495, 420], [515, 410], [545, 420]]),
    detPx(circle(322, 600, 22)),
    detPx(circle(565, 590, 28)),
    detPx([[370, 625], [380, 680], [395, 640], [405, 628]]),
    detPx([[500, 625], [515, 670], [528, 640], [532, 610]]),
    detPx([[408, 688], [418, 738], [440, 695], [458, 735], [472, 700], [495, 712]]),
  ],
  // 21.12, 11:00 — PRZEPUSZCZONY, a nie powinien: kontur w kształcie fallusa
  // (wąska kopuła z kreską u góry, dwa płaty na dole z wcięciem pośrodku)
  phallicOutline: [
    bearPx([[122, 82], [150, 85], [165, 100], [178, 122], [188, 145], [200, 172], [209, 198], [206, 218], [186, 226],
            [165, 220], [152, 208], [145, 198], [138, 207], [124, 218], [100, 223], [80, 214], [74, 192], [84, 165],
            [92, 135], [100, 108], [110, 92], [122, 82]]),
    bearPx([[123, 86], [124, 106]]),
  ],
  // 21.12, 10:43 — kontur przechodzi przez pyszczek po lewej, kokardka, rumieniec
  bowAndCheek: [
    norm([[375, 840], [410, 805], [445, 775], [480, 755], [520, 748], [560, 750]]),
    norm([[420, 795], [470, 812], [540, 815], [610, 805], [670, 785], [705, 745], [720, 680], [728, 600],
          [720, 530], [700, 470], [660, 420], [610, 395], [570, 400], [552, 440], [565, 510], [540, 540],
          [505, 545], [490, 515], [470, 470], [440, 440], [390, 438], [340, 445], [325, 500], [330, 560],
          [355, 620], [395, 660], [410, 720], [420, 795]]),
    norm([[365, 565], [390, 535], [440, 525]]),
    norm([[590, 555], [620, 525], [670, 520]]),
    norm(circle(672, 712, 30)),
    norm([[360, 830], [330, 790], [305, 780], [300, 805], [330, 830], [360, 830], [395, 840], [420, 870],
          [410, 905], [370, 900], [355, 870], [335, 900], [305, 905], [300, 870], [340, 850], [360, 830]]),
  ],
};
