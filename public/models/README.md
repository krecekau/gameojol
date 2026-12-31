# Spesifikasi Aset `.glb` untuk **Ojol Malam (Jakarta 2099)**

Taruh file `.glb` (disarankan dikompresi dengan **Draco** / **Meshopt** agar ringan di GitHub Pages) ke dalam folder ini. Game akan otomatis memuatnya dan memakai fallback prosedural jika file belum tersedia.

| Nama File | Objek | Skala & Ukuran Disarankan | Polycount Ideal | Catatan Arah (Three.js) |
| :--- | :--- | :--- | :--- | :--- |
| `motor.glb` | Motor matic ojol + driver | Panjang `1.8 – 2.0 m`, tinggi `1.7 m` | `3.000 – 12.000 tris` | Depan ke `+Z` (`-Y` di Blender), roda menyentuh `Y = 0` |
| `ghost.glb` | Entitas horor / pocong | Tinggi `2.0 – 2.3 m` | `1.500 – 6.000 tris` | Wajah ke `+Z`, dasar di `Y = 0` |
| `warung.glb` | Warung kaki lima cyberpunk | Lebar `7 – 8 m`, dalam `4.5 m` | `1.500 – 5.000 tris` | Bagian depan menghadap `+Z` |
| `house.glb` | Rumah / ruko kampung | Lebar `8 m`, tinggi `4.5 – 6 m` | `1.500 – 5.000 tris` | Pintu menghadap `+Z` |
| `tree.glb` | Pohon beringin / tropis | Tinggi `6 – 8 m` | `1.000 – 4.000 tris` | Pangkal batang tepat di `Y = 0` |
| `npc.glb` | NPC pejalan kaki | Tinggi `1.7 m` | `1.000 – 3.500 tris` | Siap animasi walk cycle (`AnimationClip`) |

## Perintah Kompresi Draco (Opsional)
```powershell
npx @gltf-transform/cli optimize input.glb public/models/motor.glb --compress draco --texture-compress webp
```

Atau buat langsung 5 model awal dari Blender menggunakan:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\build-models.ps1
```
