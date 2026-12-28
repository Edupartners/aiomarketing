# Aplikace AIO marketing 2.0

React, TypeScript a Supabase (stejný projekt jako micek.academy, tabulky mají předponu `aio_`).

- `npm install`, pak `npm run build`: hotová aplikace se uloží do `../app` a GitHub Pages ji vydá na aiomarketing.cz/app/
- `npm run build:ukazka`: klikací ukázka bez databáze v `ukazka/`
- Databáze: `../supabase/aio.sql` (spouští se jednou)
- Kontrola webu: `../supabase/functions/aio-audit` (Edge Function, veřejná, s limitem počtu)
- Texty podmínek: `src/Legal.tsx`. Po změně posuňte datum `TERMS`.
- Měření Google Analytics: doplnit `VITE_GA_ID` do `.env.production`. Spustí se až po souhlasu na liště.
- V Supabase musí být mezi povolenými adresami pro přihlášení `https://aiomarketing.cz/app/`
