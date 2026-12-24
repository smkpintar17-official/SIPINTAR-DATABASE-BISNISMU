/**
 * GOOGLE APPS SCRIPT - DATABASE BISNIS SMK PINTAR
 *
 * Isi SPREADSHEET_ID, jalankan setup(), lalu deploy sebagai Web App:
 * Execute as: Me
 * Who has access: Anyone
 *
 * Jangan mengganti nama fungsi doGet/doPost.
 */
const SPREADSHEET_ID = "ISI_ID_SPREADSHEET_DI_SINI";
const SHEET_NAME = "Database Bisnis";
const DRIVE_FOLDER_NAME = "Gambar Usaha - Database Bisnis SMK PINTAR";

function setup() {
  if (SPREADSHEET_ID === "ISI_ID_SPREADSHEET_DI_SINI") {
    throw new Error("Silakan isi SPREADSHEET_ID terlebih dahulu.");
  }

  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "Timestamp",
      "Nama Owner",
      "Nama Usaha",
      "Link Gambar Usaha",
      "Status",
      "Sumber"
    ]);
  }

  sheet.getRange(1, 1, 1, 6)
    .setFontWeight("bold")
    .setBackground("#c90016")
    .setFontColor("#ffffff");
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, 6);

  const folder = getOrCreateFolder_();
  console.log("Setup selesai. Spreadsheet: " + ss.getUrl());
  console.log("Folder gambar: " + folder.getUrl());
}

function doGet() {
  try {
    if (SPREADSHEET_ID === "ISI_ID_SPREADSHEET_DI_SINI") {
      throw new Error("SPREADSHEET_ID belum diisi.");
    }
    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    const sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error('Tab "' + SHEET_NAME + '" belum ada. Jalankan setup().');
    return output_({
      ok: true,
      service: "Database Bisnis SMK PINTAR",
      spreadsheet: ss.getName(),
      sheet: SHEET_NAME
    });
  } catch (error) {
    return output_({ ok: false, message: error.message || String(error) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();

  try {
    lock.waitLock(25000);

    if (SPREADSHEET_ID === "ISI_ID_SPREADSHEET_DI_SINI") {
      throw new Error("SPREADSHEET_ID belum diisi pada Code.gs.");
    }

    const raw = e && e.postData && e.postData.contents;
    if (!raw) throw new Error("Data POST kosong.");
    const data = JSON.parse(raw);

    const ownerName = String(data.ownerName || "").trim().slice(0, 100);
    const businessName = String(data.businessName || "").trim().slice(0, 120);
    if (!ownerName) throw new Error("Nama Owner wajib diisi.");
    if (!businessName) throw new Error("Nama Usaha wajib diisi.");

    const imageData = String(data.imageData || "");
    const match = imageData.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
    if (!match) throw new Error("Gambar tidak valid. Sistem menerima gambar JPEG hasil kompresi.");

    const bytes = Utilities.base64Decode(match[1]);
    if (!bytes.length || bytes.length > 3 * 1024 * 1024) {
      throw new Error("Ukuran gambar setelah kompresi harus maksimal 3 MB.");
    }

    const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
    let sheet = ss.getSheetByName(SHEET_NAME);
    if (!sheet) throw new Error('Tab "' + SHEET_NAME + '" tidak ditemukan. Jalankan setup() dahulu.');

    const folder = getOrCreateFolder_();
    const safeBase = String(data.imageFileName || "gambar-usaha")
      .replace(/\.[^.]+$/, "")
      .replace(/[^\w-]/g, "_")
      .slice(0, 70) || "gambar-usaha";
    const blob = Utilities.newBlob(bytes, "image/jpeg", safeBase + ".jpg");
    const imageFile = folder.createFile(blob);
    imageFile.setDescription("Nama usaha: " + businessName + " | Nama owner: " + ownerName);

    // Catat data hanya setelah file gambar berhasil dibuat.
    const row = [
      new Date(),
      safeCell_(ownerName),
      safeCell_(businessName),
      imageFile.getUrl(),
      "Baru",
      "Landing Page Database Bisnis SMK PINTAR"
    ];
    sheet.appendRow(row);
    SpreadsheetApp.flush();

    return output_({
      ok: true,
      message: "Data dan gambar usaha berhasil disimpan.",
      row: sheet.getLastRow(),
      imageUrl: imageFile.getUrl()
    });

  } catch (error) {
    console.error("doPost error: " + (error.stack || error));
    return output_({
      ok: false,
      message: error.message || String(error)
    });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function getOrCreateFolder_() {
  const folders = DriveApp.getFoldersByName(DRIVE_FOLDER_NAME);
  return folders.hasNext() ? folders.next() : DriveApp.createFolder(DRIVE_FOLDER_NAME);
}

// Cegah teks yang diawali =, +, -, @ dieksekusi sebagai formula spreadsheet.
function safeCell_(value) {
  const text = String(value);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function output_(data) {
  return ContentService
    .createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
