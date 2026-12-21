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

To zaślepka, więc zasady rysowania są celowo luźne (decyzja z 21.12):
wcześniejsze reguły kształtu odrzucały za dużo dobrych, rozbudowanych misiów.

1. **Brak bazy danych — główna ochrona.** Narysowane misie zapisują się tylko
   w `localStorage` przeglądarki autora (max 12). Nikt inny ich nie zobaczy,
   więc nawet nieprzyzwoity rysunek nie trafia do innych odwiedzających.
2. **Strażnik** (`checkBear` w `main.js`) odrzuca tylko oczywiste przypadki:
   - prawie pusty rysunek (łączna długość kresek < 0,25 boku płótna):
     „Narysuj trochę więcej, zanim dodasz misia.”
   - zamazane płótno (> 60 długości płótna tuszu albo > 60% płótna pokryte):
     „Ten miś chyba się nie zmieści, spróbuj jeszcze raz.”
3. **Dotyk.** Rysuje jeden palec naraz, duże pole styku (dłoń) jest ignorowane,
   a krótkie kreski i kropki daleko od rysunku są usuwane przed dodaniem.

Wyłączone: wymóg konturu wokół buzi, reguły „po buzi” (pismo, kształty,
zamazywanie), reguła sylwetki, limit kresek i model ML (DoodleNet, ~3 MB),
który przy luźnych zasadach nic nie wnosił. Są w historii gita, gdyby
docelowa strona miała pokazywać misie innym osobom: wtedy potrzebna jest
moderacja po stronie serwera, a nie heurystyka w przeglądarce.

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

Zestaw obejmuje prawdziwe rysunki ze zgłoszeń, 16 misiów z Figmy i dawne
„brzydkie” przypadki (dziś przechodzą: chroni brak bazy danych). Odrzucone
muszą być tylko: prawie pusty rysunek i zamazane płótno.
