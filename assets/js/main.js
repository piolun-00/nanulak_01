/* Nanulak — Pomysł, projekt i wdrożenie: Maja Bielawska oraz Radosław Prośniak [2026 Blürbstudio] */
/* ==========================================================================
   Nanulak — zaślepka
   1. Status otwarte/zamknięte (pon.–pt. 7:00–17:30, czas Warszawy, bez świąt)
   2. Rysowanie misia (desktop myszą, tablet poziomo palcem)
   3. Strażnik rysunku: odrzuca to, co nie jest konturem misia
   4. Zapis własnych misiów tylko w pamięci przeglądarki (localStorage)
   5. Slider: sam się przesuwa, w pętli, w losowej kolejności; da się go przeciągnąć
   ========================================================================== */
(() => {
  "use strict";

  /* --- 1. Status --------------------------------------------------------- */
  const status = document.querySelector("[data-status]");
  // Godziny i dni otwarcia liczymy zawsze w czasie Warszawy,
  // niezależnie od strefy czasowej odwiedzającego.
  const OPEN_FROM = 7 * 60, OPEN_TO = 17 * 60 + 30;

  function warsawNow(date = new Date()) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw", year: "numeric", month: "numeric", day: "numeric",
      weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(date);
    const get = (t) => parts.find((p) => p.type === t)?.value;
    return {
      y: Number(get("year")), m: Number(get("month")), d: Number(get("day")),
      weekday: get("weekday"), minutes: Number(get("hour")) * 60 + Number(get("minute")),
    };
  }

  // Niedziela Wielkanocna (algorytm Meeusa/Jonesa/Butchera, kalendarz gregoriański)
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return Date.UTC(y, month - 1, day);
  }

  // Dni wolne od pracy w Polsce (ustawa o dniach wolnych od pracy)
  function polishHolidays(y) {
    const key = (t) => new Date(t).toISOString().slice(0, 10);
    const fixed = (m, d) => key(Date.UTC(y, m - 1, d));
    const e = easter(y), DAY = 86400000;
    const list = [
      fixed(1, 1),            // Nowy Rok
      fixed(1, 6),            // Trzech Króli
      key(e),                 // Wielkanoc
      key(e + DAY),           // Poniedziałek Wielkanocny
      fixed(5, 1),            // Święto Pracy
      fixed(5, 3),            // Święto Konstytucji 3 Maja
      key(e + 49 * DAY),      // Zielone Świątki
      key(e + 60 * DAY),      // Boże Ciało
      fixed(8, 15),           // Wniebowzięcie NMP
      fixed(11, 1),           // Wszystkich Świętych
      fixed(11, 11),          // Święto Niepodległości
      fixed(12, 25),          // Boże Narodzenie
      fixed(12, 26),          // drugi dzień świąt
    ];
    if (y >= 2025) list.push(fixed(12, 24)); // Wigilia, wolna od 2025
    return new Set(list);
  }

  function isOpen(date = new Date()) {
    const now = warsawNow(date);
    if (now.weekday === "Sat" || now.weekday === "Sun") return false;
    const today = `${now.y}-${String(now.m).padStart(2, "0")}-${String(now.d).padStart(2, "0")}`;
    if (polishHolidays(now.y).has(today)) return false;
    return now.minutes >= OPEN_FROM && now.minutes < OPEN_TO;
  }

  function updateStatus() {
    if (!status) return;
    const open = isOpen();
    status.classList.toggle("status--open", open);
    status.classList.toggle("status--closed", !open);
    status.querySelector(".status__text").textContent = open ? "Jesteśmy otwarci" : "Jesteśmy zamknięci";
  }
  window.__nanulakIsOpen = isOpen;
  updateStatus();
  setInterval(updateStatus, 60 * 1000);

  /* --- Wspólne ------------------------------------------------------------ */
  const STORAGE_KEY = "nanulak:bears:v1";
  const MAX_SAVED = 12;
  // Kolory konturów misiów z palety (color/bear/01–16 w Figmie)
  const PALETTE = [
    "#FF6832", "#A0A700", "#00B8A1", "#FF53A6", "#00A9F6", "#7798FF", "#80B100", "#00B5B2",
    "#00BE51", "#FF5E7D", "#9B8AFF", "#CC9300", "#E08600", "#00B1CE", "#CF6AFB", "#EF5BCF",
  ];
  const FACE_RATIO = 64 / 166; // buzia w ramce misia (komponent bear)
  const EXPORT_SIZE = 332;     // 2 × 166 px, ostro na ekranach retina

  const slider = document.querySelector(".slider");
  const track = document.querySelector(".slider__track");

  function loadSaved() {
    try {
      const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(list) ? list.filter((s) => typeof s === "string" && s.startsWith("data:image/png")) : [];
    } catch { return []; }
  }
  function save(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED))); return true; }
    catch { return false; }
  }
  function makeBear(src, own) {
    const li = document.createElement("li");
    li.className = "slider__item bear" + (own ? " bear--own" : "");
    const img = document.createElement("img");
    img.src = src;
    img.alt = own ? "Twój Nanulak" : "";
    img.width = 166;
    img.height = 166;
    img.draggable = false;
    li.appendChild(img);
    return li;
  }
  // Własne misie widzi tylko osoba, która je narysowała (ta przeglądarka)
  const ownBears = loadSaved().map((src) => makeBear(src, true));

  /* --- 2. Rysowanie ------------------------------------------------------- */
  const draw = document.querySelector(".draw");
  const canvasBox = draw?.querySelector(".draw__canvas");
  const canvas = draw?.querySelector(".draw__surface");
  const face = draw?.querySelector(".draw__face");
  const addBtn = draw?.querySelector('[data-action="add"]');
  const resetBtn = draw?.querySelector('[data-action="reset"]');
  const confirmation = draw?.querySelector(".draw__confirmation");

  if (draw && canvas && canvasBox) {
    const ctx = canvas.getContext("2d");
    /** Kreski w jednostkach 0–1 względem boku płótna: rysunek przeżywa zmianę rozmiaru okna */
    let strokes = [];
    let current = null;
    let color = pickColor();
    let size = 0;
    let confirmTimer = 0;

    function pickColor(prev) {
      let c;
      do { c = PALETTE[Math.floor(Math.random() * PALETTE.length)]; } while (c === prev);
      return c;
    }

    function resize() {
      const rect = canvasBox.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      size = rect.width;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(ctx, size);
    }

    /* Pędzel z teksturą „suchego pędzla”, jak kontury misiów w Figmie:
       kreska to wiązka 14 włosków. Środek kryje zawsze, brzegi rwą się
       w smugi (szum 1D), krawędzie lekko falują, a koniec kreski wysycha.
       Szum jest deterministyczny (ziarno kreski), więc rysunek wygląda
       tak samo po zmianie rozmiaru okna i w eksporcie do slidera. */
    const BRISTLES = 14;
    function render(c, s, list = strokes) {
      c.clearRect(0, 0, s, s);
      c.lineCap = "butt";
      c.lineJoin = "round";
      c.strokeStyle = color;
      c.fillStyle = color;
      for (const st of list) brushStroke(c, s, st);
    }

    function brushStroke(c, s, st) {
      const pts = st.points;
      const W = s * 0.019; // szerokość pędzla ≈ 8,4 px przy 442 px
      const seed = st.seed;
      const n = pts.length;
      if (n === 1) {
        c.beginPath();
        c.arc(pts[0][0] * s, pts[0][1] * s, W / 2, 0, Math.PI * 2);
        c.fill();
        return;
      }
      // długość łuku i normalne (z wygładzonej stycznej)
      const X = new Float32Array(n), Y = new Float32Array(n), L = new Float32Array(n);
      const NX = new Float32Array(n), NY = new Float32Array(n);
      for (let i = 0; i < n; i++) {
        X[i] = pts[i][0] * s; Y[i] = pts[i][1] * s;
        if (i) L[i] = L[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
      }
      for (let i = 0; i < n; i++) {
        const a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2);
        const tx = X[b] - X[a], ty = Y[b] - Y[a];
        const len = Math.hypot(tx, ty) || 1;
        NX[i] = -ty / len; NY[i] = tx / len;
      }
      const total = L[n - 1];
      const tail = W * 3.5;

      for (let k = 0; k < BRISTLES; k++) {
        const t = (k / (BRISTLES - 1)) * 2 - 1;          // −1 … 1 w poprzek pędzla
        const edge = Math.abs(t);
        // środek kryje, brzegi się rwą, a kilka włosków w środku robi
        // jasne smugi wzdłuż kreski (jak suchy pędzel w konturach misiów)
        let base = -1;
        if (edge > 0.72) base = 0.32 + (edge - 0.72) * 1.3;
        else if (hash(seed * 17 + k) < 0.28) base = 0.5;
        c.lineWidth = (W / BRISTLES) * 1.7 * (0.8 + 0.4 * hash(seed * 31 + k));
        c.beginPath();
        let pen = false;
        for (let i = 0; i < n; i++) {
          const wf = pts[i][2];
          const wobble = edge > 0.6 ? (noise1(seed + k * 13, L[i] / (W * 1.2)) - 0.5) * W * 0.12 : 0;
          const off = t * (W / 2) * wf + wobble;
          const x = X[i] + NX[i] * off, y = Y[i] + NY[i] * off;
          let thr = base;
          if (st.done && total - L[i] < tail) thr = Math.max(thr, -0.3 + (1 - (total - L[i]) / tail) * (0.6 + edge * 0.5));
          const on = noise1(seed * 7 + k * 31 + 5, L[i] / (W * (edge > 0.72 ? 0.9 : 2.6))) > thr;
          if (on) { if (pen) c.lineTo(x, y); else { c.moveTo(x, y); pen = true; } }
          else pen = false;
        }
        c.stroke();
      }
    }

    function hash(v) {
      let h = Math.imul((v | 0) ^ 0x9e3779b9, 0x85ebca6b);
      h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
      return (h >>> 0) / 4294967296;
    }
    function noise1(seed, x) {
      const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
      return hash(seed * 1013 + i) * (1 - u) + hash(seed * 1013 + i + 1) * u;
    }

    function point(e) {
      const rect = canvasBox.getBoundingClientRect();
      return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    }

    function setState(state) {
      draw.dataset.state = state;
      addBtn.disabled = strokes.length === 0;
    }

    let activePointer = null, lastActivity = 0;
    const sides = ["t", "r", "b", "l"];
    function setEdges(v) {
      sides.forEach((k, i) => canvasBox.style.setProperty("--edge-" + k, v[i].toFixed(2)));
    }
    canvasBox.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      // Odrzucanie dłoni: rysuje jeden palec naraz, a tylko naprawdę duże pole
      // styku (wnętrze dłoni) nie rysuje. iPad podaje dla płasko przyłożonego
      // palca nawet 50–80 px, więc próg jest wysoki (wcześniej 44 px odrzucało
      // zwykły palec). Jeśli poprzedni palec „zawisł” (system zgubił jego
      // koniec, a od 250 ms nic nie rysuje), nowy dotyk go przejmuje.
      if (activePointer !== null && activePointer !== e.pointerId) {
        if (performance.now() - lastActivity < 250) return;
        if (current) current.done = true;
        current = null;
      }
      if (e.pointerType === "touch" && (e.width > 120 || e.height > 120)) return;
      activePointer = e.pointerId;
      lastActivity = performance.now();
      e.preventDefault();
      try { canvasBox.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = point(e);
      current = { points: [[x, y, 1]], t: performance.now(), seed: (Math.random() * 1e6) | 0, done: false };
      strokes.push(current);
      canvasBox.classList.add("is-painting");
      hideMessage();
      setState("drawing");
      render(ctx, size);
    });

    canvasBox.addEventListener("pointermove", (e) => {
      if (!current || e.pointerId !== activePointer) return;
      lastActivity = performance.now();
      const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ev of events) {
        const [x, y] = point(ev);
        const last = current.points[current.points.length - 1];
        const dist = Math.hypot(x - last[0], y - last[1]);
        if (dist < 0.003) continue;
        const now = performance.now();
        const speed = dist / Math.max(now - current.t, 1); // ułamek boku / ms
        current.t = now;
        const target = Math.max(0.6, Math.min(1.25, 1.25 - speed * 220));
        const w = last[2] + (target - last[2]) * 0.35;
        current.points.push([x, y, ev.pressure && ev.pointerType === "pen" ? 0.5 + ev.pressure : w]);
      }
      render(ctx, size);
    });

    const end = (e) => {
      if (e && e.pointerId !== activePointer) return;
      activePointer = null;
      canvasBox.classList.remove("is-painting");
      setEdges([0, 0, 0, 0]);
      if (!current) return;
      current.done = true; // dopiero teraz wiadomo, gdzie kreska wysycha
      current = null;
      render(ctx, size);
    };
    // iOS: bez menu „Kopiuj / Sprawdź…” i zaznaczania przy długim przytrzymaniu
    for (const type of ["contextmenu", "selectstart", "dragstart"]) draw.addEventListener(type, (e) => e.preventDefault());
    canvasBox.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
    canvasBox.addEventListener("pointerup", end);
    window.addEventListener("pointerup", end); // koniec poza płótnem, gdy przechwycenie zawiodło
    canvasBox.addEventListener("pointercancel", end);
    canvasBox.addEventListener("lostpointercapture", end);

    resetBtn.addEventListener("click", () => {
      strokes = [];
      color = pickColor(color);
      hideMessage();
      setState("empty");
      render(ctx, size);
    });

    addBtn.addEventListener("click", async () => {
      if (!strokes.length) return;
      const cleaned = removeTrash(strokes);
      if (cleaned.length !== strokes.length) { strokes = cleaned; render(ctx, size); }
      const verdict = checkBear(strokes);
      // Diagnoza fałszywych alarmów: dopisz #debug do adresu, a komunikat
      // pokaże regułę; rysunek jest w window.__nanulakLast (do testów).
      window.__nanulakLast = JSON.parse(JSON.stringify(strokes));
      if (!verdict.ok) {
        console.info("[strażnik]", verdict.reason);
        showMessage(verdict.message + (location.hash.includes("debug") ? ` [${verdict.reason}]` : ""), "error");
        return;
      }
      addBtn.disabled = true;
      const out = await exportBear();
      const src = out.toDataURL("image/png");
      const list = [src, ...loadSaved()];
      save(list);
      marquee?.add(makeBear(src, true));

      strokes = [];
      color = pickColor(color);
      render(ctx, size);
      setState("added");
      showMessage("Twój Nanulak dołączył do reszty ↓");
      addBtn.disabled = true;
      draw.dispatchEvent(new CustomEvent("nanulak:added"));
    });

    function showMessage(text, tone) {
      clearTimeout(confirmTimer);
      writeMessage(confirmation, text);
      draw.dataset.message = tone || "ok";
      if (draw.dataset.state !== "added") draw.dataset.state = tone === "error" ? "rejected" : draw.dataset.state;
      confirmTimer = setTimeout(hideMessage, tone === "error" ? 6000 : 4000);
    }
    function hideMessage() {
      clearTimeout(confirmTimer);
      if (draw.dataset.state === "added" || draw.dataset.state === "rejected") {
        draw.dataset.state = strokes.length ? "drawing" : "empty";
      }
    }

    // Eksport: kontur + buzia w ramce misia (166 → 332 px), jak komponent bear
    function exportBear() {
      return new Promise((resolve) => {
        const out = document.createElement("canvas");
        out.width = out.height = EXPORT_SIZE;
        const c = out.getContext("2d");
        render(c, EXPORT_SIZE);
        // Buzia NIE jest wpalana w obrazek: slider nakłada ją sam (.bear--own::after),
        // żeby w ciemnym motywie mogła być biała.
        resolve(out);
      });
    }

    // Krawędź płótna: niewidoczna, ale gdy podczas malowania kursor/palec zbliża się do niej
    // (do 120 px, od środka lub z zewnątrz), pojawia się szara linia tylko przy
    // tej krawędzi; krycie rośnie szybko z bliskością i dochodzi do pełnego
    // ok. 50 px przed krawędzią (--edge-t/r/b/l = 0…1).
    const EDGE_NEAR = 120;

    const near = (d) => Math.min(1, Math.max(0, 1 - Math.abs(d) / EDGE_NEAR) * 1.7);
    document.addEventListener("pointermove", (e) => {
      // tylko podczas malowania (wciśnięta mysz / palec na płótnie)
      if (!current || e.pointerId !== activePointer) { setEdges([0, 0, 0, 0]); return; }
      const r = canvasBox.getBoundingClientRect();
      if (!r.width) return;
      const x = e.clientX, y = e.clientY;
      const inX = x > r.left - EDGE_NEAR && x < r.right + EDGE_NEAR;
      const inY = y > r.top - EDGE_NEAR && y < r.bottom + EDGE_NEAR;
      if (!inX || !inY) { setEdges([0, 0, 0, 0]); return; }
      const alongX = x >= r.left && x <= r.right ? 1 : 0;
      const alongY = y >= r.top && y <= r.bottom ? 1 : 0;
      setEdges([
        near(y - r.top) * alongX,
        near(r.right - x) * alongY,
        near(r.bottom - y) * alongX,
        near(x - r.left) * alongY,
      ]);
    }, { passive: true });
    const clearEdges = () => setEdges([0, 0, 0, 0]);
    document.addEventListener("pointerup", clearEdges);
    document.addEventListener("pointercancel", clearEdges);
    document.documentElement.addEventListener("pointerleave", clearEdges);
    window.addEventListener("blur", clearEdges);

    new ResizeObserver(resize).observe(canvasBox);
    setState("empty");
  }

  // Komunikat „pisze się” znak po znaku (także w drugiej linii, po pierwszej),
  // a strzałka na końcu dwa razy wskazuje misie. Czytnik ekranu dostaje od
  // razu cały tekst (ukryty span), litery do animacji są aria-hidden.
  const CHAR_MS = 22;
  function writeMessage(el, text) {
    const m = text.match(/^(.*?)\s*([↑↓])$/);
    const body = m ? m[1] : text;
    el.textContent = "";
    el.classList.remove("msg");
    const sr = document.createElement("span");
    sr.className = "visually-hidden";
    sr.textContent = text.replace(/\s*[↑↓]$/, "");
    const vis = document.createElement("span");
    vis.setAttribute("aria-hidden", "true");
    let i = 0;
    body.split(" ").forEach((word, w) => {
      if (w) vis.appendChild(document.createTextNode(" "));
      const wEl = document.createElement("span");
      wEl.className = "msg__word";
      for (const ch of word) {
        const c = document.createElement("span");
        c.className = "msg__char";
        c.textContent = ch;
        c.style.animationDelay = `${i++ * CHAR_MS}ms`;
        wEl.appendChild(c);
      }
      vis.appendChild(wEl);
      i++; // spacja też „trwa”
    });
    if (m) {
      const arrow = document.createElement("span");
      arrow.className = "msg__arrow msg__arrow--" + (m[2] === "↑" ? "up" : "down");
      arrow.textContent = m[2];
      arrow.style.setProperty("--arrow-delay", `${i * CHAR_MS}ms`);
      vis.appendChild(arrow);
    }
    el.append(sr, vis);
    void el.offsetWidth;
    el.classList.add("msg");
  }

  /* --- 2b. Popup z rysowaniem (pion: mobile i tablet pionowo) ------------- */
  // To samo pole rysowania co na poziomie: przy otwarciu przenosimy sekcję
  // .draw do okna, przy zamknięciu wraca na swoje miejsce. Rysunek zostaje.
  const popup = document.querySelector(".popup");
  const cta = document.querySelector(".draw-cta");
  const landscape = window.matchMedia("(min-width: 1000px) and (min-aspect-ratio: 1/1)");
  if (popup && cta && draw && typeof popup.showModal === "function") {
    const home = document.createComment("draw");
    draw.before(home);
    const modal = popup.querySelector(".popup__modal");
    const ctaMessage = cta.querySelector(".draw-cta__message");
    let ctaTimer = 0;

    cta.querySelector('[data-action="open-draw"]').addEventListener("click", () => {
      clearTimeout(ctaTimer);
      ctaMessage.textContent = "";
      ctaMessage.classList.remove("is-leaving");
      modal.appendChild(draw);
      popup.showModal();
      draw.querySelector(".draw__label").scrollIntoView?.({ block: "nearest" });
    });
    popup.querySelector('[data-action="close-draw"]').addEventListener("click", () => popup.close());
    // klik w przyciemnienie (poza oknem) zamyka; rysunek i tak zostaje
    popup.addEventListener("click", (e) => { if (e.target === popup) popup.close(); });
    popup.addEventListener("close", () => home.after(draw));
    landscape.addEventListener("change", (e) => { if (e.matches && popup.open) popup.close(); });

    draw.addEventListener("nanulak:added", () => {
      if (!popup.open) return;
      popup.close();
      clearTimeout(ctaTimer);
      writeMessage(ctaMessage, "Twój Nanulak dołączył do reszty ↑");
      ctaTimer = setTimeout(() => {
        ctaMessage.classList.add("is-leaving");
        ctaTimer = setTimeout(() => { ctaMessage.textContent = ""; ctaMessage.classList.remove("is-leaving"); }, 300);
      }, 6000);
      slider?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  }

  /* --- 2d. Przejście między układami -------------------------------------- */
  // Zmiana układu (poziom ↔ pion, tablet ↔ telefon) nie skacze: bloki
  // na moment znikają i wsuwają się na nowe miejsca, a rozmiary tekstu,
  // płótna i misiów płyną dzięki przejściom w CSS.
  const layoutQueries = [landscape, window.matchMedia("(max-width: 599px)"), window.matchMedia("(pointer: coarse)")];
  let reflowTimer = 0;
  layoutQueries.forEach((mq) => mq.addEventListener("change", () => {
    const root = document.documentElement;
    root.classList.remove("is-reflowing");
    void root.offsetWidth;
    root.classList.add("is-reflowing");
    clearTimeout(reflowTimer);
    reflowTimer = setTimeout(() => root.classList.remove("is-reflowing"), 900);
  }));

  /* --- 2d. Minimalna wysokość pola rysowania (poziom) ---------------------
     Pole nigdy nie jest niższe, niż trzeba, żeby linia bazowa akcji („Dodaj”,
     „Zacznij od nowa”, przy dolnej krawędzi pola) wypadła na linii bazowej
     „pon.–pt. 7:00–17:30”. Poniżej tej wysokości strona się przewija.
     Linię bazową mierzy zerowy element wstawiony w tekst. */
  {
    const hours = document.querySelector(".info__hours");
    const actionText = draw?.querySelector(".draw__actions .draw__action-text");
    const root = document.querySelector(".placeholder");
    if (hours && actionText && draw && root) {
      const probe = () => {
        const el = document.createElement("span");
        el.setAttribute("aria-hidden", "true");
        el.style.cssText = "display:inline-block;width:0;height:0;vertical-align:baseline";
        return el;
      };
      const pH = probe(), pA = probe();
      hours.appendChild(pH);
      actionText.appendChild(pA);
      const coarse = window.matchMedia("(pointer: coarse)");
      const measure = () => {
        if (!landscape.matches || popup?.open) { root.style.removeProperty("--draw-min"); root.style.removeProperty("--page-min"); return; }
        const d = draw.getBoundingClientRect();
        const toHours = pH.getBoundingClientRect().top - d.top; // od góry pola do bazowej godzin
        const belowBase = d.bottom - pA.getBoundingClientRect().top; // od bazowej akcji do dołu pola
        const min = Math.ceil(toHours + belowBase);
        root.style.setProperty("--draw-min", `${min}px`);
        // Desktop: cała strona rośnie tak, żeby pole rysowania miało co
        // najmniej tę wysokość (reszta wierszy siatki ma stałą wysokość).
        // Tablet: pole po prostu sięga linii godzin (CSS), bez przewijania.
        if (coarse.matches) { root.style.removeProperty("--page-min"); return; }
        const rest = root.getBoundingClientRect().height - draw.parentElement.getBoundingClientRect().height;
        root.style.setProperty("--page-min", `${Math.ceil(min + rest)}px`);
      };
      new ResizeObserver(measure).observe(hours.parentElement);
      landscape.addEventListener("change", measure);
      document.fonts?.ready.then(measure);
      window.addEventListener("load", measure);
      window.addEventListener("resize", measure);
      document.addEventListener("transitionend", (e) => { if (e.propertyName === "font-size") measure(); });
      measure();
    }
  }

  /* --- 2e. Obrys pola rysowania do testów pozycji (#obrys lub #debug) ----- */
  const frameToggle = () => document.documentElement.classList.toggle("show-frame", /obrys|debug/.test(location.hash));
  window.addEventListener("hashchange", frameToggle);
  frameToggle();

  /* --- 2c. Hover: długość ścieżek podkreśleń do animacji rysowania ---------- */
  document.querySelectorAll(".mark__trace").forEach((path) => {
    path.style.setProperty("--len", `${Math.ceil(path.getTotalLength() + 2)}px`);
  });

  /* --- 3. Strażnik rysunku -------------------------------------------------
     Decyzja Radka (21.12): zaślepka, więc zasady mają być luźne. Główną
     ochroną jest brak bazy danych: narysowany miś zostaje wyłącznie
     w przeglądarce autora (localStorage), nikt inny go nie zobaczy.
     Odrzucamy tylko oczywiste przypadki:
       • prawie pusty rysunek (kropka, kreseczka),
       • zamazane płótno (ekstremalna ilość tuszu albo pokrycia).
     Wcześniejsze reguły kształtu (kontur, buzia, pismo, sylwetka, limit kresek)
     i model ML są wyłączone: odrzucały za dużo dobrych misiów.
     Zostaje sprzątanie śmieci z dotyku i odrzucanie dłoni przy rysowaniu. */
  const SOFT_MESSAGE = "Ten miś chyba się nie zmieści, spróbuj jeszcze raz.";
  const EMPTY_MESSAGE = "Narysuj trochę więcej, zanim dodasz misia.";

  // Sprzątanie śmieci z dotyku (dłoń, drugi palec): krótkie kreski i kropki
  // daleko od głównego rysunku są usuwane, zamiast powodować odrzucenie.
  function removeTrash(list) {
    const len = (st) => { let l = 0; for (let i = 1; i < st.points.length; i++) l += Math.hypot(st.points[i][0] - st.points[i - 1][0], st.points[i][1] - st.points[i - 1][1]); return l; };
    const SHORT = 0.08, PAD = 0.06;
    const big = list.filter((st) => len(st) >= SHORT);
    if (!big.length) return list;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const st of big) for (const [x, y] of st.points) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    x0 -= PAD; x1 += PAD; y0 -= PAD; y1 += PAD;
    return list.filter((st) => len(st) >= SHORT || st.points.some(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1));
  }

  const MIN_LENGTH = 0.25;   // ≈ 1/5 obwodu buzi: mniej to kropka albo kreseczka
  const MAX_LENGTH = 60;     // tyle tuszu to już zamalowywanie całego płótna
  const MAX_COVER = 0.6;     // ponad 60% płótna pokryte kreskami
  const GRID = 24;

  function checkBear(list) {
    list = removeTrash(list);
    const reject = (message, reason) => ({ ok: false, message, reason });
    const length = totalLength(list);
    if (length < MIN_LENGTH) return reject(EMPTY_MESSAGE, "too-little");
    if (length > MAX_LENGTH) return reject(SOFT_MESSAGE, "too-much-ink");
    // pokrycie: ile pól siatki 24×24 przecina kreska
    const cells = new Set();
    for (const [x, y] of resample(list, 0.5 / GRID)) {
      const gx = Math.floor(x * GRID), gy = Math.floor(y * GRID);
      if (gx >= 0 && gy >= 0 && gx < GRID && gy < GRID) cells.add(gy * GRID + gx);
    }
    if (cells.size / (GRID * GRID) > MAX_COVER) return reject(SOFT_MESSAGE, "scribbled-canvas");
    return { ok: true };
  }

  // punkty co `step` wzdłuż wszystkich kresek
  function resample(list, step) {
    const out = [];
    for (const { points: p } of list) {
      if (!p.length) continue;
      out.push([p[0][0], p[0][1]]);
      let carry = 0;
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1];
        const [x1, y1] = p[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        let t = step - carry;
        while (t <= d) {
          out.push([x0 + ((x1 - x0) * t) / d, y0 + ((y1 - y0) * t) / d]);
          t += step;
        }
        carry = d - (t - step);
      }
    }
    return out;
  }
  function totalLength(list) {
    let len = 0;
    for (const st of list) for (let i = 1; i < st.points.length; i++) {
      len += Math.hypot(st.points[i][0] - st.points[i - 1][0], st.points[i][1] - st.points[i - 1][1]);
    }
    return len;
  }

  // Do testów: window.__nanulakCheck(strokes)
  window.__nanulakCheck = checkBear;

  /* --- 5. Slider ---------------------------------------------------------
     Taśma misiów jedzie sama w pętli. Kolejność losujemy przy każdym wejściu
     (razem z własnymi misiami). Pętla bez szwu: za oryginalnym zestawem stoi
     jego kopia (aria-hidden), a przesunięcie liczymy modulo szerokość zestawu.
     Myszą i palcem można taśmę przeciągnąć, strzałkami przewinąć o misia.
     Przy prefers-reduced-motion taśma jedzie o połowę wolniej. */
  const marquee = slider && track ? createMarquee(slider, track) : null;

  function createMarquee(root, list) {
    const SPEED = 26; // px/s
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let items = [...list.children, ...ownBears];
    shuffle(items);
    // Po losowaniu pierwsze misie są widoczne od razu: ładujemy je bez
    // opóźnienia i z wysokim priorytetem (to element LCP), resztę leniwie.
    items.forEach((li, i) => {
      const img = li.querySelector("img");
      if (!img) return;
      img.loading = i < 4 ? "eager" : "lazy";
      if (i < 2) img.fetchPriority = "high";
    });
    let offset = 0, setWidth = 0, stride = 0;
    let dragging = false, startX = 0, startOffset = 0, moved = false;
    let resumeAt = 0, last = performance.now();
    let samples = [];

    function shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
    }
    function build() {
      list.textContent = "";
      items.forEach((li) => list.appendChild(li));
      items.forEach((li) => {
        const clone = li.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        clone.classList.remove("slider__item--new");
        clone.querySelector("img").alt = "";
        list.appendChild(clone);
      });
      measure();
    }
    function measure() {
      const first = list.children[0];
      const firstClone = list.children[items.length];
      if (!first || !firstClone) return;
      setWidth = firstClone.offsetLeft - first.offsetLeft;
      stride = setWidth / items.length;
      apply();
    }
    function apply() {
      if (setWidth > 0) offset = ((offset % setWidth) + setWidth) % setWidth;
      list.style.transform = `translate3d(${-offset}px, 0, 0)`;
    }
    // Ruch taśmy: po puszczeniu palca/myszy taśma jedzie z rozpędem i hamuje
    // (tarcie), a potem łagodnie wraca do własnego tempa (rozpędzanie z easingiem).
    let velocity = 0;        // px/s, rozpęd po puszczeniu
    let auto = 1;            // 0–1, udział automatycznej jazdy
    const FRICTION = 3.2;    // im więcej, tym krótszy ślizg
    function tick(now) {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (!dragging) {
        const cruise = SPEED * (reduced.matches ? 0.5 : 1);
        if (Math.abs(velocity) > 1) {
          offset += velocity * dt;
          velocity *= Math.exp(-FRICTION * dt);
        } else velocity = 0;
        // automat wraca dopiero, gdy ślizg wygaśnie, z łagodnym narastaniem
        const target = now >= resumeAt && Math.abs(velocity) < cruise ? 1 : 0;
        auto += (target - auto) * (1 - Math.exp(-dt * (target ? 1.6 : 12)));
        offset += cruise * auto * dt;
        apply();
      }
      requestAnimationFrame(tick);
    }

    root.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startOffset = offset;
      velocity = 0; auto = 0;
      samples = [[performance.now(), offset]];
      root.classList.add("is-dragging");
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 3) moved = true;
      offset = startOffset - dx;
      const t = performance.now();
      samples.push([t, offset]);
      while (samples.length > 2 && t - samples[0][0] > 100) samples.shift();
      apply();
    });
    const release = () => {
      if (!dragging) return;
      dragging = false;
      // prędkość z ostatnich ~100 ms ruchu palca = rozpęd ślizgu
      const t = performance.now();
      const [t0, o0] = samples[0];
      velocity = t - t0 > 0 && t - samples[samples.length - 1][0] < 80 ? ((offset - o0) / (t - t0)) * 1000 : 0;
      velocity = Math.max(-4000, Math.min(4000, velocity));
      resumeAt = t + 600;
      root.classList.remove("is-dragging");
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    root.addEventListener("click", (e) => { if (moved) e.preventDefault(); }, true);
    root.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      offset += (e.key === "ArrowRight" ? 1 : -1) * stride;
      resumeAt = performance.now() + 3000;
      apply();
    });
    root.addEventListener("wheel", (e) => {
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
      if (!d) return;
      e.preventDefault();
      offset += d;
      resumeAt = performance.now() + 1500;
      apply();
    }, { passive: false });
    new ResizeObserver(measure).observe(root);
    // misie płynnie zmieniają rozmiar przy zmianie układu: mierzymy po przejściu
    list.addEventListener("transitionend", (e) => { if (e.propertyName === "width") measure(); });
    window.addEventListener("load", measure);

    build();
    requestAnimationFrame(tick);

    return {
      // Nowy miś staje pierwszy (na lewej krawędzi), a taśma jedzie dalej
      add(li) {
        li.classList.add("slider__item--new");
        const at = stride ? Math.ceil(offset / stride) % items.length : 0;
        items.splice(at, 0, li);
        build();
        offset = at * stride;
        resumeAt = 0;          // bez pauzy: taśma od razu jedzie dalej
        apply();
      },
    };
  }
})();
