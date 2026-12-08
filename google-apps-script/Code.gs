// Google Apps Script Web App for TOEIC Part 7 Mini Test Results
// Deploy as Web App: Execute as "Me", Who has access: "Anyone"

const SHEET_NAME = "Results";
const ADMIN_PASSCODE = "2809";

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(["ID", "Timestamp", "Name", "Score", "Total", "Percentage"]);
  }
  return sheet;
}

function doGet(e) {
  const passcode = e && e.parameter ? String(e.parameter.passcode || "") : "";
  if (passcode !== ADMIN_PASSCODE) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "unauthorized", message: "Invalid passcode" }))
      .setMimeType(ContentService.MimeType.JSON);
  }

  const sheet = getOrCreateSheet();
  const rows = sheet.getDataRange().getValues();
  const results = [];

  for (let i = 1; i < rows.length; i++) {
    const [id, timestamp, name, score, total, percentage] = rows[i];
    if (!name) continue;
    results.push({
      id: String(id),
      timestamp: String(timestamp),
      name: String(name),
      score: Number(score),
      total: Number(total),
      percentage: Number(percentage),
      source: "Cloud"
    });
  }

  return ContentService
    .createTextOutput(JSON.stringify({ status: "ok", results: results.reverse() }))
    .setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const sheet = getOrCreateSheet();
    sheet.appendRow([
      data.id || Utilities.getUuid(),
      data.timestamp || new Date().toISOString(),
      data.name || "Unknown",
      Number(data.score || 0),
      Number(data.total || 29),
      Number(data.percentage || 0)
    ]);

    return ContentService
      .createTextOutput(JSON.stringify({ status: "ok" }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: "error", message: err.message }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
