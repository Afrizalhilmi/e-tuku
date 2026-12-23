# e-tuku — Platform E-Commerce & Link-in-Bio (GitHub Pages + Jekyll)

Kreator: **Tri Afrizal Hilmi, S.Pd.**  
Rencana URL: `https://afrizalhilmi.github.io/e-tuku`

## Langkah Instalasi Cepat

1. **Upload ke GitHub:**
   - Buat repositori baru bernama `e-tuku` (Public).
   - Ekstrak file ZIP ini, lalu upload seluruh isinya ke root repositori `e-tuku`.
   - Aktifkan **Settings > Pages > Branch: `main` / `/(root)`**.

2. **Setup Google Sheets & Apps Script (Auto-Setup Tanpa Header Manual):**
   - Buat Google Sheets kosong baru (misal: `DB e-tuku`).
   - Buka **Extensions > Apps Script**, tempel isi file `Code.gs`.
   - Jalankan fungsi `initDatabase` 1x (opsional, karena otomatis dibuat saat pesanan pertama masuk).
   - Pasang Trigger: **Triggers > Add Trigger** -> pilih `kirimEmailOtomatis` -> *From spreadsheet* -> *On edit*.
   - **Deploy > New deployment > Web app** (*Execute as: Me*, *Who has access: Anyone*).
   - Salin URL Web App (`/exec`) ke `gas_endpoint` di `_config.yml`.

3. **Lengkapi QRIS & Nomor WA:**
   - Ganti `whatsapp_number` di `_config.yml`.
   - Letakkan gambar QRIS statis Anda di `assets/img/qris-etuku.png`.
