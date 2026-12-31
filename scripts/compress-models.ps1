# compress-models.ps1 — Auto-kompres semua file .glb di public/models/
# Menggunakan @gltf-transform/cli (otomatis via npx) atau gltfpack (jika terpasang).
# File asli dicadangkan ke public/models/_raw/ sebelum dikompres.
$ErrorActionPreference = "Stop"

$modelsDir = Join-Path (Get-Location) "public\models"
$rawDir = Join-Path $modelsDir "_raw"

if (-not (Test-Path $modelsDir)) {
    Write-Host "[!] Folder public/models belum ada." -ForegroundColor Yellow
    exit 1
}

$glbFiles = Get-ChildItem -Path $modelsDir -Filter "*.glb" -File
if ($glbFiles.Count -eq 0) {
    Write-Host "[!] Tidak ada file .glb ditemukan di public/models/." -ForegroundColor Yellow
    exit 0
}

New-Item -ItemType Directory -Force -Path $rawDir | Out-Null
$hasGltfpack = Get-Command "gltfpack" -ErrorAction SilentlyContinue

Write-Host "=== Kompresi Model .glb (Ojol Malam) ===" -ForegroundColor Cyan

foreach ($f in $glbFiles) {
    $backupPath = Join-Path $rawDir $f.Name
    if (-not (Test-Path $backupPath)) {
        Copy-Item -Path $f.FullName -Destination $backupPath
    }

    $beforeKB = [math]::Round($f.Length / 1KB, 1)
    $tmpOut = "$($f.FullName).opt.glb"

    try {
        if ($hasGltfpack) {
            Write-Host "[$($f.Name)] Mengompres dengan gltfpack..." -ForegroundColor Yellow
            & gltfpack -i $backupPath -o $tmpOut -cc -tc -si 0.9 | Out-Null
        } else {
            Write-Host "[$($f.Name)] Mengompres dengan @gltf-transform/cli..." -ForegroundColor Yellow
            & npx --yes @gltf-transform/cli optimize $backupPath $tmpOut --compress draco --texture-compress webp --texture-size 1024 | Out-Null
        }

        if (Test-Path $tmpOut) {
            Move-Item -Path $tmpOut -Destination $f.FullName -Force
            $afterKB = [math]::Round((Get-Item $f.FullName).Length / 1KB, 1)
            Write-Host "  [OK] $beforeKB KB -> $afterKB KB" -ForegroundColor Green
        }
    } catch {
        if (Test-Path $tmpOut) { Remove-Item $tmpOut -Force }
        Write-Host "  [!] Gagal kompres $($f.Name): $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`nSelesai! File asli tersimpan aman di public/models/_raw/." -ForegroundColor Green
