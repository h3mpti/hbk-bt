# HBK Bear Trap Guide

Bear Trap guide for HBK, Kingshot Kingdom 2525: heroes, troop ratios, rally leader list, send calculator, and fair joining rules.

Plain HTML, CSS and JavaScript. No build step.

Want to help? Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Files

| File | What it is |
| --- | --- |
| `index.html` | The simple guide (Hunt day, Starter, Joiner, Leader jobs) |
| `simple.js` | Tab switching for the simple guide |
| `advanced.html` | The older detailed guide, kept for later (leader list, planner) |
| `eternitys-reach.html` | Eternity's Reach event guide (switch events with the bar at the top of every page) |
| `data/leaders.js` | **Rally leader list (advanced guide). Edit this by hand.** |
| `app.js` | Leader list sorting/rotation and the send calculator (advanced guide) |
| `style.css` | Styles (light and dark mode) |

## Updating the rally leader list

1. Open `data/leaders.js` on GitHub and click the pencil icon.
2. Change names, `power` (millions), `rallyCap` (their rally capacity, used to work out the joiner cap), and `lastDamage` (leader's rally damage in the last bear, in millions).
   At the top, `leaderMarch`, `leadersPerWave` and `waveStarts` set the wave system.
3. After each hunt, add 1 to `rotation` so a different leader opens first.
4. Update `updated` to today's date and click **Commit changes**. The site refreshes in a minute or two.

There is no public Kingshot API for player power, so the numbers are entered by hand.

## Turning on GitHub Pages (one time)

1. Repository **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*.
3. Pick branch `main` and folder `/ (root)`, then **Save**.
4. After a minute the site is live at `https://h3mpti.github.io/hbk-bt/`.

The repository must be public for Pages on a free GitHub account.

## After changing style.css or app.js

Browsers cache these files for about 10 minutes. When you change `style.css` or `app.js`, bump the `?v=` number on their lines in the HTML pages (`index.html`, `advanced.html`, `eternitys-reach.html`) (e.g. `style.css?v=3` → `style.css?v=4`) so everyone gets the new version right away.

## Preview locally

Open `index.html` in a browser. Everything works from the file, no server needed.
