# Landing Page Database Bisnis SMK PINTAR

Website statis siap deploy ke GitHub Pages/Cloudflare Pages. Form mengumpulkan:
- Nama Owner
- Nama Usaha
- Gambar Usaha

Data ditulis ke Google Sheets; gambar diunggah ke Google Drive dan tautannya disimpan di Sheet. Setelah pengiriman, WhatsApp `+62 851-2416-1218` dibuka dengan pesan yang sudah terisi.

## A. Siapkan Google Sheets + Google Apps Script

1. Buat Google Spreadsheet baru, misalnya **Database Bisnis SMK PINTAR**.
2. Salin ID spreadsheet dari URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`
3. Buka **Extensions → Apps Script**.
4. Ganti isi `Code.gs` dengan kode dari folder `google-apps-script/Code.gs`.
5. Ganti `PASTE_GOOGLE_SHEET_ID_HERE` dengan ID spreadsheet.
6. Simpan, pilih fungsi `setup`, lalu klik **Run**. Berikan izin akses Sheets dan Drive.
7. Klik **Deploy → New deployment → Web app**.
8. Atur:
   - **Execute as:** Me
   - **Who has access:** Anyone
9. Klik Deploy dan salin URL yang berakhiran `/exec`.

## B. Hubungkan website ke Apps Script

1. Buka `app.js`.
2. Ganti nilai `APPS_SCRIPT_URL`:
   ```js
   const APPS_SCRIPT_URL = "https://script.google.com/macros/s/....../exec";
   ```
3. Simpan perubahan.

**Catatan teknis:** browser mengirim POST `no-cors` ke Apps Script agar tidak terhambat preflight CORS. Browser tidak dapat membaca isi respons Apps Script dalam mode ini. Tampilan situs mengonfirmasi bahwa permintaan jaringan diteruskan, bukan memverifikasi hasil penulisan ke Sheet. Lakukan satu kali uji kirim dan pastikan baris baru serta file gambarnya benar-benar muncul di Google Sheets/Drive sebelum membagikan link publik.

## C. Upload ke GitHub

1. Buat repository baru di GitHub, misalnya `database-bisnis-smk-pintar`.
2. Upload seluruh isi folder project ini (bukan file ZIP-nya saja).
3. Pastikan `index.html`, `styles.css`, `app.js`, dan folder `assets` berada di root repository.
4. Commit perubahan.

## D. Deploy ke Cloudflare Pages

1. Masuk Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
2. Pilih repository GitHub tadi.
3. Framework preset: **None**.
4. Build command: kosongkan.
5. Build output directory: `/` atau `.` (root project).
6. Klik **Save and Deploy**.
7. Setelah sukses, buka URL `*.pages.dev` untuk tes.

## E. Uji sebelum dipublikasikan

- Isi nama owner dan nama usaha.
- Unggah gambar usaha (maksimal 5 MB).
- Klik **KIRIM DATA USAHA**.
- Pastikan baris masuk ke tab `Database Bisnis`.
- Pastikan gambar tersimpan di folder Drive `Gambar Usaha - Database Bisnis SMK PINTAR`.
- Pastikan WhatsApp terbuka dengan teks nama owner dan nama usaha.

## Struktur project

```text
smk-pintar-bisnis-landingpage/
├── index.html
├── styles.css
├── app.js
├── README.md
├── assets/
│   ├── logo-smk-pintar.webp
│   ├── maskot-join-now.webp
│   └── maskot-join-us.webp
└── google-apps-script/
    └── Code.gs
```

## Catatan privasi

Spreadsheet dan folder Drive tetap dimiliki akun Google yang melakukan deployment. Batasi akses spreadsheet untuk pengelola yang berwenang. Jika gambar perlu bisa dilihat publik pada landing page bisnis yang dibuat kemudian, atur kebijakan berbagi file Drive secara sadar; jangan otomatis membuka akses seluruh folder tanpa pertimbangan.
