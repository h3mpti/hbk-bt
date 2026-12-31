# CLAUDE.md

Rules for any Claude working in this repo. Several alliance members help with their own Claude accounts, so follow these so the site stays consistent.

## What this is

The HBK Bear Trap guide for Kingshot, Kingdom 2525, published on GitHub Pages at https://h3mpti.github.io/hbk-bt/. The main guide covers **Bear Trap 1 (BT1)** only.

Since December 2026 the main page (`index.html`) is a **simple first version** with three topics: rally starter formation + heroes, rally joiner formation + heroes, and the rally leader's jobs (check joiners, kick wrong formations, sort the rally so a good mix of heroes is in the top 4 joiner places; rally sorting was added to the game in November 2026). The older detailed guide is kept as `advanced.html` "for later". Keep `index.html` short and simple; put extra detail in `advanced.html`. The approach is: try a plan, measure (rally damage from battle reports), improve one thing at a time. `eternitys-reach.html` is a separate page for the Eternity's Reach event. The goal is maximum alliance damage with a fair share for every member, not only the top players.

BT2 has different rules (wave times 30:00 / 28:30 / 27:00, top-down joining, 100K leader / 62K joiner caps). BT1 adapts them because it has fewer top players. Current BT1 alliance rules (on `index.html`): starter 100K (max 5K infantry, rest mostly archers), joiner 75K (proposed 5K infantry / 15K cavalry / 55K archers; max 5K infantry, at least 35K archers), vote on hunt day, check-in 5 minutes before the trap opens, everyone opens a rally at 6:00 left. Never copy BT2 rules into the site as if they were BT1.

## Stack

Plain static HTML, CSS and JavaScript. No build step, no framework, no dependencies. `index.html` works when opened straight from disk.

| File | What it is |
| --- | --- |
| `index.html` | Simple guide, views: Hunt day, Starter, Joiner, Leader jobs |
| `simple.js` | View switching for `index.html` |
| `advanced.html` | Older detailed guide ("for later"): Today, Guide, Leaders, Planner |
| `eternitys-reach.html` | Eternity's Reach event guide (own page, same style, no phone tab bar) |
| `data/leaders.js` | Rally leader list used by `advanced.html` (format documented at the top of the file) |
| `app.js` | For `advanced.html`: view switching, leader sorting and rotation, calculators, planner |
| `style.css` | Dark HUD design and phone tab bar, shared by all pages |

Every page starts with the same **event switcher** (`<nav class="areas">`): Bear Trap, Eternity's Reach, and "Coming soon" events (Viking Vengeance, Swordland Showdown, Tri-Alliance Clash). To add an event guide, make a new page like `eternitys-reach.html`, then in the switcher on every page turn its `<span class="soon">` into a link (`<a href="...">`). The current page's link has `class="on" aria-current="page"`.

When you change `style.css`, bump its `?v=` number in all three HTML pages. When you change `app.js` or `data/leaders.js`, bump it in `advanced.html`; for `simple.js`, in `index.html`. That makes browsers drop the cached copy.

## Content rules

- **Only state game mechanics you can source.** Cite the guide, video or battle report. Community guides disagree on some points (for example the Gen 4+ troop ratio, 1/10/89 vs 10/10/80, and pitfall arrow costs). Where they disagree, say so instead of picking one.
- The server currently has **Gen 1 and Gen 2 heroes only**. Don't recommend later heroes as if they were available.
- **No private data on the public site.** Never add player troop counts, march sizes, the alliance roster, or anything members shared privately. Leader names, power and last rally damage in `data/leaders.js` are fine.
- **Original look only.** No game art, logos, icons, screenshots or fonts from Kingshot. Keep the current dark HUD design with its views and the phone tab bar; check changes at phone width.
- Write in simple English. Many members are not native speakers.

## Workflow

- Every change goes through a pull request. Max (`h3mpti`) reviews and merges; never push to `main`.
- Keep PRs small and say in the description what changed on the site and where the facts came from.
- See `CONTRIBUTING.md` for the member-facing version of these rules.
