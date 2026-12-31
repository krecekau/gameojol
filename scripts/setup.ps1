# setup.ps1 — Cek prerequisite, install dependencies, dan buat .env awal untuk Ojol Malam
$ErrorActionPreference = "Stop"

Write-Host "=== Setup Ojol Malam ===" -ForegroundColor Cyan

function Check-Tool($name, $installHint) {
    if (-not (Get-Command $name -ErrorAction SilentlyContinue)) {
        Write-Host "[!] '$name' belum terinstal. $installHint" -ForegroundColor Yellow
        return $false
    }
    $ver = & $name --version 2>$null | Select-Object -First 1
    Write-Host "[OK] $name -> $ver" -ForegroundColor Green
    return $true
}

$hasNode = Check-Tool "node" "Unduh dari https://nodejs.org/ (LTS)."
$hasNpm  = Check-Tool "npm"  "Ikut terinstal bersama Node.js."
$hasGit  = Check-Tool "git"  "Unduh dari https://git-scm.com/."
$null    = Check-Tool "gh"   "Opsional: winget install GitHub.cli"

if (-not ($hasNode -and $hasNpm)) {
    throw "Node.js dan npm wajib terinstal sebelum melanjutkan."
}

if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[OK] File .env dibuat dari .env.example" -ForegroundColor Green
}

Write-Host "`nMenginstal dependencies npm..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { throw "npm install gagal." }

Write-Host "`nSetup selesai! Jalankan .\scripts\dev.ps1 untuk mulai uji coba lokal." -ForegroundColor Green
