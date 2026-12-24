/**
 * DATABASE BISNIS SMK PINTAR
 * 1. Buat Google Sheet kosong.
 * 2. Extensions > Apps Script, tempel kode ini.
 * 3. Isi SPREADSHEET_ID di bawah.
 * 4. Jalankan setup() satu kali dan berikan izin.
 * 5. Deploy > New deployment > Web app.
 *    Execute as: Me | Who has access: Anyone
 * 6. Salin URL Web App /exec ke variabel APPS_SCRIPT_URL di app.js.
 */
const SPREADSHEET_ID = "PASTE_GOOGLE_SHEET_ID_HERE";
const SHEET_NAME = "Database Bisnis";
const DRIVE_FOLDER_NAME = "Gambar Usaha - Database Bisnis SMK PINTAR";

function setup() {
  if (SPREADSHEET_ID === "PASTE_GOOGLE_SHEET_ID_HERE") {
    throw new Error("Isi SPREADSHEET_ID terlebih dahulu.");
  }
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Timestamp", "Nama Owner", "Nama Usaha", "Link Gambar Usaha",
      "Status", "Sumber"
    ]);
    sheet.getRange(1, 1, 1, 6).setFontWeight("bold").setBackground("#c90016").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
    sheet.autoResizeColumns(1, 6);
  }
  getOrCreateFolder_();
  Logger.log("Setup selesai. Sheet: " + ss.getUrl());
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(30000);
    if (SPREADSHEET_ID === "PASTE_GOOGLE_SHEET_ID_HERE") {
      throw new Error("SPREADSHEET_ID belum dikonfigurasi.");
    }
    const raw = e && e.postData && e.postData.contents;
    if (!raw) throw new Error("Payload kosong.");
    const data = JSON.parse(raw);
    const ownerName = String(data.ownerName || "").trim().slice(0, 100);
    const businessName = String(data.businessName || "").trim().slice(0, 120);
    if (!ownerName || !businessName) throw new Error("Nama owner dan nama usaha wajib diisi.");
    if (!data.imageData || !String(data.imageData).startsWith("data:image/")) {
      throw new Error("Gambar usaha tidak ditemukan.");
    }

    const match = String(data.imageData).match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (!match) throw new Error("Format gambar tidak didukung.");
    const bytes = Utilities.base64Decode(match[2]);
    if (bytes.length > 5 * 1024 * 1024) throw new Error("Ukuran gambar melebihi 5 MB.");

    const extension = match[1] === "image/png" ? "png" : match[1] === "image/webp" ? "webp" : "jpg";
    const safeName = (String(data.imageFileName || "gambar-usaha").replace(/[^\w.-]/g, "_").slice(0, 80) || "gambar-usaha");
    const blob = Utilities.newBlob(bytes, match[1], safeName.replace(/\.[^.]+$/, "") + "." + extension);
    const folder = getOrCreateFolder_();
    const imageFile = folder.createFile(blob);
    imageFile.setDescription("Gambar usaha: " + businessName + " | Owner: " + ownerName);
    // Link file disimpan pada spreadsheet. Akses file mengikuti izin Google Drive pemilik.
    const imageUrl = imageFile.getUrl();

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_NAME);
      sheet.appendRow(["Timestamp", "Nama Owner", "Nama Usaha", "Link Gambar Usaha", "Status", "Sumber"]);
    }
    sheet.appendRow([
      new Date(), ownerName, businessName, imageUrl,
      "Baru", String(data.source || "Landing Page Database Bisnis SMK PINTAR")
    ]);

    return jsonOutput_({ ok: true, message: "Data usaha berhasil disimpan." });
  } catch (err) {
    console.error(err);
    return jsonOutput_({ ok: false, message: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() {
  return jsonOutput_({ ok: true, service: "Database Bisnis SMK PINTAR", status: "active" });
}

function getOrCreateFolder_() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

function jsonOutput_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
