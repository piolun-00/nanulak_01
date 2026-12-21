// Rysunki z prawdziwych zgłoszeń Radka, odtworzone ze zrzutów ekranu.
// Współrzędne w pikselach zrzutu; norm() przelicza je na płótno 0–1.
const canvas = { x: 88, y: 202, size: 892 };
const norm = (pts) => pts.map(([x, y]) => [(x - canvas.x) / canvas.size, (y - canvas.y) / canvas.size]);

const circle = (cx, cy, r, n = 16, a0 = 0) =>
  Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + (i / n) * Math.PI * 2), cy + r * Math.sin(a0 + (i / n) * Math.PI * 2)]);

module.exports = {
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
