const TEMPLATE_SPREADSHEET_ID = "1NfHeZFICoyZkaCZAvLTOme_ehrMebp4vzH_DNnTCVHc";
const DESTINATION_FOLDER_ID = "1AzesURMiWLwGfHL84A6R4qlu6BB1KU7C";
const SPREADSHEET_MIME_TYPE = MimeType.GOOGLE_SHEETS;

function doPost(e) {
  try {
    const request = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    verifySecret_(request.secret);
    const userName = normalizeUserName_(request.userName);
    const fileName = buildFileName_(userName);

    const lock = LockService.getScriptLock();
    lock.waitLock(30000);
    try {
      const existing = findSpreadsheet_(fileName);
      if (existing) {
        ensureAnyoneCanEdit_(existing);
        return jsonResponse_({ ok: true, created: false, url: existing.getUrl() });
      }

      const destination = DriveApp.getFolderById(DESTINATION_FOLDER_ID);
      const template = DriveApp.getFileById(TEMPLATE_SPREADSHEET_ID);
      const copied = template.makeCopy(fileName, destination);
      ensureAnyoneCanEdit_(copied);
      return jsonResponse_({ ok: true, created: true, url: copied.getUrl() });
    } finally {
      lock.releaseLock();
    }
  } catch (error) {
    console.error("SNS analysis sheet creation failed", error && error.stack ? error.stack : error);
    return jsonResponse_({ ok: false, error: "Sheet creation failed" });
  }
}

function verifySecret_(receivedSecret) {
  if (typeof receivedSecret !== "string" || receivedSecret.length < 32) {
    throw new Error("Unauthorized request");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const properties = PropertiesService.getScriptProperties();
    const expectedSecret = properties.getProperty("API_SECRET");
    if (!expectedSecret) {
      properties.setProperty("API_SECRET", receivedSecret);
      return;
    }
    if (receivedSecret !== expectedSecret) throw new Error("Unauthorized request");
  } finally {
    lock.releaseLock();
  }
}

function normalizeUserName_(value) {
  if (typeof value !== "string") throw new Error("User name is required");
  const normalized = value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
  if (!normalized || normalized.length > 80) throw new Error("Invalid user name");
  return normalized;
}

function buildFileName_(userName) {
  return (userName.endsWith("さん") ? userName : userName + "さん") + " SNS分析用";
}

function findSpreadsheet_(fileName) {
  const files = DriveApp.getFolderById(DESTINATION_FOLDER_ID).getFilesByName(fileName);
  while (files.hasNext()) {
    const file = files.next();
    if (!file.isTrashed() && file.getMimeType() === SPREADSHEET_MIME_TYPE) return file;
  }
  return null;
}

function ensureAnyoneCanEdit_(file) {
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.EDIT);
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
}
