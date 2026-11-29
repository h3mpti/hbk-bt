# Roster setup (about 15 minutes, once)

Players press **Send my numbers** on the Planner page. Their numbers land in a
Google Sheet that only you and the people you share it with can open.

## 1. Create the Sheet

1. Go to [sheets.new](https://sheets.new) while signed in with your Google account.
2. Name it, for example `HBK Bear Trap roster`.

## 2. Add the script

1. In the Sheet: **Extensions → Apps Script**.
2. Delete what is in `Code.gs` and paste the whole content of [`Code.gs`](Code.gs) from this folder.
3. Click **Save**.

## 3. Set the alliance code

1. In Apps Script, click the gear (**Project Settings**) on the left.
2. Under **Script properties**, click **Add script property**.
3. Property: `ALLIANCE_CODE`, value: a code you'll post in alliance chat (for example 8+ letters and numbers).
4. Click **Save script properties**.

The code is never stored in the public website or repository. If it leaks, change it here and post the new one.

## 4. Publish the script as a web app

1. Click **Deploy → New deployment**.
2. Gear icon next to "Select type" → **Web app**.
3. **Execute as:** Me. **Who has access:** Anyone.
   (This only lets people *send* rows with the right code. Nobody can read the sheet through it.)
4. Click **Deploy**, allow the permissions Google asks for (it may warn that the app is unverified: **Advanced → Go to project**; it's your own script).
5. Copy the **Web app URL** (ends in `/exec`).

## 5. Turn on the Send box on the site

Send the URL to Claude, or put it into `data/leaders.js` yourself:

```js
rosterUrl: "https://script.google.com/macros/s/…/exec",
```

## 6. Share the Sheet with planners only

**Share** button in the Sheet → add the Google accounts of your R4s who plan the trap → **Editor** or **Viewer**.
Keep "General access" on **Restricted**. To remove someone, open Share and remove them.

## Notes

- One row per in-game name. Sending again updates that row and clears **Checked by**, so a planner can re-check changed numbers.
- Anyone with the code could type someone else's name. The **Checked by** column is for a planner to confirm the numbers look right.
- After changing `Code.gs` later: **Deploy → Manage deployments → edit → Version: New version → Deploy**. The URL stays the same.
