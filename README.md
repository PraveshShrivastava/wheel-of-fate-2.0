# Wheel of Fate 2.0 — Expanded Universe

A browser fantasy character generator. No install, no build step, no internet needed.
This folder is the upgraded copy; the original 1.0 project was left untouched.

## Run it

Double-click `index.html`. Or serve the folder and open http://localhost:8766:

    python -m http.server 8766

Characters saved in version 1.0 (or imported from a 1.0 export file) are upgraded when the page loads:
their stats, rank and record are kept, and the new 2.0 details are added from the character's own seed.

## Three ways to create

- **Pure Fate** — five wheels (Origin, Race, Talent, Class, Alignment), everything random.
  "Defy Fate" (two re-spins) is optional and off by default.
- **Guided Fate** — lock gender or any wheel. Locked wheels are skipped and marked with a lock; you can remove
  a lock by clicking its chip. Everything else is random.
- **Custom Fate** — choose race, class, subclass, bloodline, origin, talent, alignment, gender, weapon,
  two magic affinities and up to four abilities. Anything left blank stays random. Unusual combinations
  (an Orc Doctor, an Archangel Tyrant) are allowed on purpose.

Gender is rolled 50/50 on its own and nothing else influences it.

## What a character has

Race, original class, subclass, combat identity, gender, bloodline, one or two magic affinities (two can fuse
into a hybrid such as Twilight), two primary and two secondary abilities with limits, role, power source,
weapon, armour, sometimes a relic with a drawback, sometimes a blessing or a curse, level, HP/MP, strengths,
weaknesses, faction, profession, personality, backstory, earned titles, and:

- **Power rank** F to Ω (from total stats, as in 1.0)
- **Guild rank** F to SSS, **rarity** Common to Transcendent, **threat class**, **Fate Rating**
- **Hidden potential**: growth rate, awakening chance, rank ceiling, per-stat ceilings, and a hidden trait
  you can reveal. A weak character can have a huge ceiling and a strong one can be capped.
- **Evolution**: the race's and class's later stages, and which are within reach.
- **Anime echoes**: the five characters, out of 383 entries (372 characters, 88 series), most similar in
  species, archetype, role, abilities, shape of power and temperament, with reasons and differences.

## Art

There are three sources of art, in this order of quality:

1. **Your own picture.** On a character's profile press "Use my art" and pick any image file. It is stored in
   this browser only and shown on the card, in the archive and in the arena. "Copy prompt" under the profile
   gives a full description of the character you can paste into any image generator to make that picture.
2. **AI paintings (optional).** Settings (the gear) supports multiple providers:
   - **ParrotAI (local, free & unlimited):** Uses the integrated Perchance/Chrome proxy in `parrot/app.py`.
     Install dependencies once with `pip install -r parrot/requirements.txt` (requires Python 3.10+ and Google Chrome),
     then run `python -u parrot/app.py` (or `start.bat`) and open http://127.0.0.1:8000 (or connect from any local server via `http://127.0.0.1:8000`).
     Generated PNGs are also saved in `parrot/gens/`.
   - **AI Horde**, **Puter.js**, and **Pollinations** remain available in Settings (⚙) if you want cloud generation without running the local server.
3. **The built-in painter (default, offline).** `js/portrait.js` draws an anime-style bust from race, class,
   gender, alignment and seed. `js/visuals.js` paints the backdrop from several attributes together: the
   place comes from the race family and class, the sky, light and particles from the magic affinities
   (a Demon with Ice affinity stands in a frozen hellscape). It is drawn by code; it is not hand-painted
   illustration and does not match the reference screenshots' full-body art.

No anime artwork is bundled. Anime characters appear as text only.

## Arena

Pick two saved characters (or random challengers). "Compare" shows them side by side with stat bars,
matchup notes and odds from 200 quick simulated fights. "Fight" plays the battle on an animated stage:
each ability has its own effect that travels to the opponent (slashes, bolts, beams, summons, shields,
heals, stuns and more), with hit, block, dodge and critical reactions. "Skip" jumps to the result, and the
"reduce motion" system setting shortens everything. The verdict explains why the winner won.
Tournaments of every saved character still work.

## Codex

Seventeen sections with search and a category filter; click a row for details: origins 120, races 192,
talents 130, classes 145, alignments 10, subclasses 92, affinities 28 (+15 hybrids), abilities 101,
bloodlines 35, relics and armour 54, blessings and curses 26, factions/professions/monster classes 54,
ranks and ratings, evolution paths, combat styles and traits, and the anime list.

## Tests

    node tools/test.js         # 40,000 characters: gender balance, modes, ranks, rarity, matching, battles
    node tools/check-anime.js  # validates every anime entry against the schema
    node tools/simulate.js     # 100,000 characters: rank spread and data checks for the 1.0 rules

`tools/gallery.html?set=1` (also 2, 3, or no number for random) shows a sheet of portraits with backdrops.

## Files

- `js/data.js`, `js/engine.js` — the 1.0 database and rules (wheels, stat formula, ranks, Fate Threads).
- `js/codex.js` — all 2.0 data. One line per entry; add your own lines.
- `js/fate.js` — 2.0 rules: generation, upgrade of old saves, ratings, anime matching, battle.
- `js/anime-schema.js`, `js/anime-a.js`, `-b.js`, `-c.js` — anime vocabulary and entries.
- `js/portrait.js`, `js/visuals.js` — painter, backdrops, skill icons, battle stage.
- `js/app.js`, `index.html`, `css/style.css` — the interface.

## Known limits

- All numbers for anime characters (power bracket, stat shape, similarity %) are this app's estimates,
  written from memory, not official figures. Some entries may contain mistakes.
- Race details such as lifespan and weaknesses are written per race family, not per individual race.
- Saved characters live in this browser (localStorage; pictures in IndexedDB). Use "Export souls" /
  "Import" in the Hall of Souls to move them to another computer. Uploaded pictures are not in the export.
