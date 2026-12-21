/* ==========================================================================
   Nanulak — zaślepka
   1. Status otwarte/zamknięte (pon.–pt. 7:00–17:30, czas Warszawy)
   2. Rysowanie misia (desktop myszą, tablet poziomo palcem)
   3. Strażnik rysunku: odrzuca to, co nie jest konturem misia
   4. Zapis własnych misiów tylko w pamięci przeglądarki (localStorage)
   5. Slider: przeciąganie myszą na desktopie
   ========================================================================== */
(() => {
  "use strict";

  /* --- 1. Status --------------------------------------------------------- */
  const status = document.querySelector("[data-status]");
  function updateStatus() {
    if (!status) return;
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Warsaw", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value;
    const day = get("weekday");
    const minutes = Number(get("hour")) * 60 + Number(get("minute"));
    const weekday = !["Sat", "Sun"].includes(day);
    const open = weekday && minutes >= 7 * 60 && minutes < 17 * 60 + 30;
    status.classList.toggle("status--open", open);
    status.classList.toggle("status--closed", !open);
    status.querySelector(".status__text").textContent = open ? "Jesteśmy otwarci" : "Jesteśmy zamknięci";
  }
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
  function prependBear(src, animate) {
    const li = document.createElement("li");
    li.className = "slider__item bear bear--own" + (animate ? " slider__item--new" : "");
    const img = document.createElement("img");
    img.src = src;
    img.alt = "Twój Nanulak";
    img.width = 166;
    img.height = 166;
    img.draggable = false;
    li.appendChild(img);
    track.prepend(li);
  }
  // Własne misie widzi tylko osoba, która je narysowała (ta przeglądarka)
  loadSaved().slice().reverse().forEach((src) => prependBear(src, false));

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

    // Pędzel: grubość zależy od prędkości ruchu, jak kontury misiów
    function render(c, s, list = strokes) {
      c.clearRect(0, 0, s, s);
      c.save();
      // Warstwa 1 (forma): rysunek żyje tylko w pierścieniu wokół buzi,
      // środka nie da się zamazać ani dopisać na nim czegokolwiek.
      c.beginPath();
      c.rect(0, 0, s, s);
      c.arc(s / 2, s / 2, (s * FACE_RATIO) / 2 * 0.92, 0, Math.PI * 2);
      c.clip("evenodd");
      c.lineCap = "round";
      c.lineJoin = "round";
      c.strokeStyle = color;
      c.fillStyle = color;
      const base = s * 0.0165; // ≈ 7,3 px przy 442 px
      for (const st of list) {
        const pts = st.points;
        if (pts.length === 1) {
          c.beginPath();
          c.arc(pts[0][0] * s, pts[0][1] * s, base / 2, 0, Math.PI * 2);
          c.fill();
          continue;
        }
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0, w0] = pts[i - 1];
          const [x1, y1, w1] = pts[i];
          c.lineWidth = base * ((w0 + w1) / 2);
          c.beginPath();
          c.moveTo(x0 * s, y0 * s);
          c.lineTo(x1 * s, y1 * s);
          c.stroke();
        }
      }
      c.restore();
    }

    function point(e) {
      const rect = canvasBox.getBoundingClientRect();
      return [(e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height];
    }

    function setState(state) {
      draw.dataset.state = state;
      addBtn.disabled = strokes.length === 0;
    }

    canvasBox.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      loadModel();
      e.preventDefault();
      canvasBox.setPointerCapture(e.pointerId);
      const [x, y] = point(e);
      current = { points: [[x, y, 1]], t: performance.now() };
      strokes.push(current);
      hideMessage();
      setState("drawing");
      render(ctx, size);
    });

    canvasBox.addEventListener("pointermove", (e) => {
      if (!current) return;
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

    const end = () => { current = null; };
    canvasBox.addEventListener("pointerup", end);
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
      const verdict = checkBear(strokes);
      if (!verdict.ok) {
        showMessage(verdict.message, "error");
        return;
      }
      addBtn.disabled = true;
      const out = await exportBear();
      // Warstwa 3: model szkiców w przeglądarce (jeśli zdążył się wczytać)
      const verdictModel = await modelCheck(out);
      if (!verdictModel.ok) {
        addBtn.disabled = false;
        showMessage(SOFT_MESSAGE, "error");
        return;
      }
      const src = out.toDataURL("image/png");
      const list = [src, ...loadSaved()];
      save(list);
      prependBear(src, true);
      slider.scrollTo({ left: 0, behavior: "smooth" });

      strokes = [];
      color = pickColor(color);
      render(ctx, size);
      setState("added");
      showMessage("Twój Nanulak dołączył do reszty ↓");
      addBtn.disabled = true;
    });

    function showMessage(text, tone) {
      clearTimeout(confirmTimer);
      confirmation.textContent = text;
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
        const f = EXPORT_SIZE * FACE_RATIO;
        const o = (EXPORT_SIZE - f) / 2;
        const done = () => resolve(out);
        if (face.complete && face.naturalWidth) { c.drawImage(face, o, o, f, f); done(); }
        else face.addEventListener("load", () => { c.drawImage(face, o, o, f, f); done(); }, { once: true });
      });
    }

    new ResizeObserver(resize).observe(canvasBox);
    setState("empty");
  }

  /* --- Warstwa 3: model szkiców, ładowany leniwie ------------------------- */
  const SOFT_MESSAGE = "Ten miś chyba się nie zmieści, spróbuj jeszcze raz.";
  let modelScript = null;
  function loadModel() {
    if (!modelScript) {
      modelScript = new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "assets/js/guard-model.js";
        s.onload = () => resolve(window.NanulakModel?.load().then(() => window.NanulakModel).catch(() => null));
        s.onerror = () => resolve(null);
        document.head.appendChild(s);
      });
    }
    return modelScript;
  }
  // Model jest dodatkiem: gdy się nie wczyta albo nie zdąży, decyduje geometria.
  async function modelCheck(canvasEl) {
    try {
      const timeout = new Promise((r) => setTimeout(() => r(null), 4000));
      const model = await Promise.race([loadModel(), timeout]);
      if (!model) return { ok: true, skipped: true };
      return await Promise.race([model.check(canvasEl), timeout.then(() => ({ ok: true, skipped: true }))]);
    } catch { return { ok: true, skipped: true }; }
  }

  /* --- 3. Strażnik rysunku -------------------------------------------------
     Przedszkole = zero ryzyka. Pierwsza warstwa to brak bazy danych: rysunek
     zostaje wyłącznie w przeglądarce autora. Druga warstwa to ta funkcja.
     Nie próbujemy rozpoznawać „brzydkich” rysunków (to wyścig, którego nie da
     się wygrać heurystyką). Odwracamy logikę (biała lista zamiast czarnej):
     przepuszczamy tylko to, co
     geometrycznie jest konturem misia, czyli jedną, w miarę zwartą linię
     wokół buzi. Napisy, osobne kształty obok buzi, długie wypustki i
     bazgranie po buzi nie spełniają tych warunków i są odrzucane. */
  function checkBear(list) {
    const C = 0.5;
    const FACE_R = FACE_RATIO / 2;      // ≈ 0,193
    const BINS = 72;                     // co 5°
    const all = resample(list, 0.006);
    const reject = (message, reason) => ({ ok: false, message, reason });
    // Warstwa 4: miękka, jedna i ta sama odpowiedź. Nie mówimy, który warunek
    // nie przeszedł, żeby nie uczyć, jak obejść strażnika.
    const SOFT = SOFT_MESSAGE;
    const CLOSE = "Obrysuj buzię dookoła, żeby miś miał głowę.";

    // a) tusz na buzi i tak jest niewidoczny (przycięty), więc go pomijamy
    const pts = all.filter(([x, y]) => Math.hypot(x - C, y - C) >= FACE_R * 0.92);
    if (pts.length < 40) return reject(CLOSE, "too-short");
    if (list.length > 8) return reject(SOFT, "too-many-strokes");

    // b) linia musi obiegać buzię dookoła
    const bins = Array.from({ length: BINS }, () => []);
    for (const [x, y] of pts) {
      const a = (Math.atan2(y - C, x - C) + Math.PI * 2) % (Math.PI * 2);
      bins[Math.floor((a / (Math.PI * 2)) * BINS) % BINS].push(Math.hypot(x - C, y - C));
    }
    const covered = bins.filter((b) => b.length).length;
    if (covered / BINS < 0.85) return reject(CLOSE, "not-closed");

    // c) jedna warstwa konturu: napis lub kilka kształtów daje wiele warstw na promieniu
    let multi = 0;
    const outer = [];
    for (const b of bins) {
      if (!b.length) continue;
      b.sort((p, q) => p - q);
      let layers = 1;
      for (let i = 1; i < b.length; i++) if (b[i] - b[i - 1] > 0.05) layers++;
      if (layers >= 3) multi++;
      outer.push(b[b.length - 1]);
    }
    if (multi / covered > 0.2) return reject(SOFT, "multi-layer");

    // d) zwarta sylwetka: uszy są OK, długie wypustki już nie
    const sorted = outer.slice().sort((p, q) => p - q);
    const median = sorted[Math.floor(sorted.length / 2)];
    const max = sorted[sorted.length - 1];
    if (max / median > 1.9) return reject(SOFT, "protrusion");
    const longBins = outer.filter((r) => r > median * 1.45).length;
    if (longBins / covered > 0.3) return reject(SOFT, "elongated");

    // e) rozsądna ilość „tuszu”: max ok. 3 obwody głowy
    const ink = totalLength(list);
    if (ink > 2 * Math.PI * median * 3.2) return reject(SOFT, "too-much-ink");

    return { ok: true };
  }

  function resample(list, step) {
    const out = [];
    for (const st of list) {
      const p = st.points;
      out.push([p[0][0], p[0][1]]);
      for (let i = 1; i < p.length; i++) {
        const [x0, y0] = p[i - 1];
        const [x1, y1] = p[i];
        const d = Math.hypot(x1 - x0, y1 - y0);
        const n = Math.floor(d / step);
        for (let k = 1; k <= n; k++) out.push([x0 + ((x1 - x0) * k) / n, y0 + ((y1 - y0) * k) / n]);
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

  /* --- 5. Slider: przeciąganie myszą -------------------------------------- */
  if (slider) {
    let startX = 0, startScroll = 0, dragging = false, moved = false;
    slider.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      dragging = true; moved = false;
      startX = e.clientX; startScroll = slider.scrollLeft;
    });
    window.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 3) { moved = true; slider.classList.add("is-dragging"); }
      slider.scrollLeft = startScroll - dx;
    });
    window.addEventListener("pointerup", () => { dragging = false; slider.classList.remove("is-dragging"); });
    slider.addEventListener("click", (e) => { if (moved) e.preventDefault(); }, true);
    // pionowe kółko myszy przewija slider w poziomie
    slider.addEventListener("wheel", (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      const max = slider.scrollWidth - slider.clientWidth;
      if (max <= 0) return;
      const next = slider.scrollLeft + e.deltaY;
      if ((next <= 0 && slider.scrollLeft <= 0) || (next >= max && slider.scrollLeft >= max)) return;
      e.preventDefault();
      slider.scrollLeft = next;
    }, { passive: false });
  }
})();
