# CLAUDE.md

Rules for any Claude working in this repo. Several alliance members help with their own Claude accounts, so follow these so the site stays consistent.

## What this is

The HBK Bear Trap guide for Kingshot, Kingdom 2525, published on GitHub Pages at https://h3mpti.github.io/hbk-bt/. The main guide covers **Bear Trap 1 (BT1)** only. `eternitys-reach.html` is a separate page for the Eternity's Reach event. The goal is maximum alliance damage with a fair share for every member, not only the top players.

BT2 has different rules (wave times 30:00 / 28:30 / 27:00, top-down joining, 100K leader / 62K joiner caps). BT1 adapts them because it has fewer top players. Never copy BT2 rules into the site as if they were BT1.

## Stack

Plain static HTML, CSS and JavaScript. No build step, no framework, no dependencies. `index.html` works when opened straight from disk.

| File | What it is |
| --- | --- |
| `index.html` | All guide content, split into views: Today, Guide, Leaders, Planner |
| `eternitys-reach.html` | Eternity's Reach event guide (own page, same style, linked from Today) |
| `data/leaders.js` | Rally leader list, hand-edited by members (format documented at the top of the file) |
| `app.js` | View switching, leader sorting and rotation, calculators, planner |
| `style.css` | Dark HUD design and phone tab bar |

When you change `style.css`, `app.js` or `data/leaders.js`, bump the `?v=` number on its line in `index.html` so browsers drop the cached copy.

## Content rules

- **Only state game mechanics you can source.** Cite the guide, video or battle report. Community guides disagree on some points (for example the Gen 4+ troop ratio, 1/10/89 vs 10/10/80, and pitfall arrow costs). Where they disagree, say so instead of picking one.
- The server currently has **Gen 1 and Gen 2 heroes only**. Don't recommend later heroes as if they were available.
- **No private data on the public site.** Never add player troop counts, march sizes, the alliance roster, or anything members shared privately. Leader names, power and last rally damage in `data/leaders.js` are fine.
- **Original look only.** No game art, logos, icons, screenshots or fonts from Kingshot. Keep the current dark HUD design with the Today / Guide / Leaders / Planner views and the phone tab bar; check changes at phone width.
- Write in simple English. Many members are not native speakers.

## Workflow

- Every change goes through a pull request. Max (`h3mpti`) reviews and merges; never push to `main`.
- Keep PRs small and say in the description what changed on the site and where the facts came from.
- See `CONTRIBUTING.md` for the member-facing version of these rules.
