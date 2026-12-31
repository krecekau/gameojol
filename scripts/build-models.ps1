# build-models.ps1 — Auto-deteksi semua versi Blender (3.x / 4.x / 5.x+) & ekspor 5 model .glb sekaligus
$ErrorActionPreference = "Stop"

Write-Host "=== Build Semua Model .glb (Blender) ===" -ForegroundColor Cyan

$blenderExe = $null
$cmd = Get-Command "blender" -ErrorAction SilentlyContinue
if ($cmd) {
    $blenderExe = $cmd.Source
} elseif (Test-Path "C:\Program Files\Blender Foundation") {
    $blenderExe = Get-ChildItem "C:\Program Files\Blender Foundation" -Filter "blender.exe" -Recurse -ErrorAction SilentlyContinue |
        Sort-Object FullName -Descending |
        Select-Object -First 1 -ExpandProperty FullName
}

if (-not $blenderExe) {
    Write-Host "[!] Blender belum ditemukan di PC ini." -ForegroundColor Yellow
    Write-Host "    Instal gratis: winget install BlenderFoundation.Blender" -ForegroundColor Cyan
    exit 1
}

Write-Host "[OK] Menggunakan Blender: $blenderExe" -ForegroundColor Green
& $blenderExe --background --python ".\scripts\build_assets_blender.py"

Write-Host "`nSelesai! Cek folder public\models\ (motor.glb, ghost.glb, warung.glb, house.glb, tree.glb)." -ForegroundColor Green
Write-Host "Refresh Vite (Ctrl+R) untuk melihat hasilnya di game." -ForegroundColor Cyan
