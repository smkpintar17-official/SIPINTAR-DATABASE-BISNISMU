# DATABASE BISNIS SMK PINTAR — V2 (Perbaikan koneksi)

Versi ini memperbaiki mekanisme submit:
- Browser mengirim data ke endpoint satu domain Cloudflare: `/api/submit`.
- Cloudflare Pages Function meneruskan permintaan ke Google Apps Script.
- URL Apps Script disimpan sebagai environment variable Cloudflare `APPS_SCRIPT_URL`.
- Browser membaca respons JSON backend. Pesan berhasil hanya muncul setelah Apps Script mengembalikan `ok: true`.
- Foto dikompres ke JPEG di browser, disimpan di Google Drive, dan URL-nya masuk ke Google Sheets.

## 1. Siapkan Google Spreadsheet

1. Buat spreadsheet baru di Google Drive.
2. Buka spreadsheet dan salin ID dari alamat:
   `https://docs.google.com/spreadsheets/d/ID_INI/edit`
3. Buka **Extensions → Apps Script**.
4. Ganti seluruh isi `Code.gs` dengan kode pada `google-apps-script/Code.gs`.
5. Ganti `ISI_ID_SPREADSHEET_DI_SINI` dengan ID spreadsheet (hanya ID, bukan URL).
6. Klik Save.
7. Di dropdown fungsi, pilih `setup`, lalu klik Run.
8. Berikan izin Google untuk mengakses Spreadsheet dan Drive.
9. Kembali ke spreadsheet. Pastikan tab **Database Bisnis** terbentuk dengan header.

## 2. Deploy Google Apps Script sebagai Web App

1. Di Apps Script klik **Deploy → New deployment**.
2. Klik ikon roda gigi / Select type, pilih **Web app**.
3. Isi deskripsi, misalnya `Database Bisnis SMK PINTAR V2`.
4. **Execute as:** pilih **Me** (akun pemilik script).
5. **Who has access:** pilih **Anyone**.
6. Klik **Deploy** dan selesaikan otorisasi jika diminta.
7. Salin URL Web App yang berakhiran `/exec`. Jangan gunakan URL `/dev`.

Jika pilihan **Anyone** tidak tersedia, akun Google Workspace mungkin membatasi akses aplikasi web. Gunakan akun Google yang mengizinkan deployment publik atau minta admin Workspace mengizinkannya.

### Tes Apps Script langsung

Buka URL `/exec` di tab browser. Harus tampil JSON mirip:
`{"ok":true,"service":"Database Bisnis SMK PINTAR",...}`

Jika muncul halaman login, error izin, atau JSON `ok:false`, bereskan deployment/izin dulu. Jangan lanjut ke Cloudflare sebelum tes GET ini berhasil.

## 3. Pasang URL Apps Script di Cloudflare Pages

1. Buka Cloudflare Dashboard.
2. Masuk **Workers & Pages → Pages → pilih project website ini**.
3. Buka **Settings → Variables and Secrets** (pada sebagian tampilan: Settings → Environment variables).
4. Tambahkan variable untuk **Production**:
   - Name: `APPS_SCRIPT_URL`
   - Value: URL Web App Apps Script lengkap yang berakhir `/exec`
5. Jika akan mengetes Preview deployment, tambahkan variable yang sama pada **Preview**.
6. Save.

URL ini berada di server Cloudflare Function dan tidak ditaruh di browser.

## 4. Upload project V2 ke GitHub

1. Download ZIP V2 dan ekstrak di komputer.
2. Buka repository GitHub yang terhubung ke Cloudflare Pages.
3. Upload/replace semua isi folder project ke root repository. Jangan sampai folder project V2 tersarang satu tingkat.
4. Pastikan struktur root repository terlihat seperti ini:

```text
index.html
styles.css
app.js
assets/
functions/
  api/
    submit.js
google-apps-script/
  Code.gs
README.md
```

5. Commit perubahan ke branch yang terhubung ke Cloudflare (biasanya `main`).

**Penting:** folder `functions/api/submit.js` harus berada di root repository, sejajar dengan `index.html`. Jangan menaruhnya di dalam folder `assets` atau subfolder project.

## 5. Pastikan konfigurasi Cloudflare Pages

Di pengaturan build:
- Framework preset: **None**
- Build command: kosongkan
- Build output directory: `/` atau `.` (root project)
- Root directory: kosongkan jika file `index.html` berada di root repo.

Tunggu deployment selesai dan statusnya **Success**.

## 6. Tes koneksi dan pengiriman

1. Buka URL `https://nama-project.pages.dev/api/submit`.
2. Harus tampil JSON dengan `ok:true` dan pesan `Koneksi Google Apps Script aktif`.
3. Buka halaman utama website.
4. Isi Nama Owner dan Nama Usaha.
5. Pilih gambar usaha. File asli maksimal 5 MB; browser mengompresnya.
6. Klik **KIRIM DATA USAHA**.
7. Tunggu pesan **BERHASIL! Data usaha dan gambar sudah tersimpan...**
8. Periksa Google Sheets tab **Database Bisnis**: harus ada baris baru.
9. Periksa Google Drive folder **Gambar Usaha - Database Bisnis SMK PINTAR**: harus ada file gambar baru.
10. Setelah respons sukses, WhatsApp akan terbuka dengan teks nama owner dan nama usaha.

## 7. Jika masih gagal

### Endpoint `/api/submit` menampilkan APPS_SCRIPT_URL belum diatur
Variable belum dibuat, salah nama, atau belum diset untuk environment Production. Simpan variable lalu lakukan redeploy.

### Endpoint menampilkan Google Apps Script tidak mengembalikan JSON
Biasanya URL salah (gunakan URL Web App `/exec`), akses deployment bukan Anyone, atau deployment belum diperbarui.

### Muncul pesan SPREADSHEET_ID belum diisi / tab belum ada
Perbaiki ID spreadsheet di `Code.gs`, jalankan `setup()`, lalu deploy versi baru.

### Muncul error izin Drive/Spreadsheet
Jalankan fungsi `setup()` dari editor Apps Script menggunakan akun pemilik, selesaikan semua permintaan izin, lalu tes kembali. Pastikan Web App dijalankan sebagai **Me**.

### Kode Apps Script berubah tetapi hasilnya tetap sama
Apps Script → **Deploy → Manage deployments** → klik Edit (ikon pensil) → Version: **New version** → Deploy. URL /exec biasanya tetap sama.

### Periksa log Apps Script
Apps Script → **Executions**. Buka eksekusi `doPost` yang gagal dan baca pesan errornya.

## Catatan keamanan dan privasi

- Siapa pun yang mengetahui endpoint publik dapat mengirim formulir; jangan simpan data rahasia di Sheet ini.
- Batasi akses Spreadsheet dan folder Drive hanya untuk pengelola.
- Gambar di Drive tidak otomatis dibuat publik. Pemilik file dan pengelola yang memiliki izin dapat membukanya.
- Jangan membagikan URL edit spreadsheet kepada pendaftar.
- Untuk penggunaan publik skala besar, tambahkan CAPTCHA/rate limit dan kebijakan privasi.
