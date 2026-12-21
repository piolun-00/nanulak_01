# Nanulak — zaślepka „Pracujemy nad nową stroną”

Tymczasowa strona Publicznego Przedszkola Niesamorządowego Nanulak w Krakowie.
Statyczny HTML + CSS + JS, bez frameworka, bez kroku budowania i bez bazy danych.
Projekt: Figma „Scratchpad”, strona „Nanulak www” (sekcje 01–04).

## Uruchomienie lokalne

```sh
python3 -m http.server 8080
# http://localhost:8080
```

Ścieżki są względne, więc strona działa zarówno w katalogu głównym domeny, jak i pod podścieżką (np. GitHub Pages `/nanulak_01/`).

## Struktura

```
index.html               jedna strona, BEM
assets/css/main.css      tokeny (OKLCH), układy: pion / mobile / poziom
assets/js/main.js        status, rysowanie, strażnik rysunku, slider
assets/img/bears/        16 misiów + buzia (SVG, odchudzone svgo)
assets/img/marks/        odręczne podkreślenia na hover
assets/img/icons/        status, kursor-ołówek
assets/fonts/            licencjonowane webfonty (ignorowane przez git, patrz niżej)
assets/js/guard-model.js model szkiców (warstwa 3 strażnika)
assets/vendor/tfjs/      TensorFlow.js core + cpu + layers 4.22 (Apache-2.0)
assets/models/doodlenet/ model DoodleNet (MIT)
favicon.ico, favicon-16/32.png, apple-touch-icon.png, icon-192/512.png, site.webmanifest
```

## Układy (breakpointy)

| Widok | Warunek | Co się dzieje |
|---|---|---|
| Desktop | ≥ 1000 px szerokości, poziomo, mysz | Dwie kolumny, płótno 442 px, kursor-ołówek |
| Tablet poziomo | jw. + ekran dotykowy | Płótno 486 px, „Narysuj palcem…”, kontakty w kolumnie |
| Tablet pionowo | < 1000 px albo pion, ≥ 600 px | Bez rysowania, komunikat na górze, misie 270 px |
| Mobile | < 600 px | Jak tablet pion, tekst 28 px, jeden duży miś + drugi zagląda |

## Rysowanie i bezpieczeństwo

1. **Brak bazy danych.** Narysowane misie zapisują się tylko w `localStorage`
   przeglądarki autora (max 12). Nikt inny ich nie zobaczy.
2. **Ograniczenie formy.** Buzia jest stała i przezroczysta (kreska prześwituje
   spod niej, jak w Figmie), ale rysunek z więcej niż drobnym zahaczeniem o buzię
   jest odrzucany.
3. **Strażnik kształtu** (`checkBear` w `main.js`). Biała lista zamiast czarnej:
   przechodzi tylko kontur, który obiega buzię, jest jedną warstwą, jest zwarty
   (uszy tak, długie wypustki nie) i ma rozsądną ilość tuszu (≤ 8 kresek).
4. **Model szkiców w przeglądarce** (`assets/js/guard-model.js`, DoodleNet z ml5,
   licencja MIT, 2,2 MB + TensorFlow.js ~0,85 MB). Ładuje się leniwie przy
   pierwszej kresce, więc telefony go nie pobierają. Odrzuca, gdy sylwetka z dużą
   pewnością wygląda jak podłużny przedmiot (lista w `SUSPICIOUS`). Gdy się nie
   wczyta w 4 s, decyduje sama geometria.
5. **Miękka odpowiedź.** Odrzucony rysunek dostaje „Ten miś chyba się nie zmieści,
   spróbuj jeszcze raz.” — bez podpowiedzi, który warunek nie przeszedł.

## Do zrobienia

- **Fonty:** ABC Areal Variable i ABC Areal Mono Variable (Dinamo) wymagają
  licencji web. Wgraj `ABCArealVariable.woff2` i `ABCArealMonoVariable.woff2`
  do `assets/fonts/` i odkomentuj `url(...)` w `@font-face` (main.css). Repo jest publiczne, więc tylko jeśli licencja na to pozwala;
  inaczej trzymaj je wyłącznie na serwerze.
- **Obrazek OG:** `og-image.png` (1200×630) jest podpięty pod adresy GitHub Pages. Po przeniesieniu na docelową domenę podmień `https://piolun-00.github.io/nanulak_01/` w meta tagach `index.html`.
- **BIP i deklaracja dostępności:** w ostatecznej wersji strony.

## Testy strażnika rysunku

Przy każdej zmianie w `checkBear` (assets/js/main.js):

```
python3 -m http.server 8080     # w katalogu repo
node tests/guard.test.js        # w drugim terminalu (wymaga Playwright)
```

Zestaw obejmuje prawdziwe rysunki ze zgłoszeń (miś z koroną, miś z kokardką
i rumieńcem), 16 misiów z Figmy oraz przypadki, które muszą być odrzucone.
