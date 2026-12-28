# Aplikace AIO marketing 2.0

React, TypeScript a Supabase (stejný projekt jako micek.academy, tabulky mají předponu `aio_`).

- `npm install`, pak `npm run build`: hotová aplikace se uloží do `../app` a GitHub Pages ji vydá na aiomarketing.cz/app/
- `npm run build:ukazka`: klikací ukázka bez databáze v `ukazka/`
- Databáze: `../supabase/aio.sql` (spouští se jednou)
- V Supabase musí být mezi povolenými adresami pro přihlášení `https://aiomarketing.cz/app/`
