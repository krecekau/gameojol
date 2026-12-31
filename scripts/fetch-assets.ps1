# fetch-assets.ps1 — Unduh otomatis tekstur PBR 1K CC0 GRATIS dari Poly Haven ke public/textures/
# 100% gratis, CC0, tanpa watermark, tanpa login!
$ErrorActionPreference = "Stop"

Write-Host "=== Mengunduh Tekstur PBR 1K CC0 (Poly Haven) ===" -ForegroundColor Cyan

$assets = @(
    @{ id = "asphalt_02";        folder = "asphalt" },
    @{ id = "plaster_brick_01";  folder = "wall" },
    @{ id = "clay_roof_tiles";   folder = "roof" },
    @{ id = "concrete_pavement"; folder = "sidewalk" },
    @{ id = "grass_ground";      folder = "ground" }
)

$baseDir = Join-Path (Get-Location) "public\textures"
New-Item -ItemType Directory -Force -Path $baseDir | Out-Null

function Get-FileUrl($filesJson, $mapKey) {
    $node = $filesJson.$mapKey
    if (-not $node) { return $null }
    if ($node.'1k' -and $node.'1k'.jpg -and $node.'1k'.jpg.url) { return $node.'1k'.jpg.url }
    if ($node.'1k' -and $node.'1k'.png -and $node.'1k'.png.url) { return $node.'1k'.png.url }
    return $null
}

foreach ($a in $assets) {
    $outFolder = Join-Path $baseDir $a.folder
    New-Item -ItemType Directory -Force -Path $outFolder | Out-Null
    Write-Host "`n[$($a.folder)] Mengambil metadata $($a.id)..." -ForegroundColor Yellow

    try {
        $apiUrl = "https://api.polyhaven.com/files/$($a.id)"
        $meta = Invoke-RestMethod -Uri $apiUrl -Headers @{ "User-Agent" = "OjolMalamAssetFetcher/1.0" }

        $mapDownloads = @(
            @{ key = "Diffuse"; out = "color.jpg" },
            @{ key = "Rough";   out = "roughness.jpg" },
            @{ key = "nor_gl";  out = "normal.jpg" }
        )

        foreach ($m in $mapDownloads) {
            $dlUrl = Get-FileUrl $meta $m.key
            if ($dlUrl) {
                $dest = Join-Path $outFolder $m.out
                Invoke-WebRequest -Uri $dlUrl -OutFile $dest -UseBasicParsing
                Write-Host "  [OK] $($m.out)" -ForegroundColor Green
            } else {
                Write-Host "  [-] $($m.key) tidak tersedia di 1k jpg/png, dilewati." -ForegroundColor DarkGray
            }
        }
    } catch {
        Write-Host "  [!] Gagal mengunduh $($a.id): $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`nSelesai! Refresh Vite (Ctrl+R) dan tekstur PBR asli dari Poly Haven akan otomatis terpakai." -ForegroundColor Green
Write-Host "Catatan: Game tetap aman berjalan dengan fallback prosedural jika ada file yang belum diunduh." -ForegroundColor Cyan
