# Kurulumu denetler; hicbir seyi degistirmez.
$hedef = Join-Path $HOME "FootbalLab-Ofis"
function Bak([string]$ad, [bool]$iyi, [string]$cozum) {
  if ($iyi) { Write-Host "[TAMAM] $ad" -ForegroundColor Green }
  else { Write-Host "[EKSIK] $ad -> $cozum" -ForegroundColor Red }
}
Write-Host "FootbalLab Ofis kurulum kontrolu"
$claude = Join-Path $HOME ".local\bin\claude.exe"
$bul = Get-Command claude -ErrorAction SilentlyContinue
Bak "Claude Code kurulu" ((Test-Path $claude) -or [bool]$bul) "KUR dosyasini calistirin"
foreach ($d in "CLAUDE.md", "BASLAT.bat", "PANEL.bat", "panel-sunucu.ps1", "panel\panel.html", ".claude\settings.json", ".claude\agents\koordinator.md", "bilgi\okul.md") {
  Bak "Dosya: $d" (Test-Path (Join-Path $hedef $d)) "KUR dosyasini yeniden calistirin"
}
$s = Join-Path $hedef "panel-sunucu.ps1"
Bak "Panel guncel surum" ((Test-Path $s) -and (Get-Content $s -Raw) -like "*47810*") "Yeni zip icindeki KUR dosyasini calistirin"
$masa = [Environment]::GetFolderPath("Desktop")
foreach ($k in "FootbalLab Ofis", "FootbalLab Ofis Paneli") {
  Bak "Masaustu simgesi: $k" (Test-Path (Join-Path $masa "$k.lnk")) "KUR dosyasini yeniden calistirin"
}
$acik = @([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | Where-Object { $_.Port -eq 8765 }).Count -gt 0
if ($acik) { Write-Host "[BILGI] 8765 numarali kapida bir program calisiyor. Yeni panel bunu kullanmaz, sorun olmaz." -ForegroundColor Yellow }
Write-Host "Bitti. EKSIK yazan satir varsa bu pencerenin fotografini gonderin."
