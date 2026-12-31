# dev.ps1 — Jalankan server lokal Vite (support akses dari HP lewat Wi-Fi lokal)
param(
    [switch]$HostLan = $true
)
$ErrorActionPreference = "Stop"

Write-Host "=== Menjalankan Ojol Malam (Dev Server) ===" -ForegroundColor Cyan
if ($HostLan) {
    Write-Host "Gunakan URL 'Network' yang muncul untuk tes langsung dari HP di Wi-Fi yang sama." -ForegroundColor Yellow
    npx vite --host
} else {
    npx vite
}
