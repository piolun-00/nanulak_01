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

module.exports = {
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
