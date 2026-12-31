# Panduan Upgrade Aset Gratis (Blender, Draco, Poly Haven, Mixamo, Freesound)

Proyek **Ojol Malam** sudah dilengkapi pipeline **`src/engine/assetLoader.js`** (`GLTFLoader` + `DRACOLoader`) dan **`PMREMGenerator` + `RoomEnvironment`** untuk pantulan realistis. Secara default game berjalan 100% prosedural agar tidak pernah error 404 di GitHub Pages, namun kamu bisa mengganti model/suara kapan saja!

---

## 1. Tambah Model `.glb` dari Blender + Kompresi Draco
1. Buat atau edit model 3D di **Blender** (Gratis & Open-Source): motor matic, rumah kampung, gerobak nasgor, atau hantu.
2. Export: **File → Export → glTF 2.0 (`.glb`)**. Centang *Apply Modifiers* dan *Draco* (atau kompres lewat terminal).
3. Kompres ekstra ringan dengan `gltf-transform`:
   ```powershell
   npx @gltf-transform/cli optimize input.glb public/models/motor.glb --compress draco --texture-compress webp
   ```
4. Letakkan file di:
   - `public/models/motor.glb`
   - `public/models/ghost.glb`
   - `public/models/warung.glb`
5. Muat lewat `tryLoadGlbModel('./models/motor.glb', { scale: 1 })` dari `src/engine/assetLoader.js`.

---

## 2. Tekstur PBR CC0 Gratis (Poly Haven / ambientCG)
1. Kunjungi **polyhaven.com/textures** atau **ambientcg.com** (100% CC0 gratis, tanpa watermark).
2. Pilih resolusi **1K** (optimal untuk mobile & GitHub Pages), unduh file `Color`, `Roughness`, dan `Normal`.
3. Simpan di `public/textures/` lalu ganti `CanvasTexture` di `src/engine/textures.js` menggunakan `new THREE.TextureLoader().load('./textures/asphalt_color.jpg')`.

---

## 3. Animasi Karakter & Hantu (Mixamo)
1. Upload model karakter ke **mixamo.com** (gratis dengan akun Adobe).
2. Pilih animasi (*Idle*, *Running*, *Zombie Walk*), unduh format `.fbx`.
3. Import ke Blender → export kembali sebagai `.glb`, lalu jalankan animasinya lewat `THREE.AnimationMixer(gltf.animations)`.

---

## 4. Efek Suara Asli (Freesound.org / Sonniss GDC)
1. Unduh efek suara berlisensi **CC0** (misal: hujan di atap seng, jangkrik malam, knalpot matic, adzan subuh samar).
2. Konversi ke `.mp3` atau `.ogg` ukuran kecil (64–96 kbps) agar hemat kuota.
3. Simpan di `public/audio/` (contoh: `public/audio/rain.mp3`, `public/audio/thunder.mp3`).
4. Gunakan helper `tryLoadOptionalAudio('./audio/rain.mp3')` di `src/systems/audio.js`.

---

## 5. Tips Performa GitHub Pages
- Selalu gunakan path relatif `./models/...` atau `./audio/...` (bukan `/models/...`) agar aman di sub-path repository GitHub Pages.
- Jaga total ukuran aset di bawah **15–20 MB** supaya loading di HP tetap cepat.
- Jangan lupa aktifkan `Settings → Pages → Source: GitHub Actions` saat siap deploy.
