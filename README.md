# Ojol Malam — Simulasi Horor Pengantar Makanan 3D

Game simulasi horor 3D berbasis web (`Three.js` + `Vite`) yang siap di-deploy gratis ke **GitHub Pages** dengan backend opsional **Google Apps Script + Google Sheets** dan otomasi **PowerShell** (Windows).

## Fitur Utama
- **3rd-Person Motorcycle & Atmospheric Night World:** Jalan basah reflektif, genangan air, warung 24 jam, SPBU, rumah kampung, TPU/kuburan, pohon beringin, lampu jalan berkedip, hujan gerimis, dan transisi langit dari 23:00 WIB ke Subuh (04:30 WIB).
- **Orderan Asli vs Anomali:** Cek petunjuk halus di HP (nama/alamat aneh, catatan janggal, nada notif berbeda, kabut menebal) sebelum menerima atau menolak orderan.
- **UI Smartphone In-Game:** Tab Orderan, Peta GPS 2D, dan Chat pelanggan. Indikator jam, baterai, sinyal (bisa terganggu saat orderan palsu), saldo, dan rating.
- **Garasi & Upgrade:** Ganti warna jaket, model helm (Half-Face/Full-Face), warna tas pengantar, serta upgrade Mesin, Lampu LED, dan Tangki.
- **Kontrol Lintas Perangkat:**
  - **PC/Laptop:** `WASD`/Panah, `Shift` (Lampu Jauh / Full Throttle), `Space` (Rem), `H` (Klakson), `Tab`/`M` (Buka HP), `E` (Interaksi).
  - **HP/Tablet:** Mode Landscape + Fullscreen, virtual joystick (`nipplejs`) di kiri, tombol aksi di kanan.
  - **Gamepad USB/Bluetooth:** Didukung otomatis via Gamepad API.
- **Grafis Adaptif:** Pilihan `Auto`, `Low`, `Medium`, `High`.

## Menjalankan Lokal (Windows PowerShell)
```powershell
.\scripts\setup.ps1
.\scripts\dev.ps1
```

## Setup Backend Google Apps Script (Opsional)
1. Buat **Google Sheet** baru.
2. Buka **Extensions → Apps Script**, tempel isi `gas/Code.gs`.
3. Pilih fungsi `setupSheets` lalu klik **Run** sekali untuk membuat tab `Orders`, `Leaderboard`, dan `Telemetry`.
4. Klik **Deploy → New deployment → Web app**:
   - *Execute as:* **Me**
   - *Who has access:* **Anyone**
5. Salin **Web App URL**, lalu masukkan ke `.env` (`VITE_GAS_ENDPOINT=...`) atau langsung di menu **Pengaturan** di dalam game.

## Deploy ke GitHub Pages
1. Push repository ke branch `main`.
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Setiap kali menjalankan `.\scripts\deploy.ps1` (atau `git push`), GitHub Actions otomatis mem-build dan mempublikasikan game.
