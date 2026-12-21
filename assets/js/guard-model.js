/* ==========================================================================
   Nanulak — warstwa 3 strażnika: model rozpoznający szkice w przeglądarce
   DoodleNet (ml5, MIT), 345 kategorii z Quick, Draw!, 2,2 MB.
   Działa w całości lokalnie, nic nie jest wysyłane.

   Ładowany leniwie (dopiero gdy ktoś zaczyna rysować), więc telefony
   i tablety pionowo, gdzie nie ma rysowania, nigdy go nie pobierają.

   Model nie zna „brzydkich” kategorii, więc pytamy go odwrotnie: do czego
   jest podobna sylwetka? Jeśli z dużą pewnością wygląda jak podłużny
   przedmiot lub napis, odrzucamy. Wszystko inne przepuszczamy, żeby nie
   karać dziwnych, ale niewinnych misiów dzieci.
   ========================================================================== */
(() => {
  "use strict";

  const BASE = "assets/";
  const SCRIPTS = [
    "vendor/tfjs/tf-core.min.js",
    "vendor/tfjs/tf-backend-cpu.min.js",
    "vendor/tfjs/tf-layers.min.js",
  ];

  // Sylwetki, które w konturze wokół buzi nie mają prawa się pojawić.
  // Podłużne, falliczne kształty i „napisy”. Lista celowo wąska.
  const SUSPICIOUS = new Set([
    "banana", "carrot", "hot_dog", "asparagus", "mushroom", "lollipop", "popsicle",
    "candle", "rocket", "syringe", "baseball_bat", "flashlight", "hockey_stick",
    "microphone", "toothbrush", "lipstick", "marker", "crayon", "pencil",
    "paintbrush", "screwdriver", "drill", "sword", "dumbbell", "bottlecap",
    "wine_bottle", "peanut", "squiggle", "zigzag", "line", "snake",
    "underwear", "bandage", "eyeglasses",
  ]);
  const THRESHOLD = 0.75; // pewność top-1, od której odrzucamy (tylko wysoka pewność)

  let ready = null;
  let labels = [];
  let model = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = BASE + src;
      s.async = false;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Nie udało się wczytać " + src));
      document.head.appendChild(s);
    });
  }

  function load() {
    if (ready) return ready;
    ready = (async () => {
      for (const src of SCRIPTS) await loadScript(src);
      await window.tf.setBackend("cpu");
      const [m, txt] = await Promise.all([
        window.tf.loadLayersModel(BASE + "models/doodlenet/model.json"),
        fetch(BASE + "models/doodlenet/class_names.txt").then((r) => r.text()),
      ]);
      model = m;
      labels = txt.split("\n").map((l) => l.trim()).filter(Boolean);
      return true;
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }

  /** Rysunek (canvas: kolorowy kontur + buzia, tło przezroczyste lub białe)
      → tensor 28×28 w formacie Quick, Draw!: białe linie na czarnym tle,
      przycięte do obrysu, wyśrodkowane, z marginesem i pogrubione do ~2 px. */
  function toInput(source) {
    const S = source.width;
    const { data } = source.getContext("2d").getImageData(0, 0, S, S);

    // 1. maska tuszu (każdy kryjący, nie-biały piksel) + jej obrys
    const mask = new ImageData(S, S);
    let x0 = S, y0 = S, x1 = -1, y1 = -1;
    for (let i = 0, n = S * S; i < n; i++) {
      const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const ink = a > 60 && lum < 235;
      const v = ink ? 255 : 0;
      mask.data[i * 4] = mask.data[i * 4 + 1] = mask.data[i * 4 + 2] = v;
      mask.data[i * 4 + 3] = 255;
      if (ink) {
        const x = i % S, y = (i / S) | 0;
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (x1 <= x0 || y1 <= y0) return null;
    const m = document.createElement("canvas");
    m.width = m.height = S;
    m.getContext("2d").putImageData(mask, 0, 0);

    // 2. przycięcie do kwadratu wokół tuszu, 64×64
    const box = Math.max(x1 - x0, y1 - y0);
    const side = box * 1.2;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const mid = document.createElement("canvas");
    mid.width = mid.height = 64;
    const mc = mid.getContext("2d");
    mc.fillStyle = "#000";
    mc.fillRect(0, 0, 64, 64);
    mc.drawImage(m, cx - side / 2, cy - side / 2, side, side, 0, 0, 64, 64);

    // 3. pogrubienie linii (dylatacja), jak w danych treningowych
    const thick = document.createElement("canvas");
    thick.width = thick.height = 64;
    const tc = thick.getContext("2d");
    tc.globalCompositeOperation = "lighter";
    for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) tc.drawImage(mid, dx, dy);

    // 4. 28×28
    const small = document.createElement("canvas");
    small.width = small.height = 28;
    const sc = small.getContext("2d");
    sc.imageSmoothingQuality = "high";
    sc.drawImage(thick, 0, 0, 28, 28);

    const tf = window.tf;
    return tf.tidy(() =>
      tf.reshape(tf.div(tf.cast(tf.browser.fromPixels(small, 1), "float32"), 255), [1, 28, 28, 1])
    );
  }

  async function classify(source, k = 5) {
    await load();
    const input = toInput(source);
    if (!input) return [];
    const probs = await model.predict(input).data();
    input.dispose();
    return Array.from(probs)
      .map((p, i) => ({ label: labels[i], p }))
      .sort((a, b) => b.p - a.p)
      .slice(0, k);
  }

  /** { ok, top } — ok=false, gdy sylwetka z dużą pewnością jest „podejrzana” */
  async function check(source) {
    const top = await classify(source);
    const first = top[0];
    const ok = !(first && SUSPICIOUS.has(first.label) && first.p >= THRESHOLD);
    return { ok, top };
  }

  window.NanulakModel = { load, classify, check };
})();
