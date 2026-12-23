// Google Apps Script bound to a Google Sheet. See README.md.
const WRITE_KEY = "change-me";            // same as writeKey in config.js
const TEACHER_KEY = "change-me-too";      // only you know this one

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  if (body.key !== WRITE_KEY) return reply({ ok: false, error: "bad key" });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    // Append only. Updated copies of a record are merged by id in the teacher view.
    body.events.forEach(ev => sheet.appendRow([ev.id, JSON.stringify(ev)]));
  } finally { lock.releaseLock(); }
  return reply({ ok: true });
}

function doGet(e) {
  if (e.parameter.key !== TEACHER_KEY) return reply({ ok: false, error: "bad key" });
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  const rows = sheet.getLastRow() ? sheet.getRange(1, 2, sheet.getLastRow(), 1).getValues() : [];
  return reply({ ok: true, events: rows.map(r => JSON.parse(r[0])) });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
