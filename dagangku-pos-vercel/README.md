# DAGANGKU POS — Vercel + Google Sheets

Frontend React + Vite di-host di Vercel. Data utama disimpan di Google Sheets melalui Google Apps Script. Browser memanggil `/api`, lalu Vercel meneruskan request ke Apps Script agar frontend tidak perlu melakukan cross-origin request langsung.

## 1. Siapkan Google Sheets dan Apps Script

1. Buat Google Spreadsheet baru.
2. Buka **Extensions → Apps Script**.
3. Buka file `google-apps-script/Code.gs` dari project ini, salin seluruh isinya ke editor Apps Script.
4. Simpan, pilih fungsi `setup`, lalu klik **Run** dan berikan izin akses spreadsheet.
5. Pilih **Deploy → New deployment**.
6. Pilih jenis **Web app**.
7. **Execute as:** Me.
8. **Who has access:** Anyone. Endpoint ini dipakai oleh proxy Vercel; jangan membagikan URL deployment ke publik secara terpisah.
9. Klik Deploy, salin URL Web App yang berakhiran `/exec`.

> Gunakan spreadsheet yang sama sebagai container-bound script. Jangan hapus atau ubah nama tab `Products`, `Sales`, `Expenses`, dan `Orders` setelah setup.

## 2. Deploy ke Vercel

1. Upload project ini ke repository GitHub.
2. Import repository tersebut di Vercel.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Di **Project → Settings → Environment Variables**, tambahkan:
   - Name: `GAS_WEB_APP_URL`
   - Value: URL Web App Apps Script yang berakhiran `/exec`
5. Redeploy setelah menambahkan environment variable.

Vercel akan menggunakan `api/index.ts` sebagai serverless proxy. Jangan menaruh URL Apps Script atau kredensial di source frontend.

## 3. Jalankan lokal

```bash
npm install
npm run dev
```

Untuk menguji backend melalui Vercel Functions, deploy ke Vercel (atau jalankan dengan Vercel CLI). Vite dev server biasa tidak menjalankan folder `api` secara otomatis.

## Struktur data Google Sheets

Setiap tab menggunakan dua kolom:
- `id`: ID unik data
- `payload`: objek JSON lengkap

Tab:
- `Products`: katalog produk
- `Sales`: transaksi penjualan
- `Expenses`: pengeluaran
- `Orders`: pesanan dan statusnya

## Catatan penting

- Aplikasi ini menggunakan Google Sheets sebagai sumber data utama; `localStorage` tidak lagi menjadi database transaksi.
- Satu transaksi penjualan dicatat ke tab `Sales` dan `Orders`.
- Apps Script menggunakan `LockService` untuk mengurangi risiko dua request menulis bersamaan.
- Google Sheets cocok untuk operasional skala kecil/menengah, tetapi bukan database transaksi dengan konkurensi tinggi. Batasi akses aplikasi dan lakukan backup berkala.
- Jika URL deployment Apps Script berubah, perbarui `GAS_WEB_APP_URL` di Vercel lalu redeploy.
- Untuk perubahan kode Apps Script setelah deployment, buat versi deployment baru atau edit deployment yang sudah ada agar versi terbaru aktif.
