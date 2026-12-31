# deploy.ps1 — Uji build lokal, commit, push, dan verifikasi deploy GitHub Pages
param(
    [string]$Message = "Update Ojol Malam"
)
$ErrorActionPreference = "Stop"

Write-Host "=== Deploy Ojol Malam ke GitHub Pages ===" -ForegroundColor Cyan

Write-Host "1) Menjalankan uji build Vite..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build gagal! Perbaiki error sebelum push." }

Write-Host "2) Menyiapkan git commit & push..." -ForegroundColor Cyan
if (-not (Test-Path ".git")) {
    throw "Folder ini belum menjadi git repository. Jalankan 'git init' dan tambahkan remote origin terlebih dahulu."
}

git add .
$status = git status --porcelain
if ($status) {
    git commit -m $Message
} else {
    Write-Host "Tidak ada perubahan baru untuk di-commit." -ForegroundColor Yellow
}

git push origin main
if ($LASTEXITCODE -ne 0) { throw "git push gagal." }

if (Get-Command "gh" -ErrorAction SilentlyContinue) {
    Write-Host "3) Memeriksa status GitHub Actions..." -ForegroundColor Cyan
    gh run list --limit 3
}

Write-Host "`nPush selesai! GitHub Actions akan otomatis mem-build dan mempublikasikan ke GitHub Pages." -ForegroundColor Green
