/**
 * HBK Bear Trap roster: receives "Send my numbers" from the guide site and
 * writes one row per player into the "Roster" tab of this Google Sheet.
 *
 * Security model
 *  - The Sheet itself is only shared with named Google accounts (Max + R4s).
 *    Google handles the login; remove someone in Share settings when they leave.
 *  - This web app can only ADD or UPDATE rows. It never returns sheet data,
 *    so the public site and its visitors can't read anything back.
 *  - A send needs the alliance code, stored in Script properties (never in
 *    the public repo). Change it in alliance chat if it leaks.
 *  - Text is cleaned so nobody can inject spreadsheet formulas.
 *
 * Setup: see SETUP.md next to this file.
 */

var SHEET_NAME = 'Roster';
var HEADERS = ['Updated', 'Name', 'Role', 'Infantry (top)', 'Cavalry (top)', 'Archers (top)',
  'Infantry (lower)', 'Cavalry (lower)', 'Archers (lower)', 'March size', 'Rally capacity',
  'Marches', 'Heroes', 'Language', 'Checked by'];
var MAX_SENDS_PER_MINUTE = 60;

function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return reply_({ ok: false, error: 'busy' });
  try {
    if (tooMany_()) return reply_({ ok: false, error: 'busy' });

    var d;
    try { d = JSON.parse(e.postData.contents); } catch (err) { return reply_({ ok: false, error: 'format' }); }

    var code = PropertiesService.getScriptProperties().getProperty('ALLIANCE_CODE');
    if (!code || String(d.code || '') !== code) return reply_({ ok: false, error: 'code' });

    var name = text_(d.name, 30);
    if (!name) return reply_({ ok: false, error: 'name' });

    var row = [new Date(), name, text_(d.role, 10),
      num_(d.inf), num_(d.cav), num_(d.arc),
      num_(d.lowInf), num_(d.lowCav), num_(d.lowArc),
      num_(d.march), num_(d.rallyCap), num_(d.marches),
      text_(d.heroes, 200), text_(d.lang, 20), ''];

    var sheet = sheet_();
    var names = sheet.getLastRow() > 1 ? sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues() : [];
    var key = name.toLowerCase(), at = -1;
    for (var i = 0; i < names.length; i++) {
      if (String(names[i][0]).toLowerCase() === key) { at = i + 2; break; }
    }
    // Same name again = update that player's row. "Checked by" is cleared so a
    // planner re-checks changed numbers.
    if (at > 0) sheet.getRange(at, 1, 1, row.length).setValues([row]);
    else sheet.appendRow(row);

    return reply_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

// Nothing to read here on purpose.
function doGet() {
  return reply_({ ok: true });
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sh;
}

function tooMany_() {
  var cache = CacheService.getScriptCache();
  var k = 'sends-' + Math.floor(Date.now() / 60000);
  var n = Number(cache.get(k) || 0) + 1;
  cache.put(k, String(n), 120);
  return n > MAX_SENDS_PER_MINUTE;
}

// Plain text only; a leading = + - @ would make the cell a formula.
function text_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function num_(v) {
  var n = Math.round(Number(v));
  return isFinite(n) && n >= 0 && n < 100000000 ? n : '';
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
