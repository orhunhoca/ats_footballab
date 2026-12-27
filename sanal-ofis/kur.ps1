# FootbalLab Sanal Ofis kurulumu (Windows 10)
$ErrorActionPreference = "Stop"
$hedef = Join-Path $env:USERPROFILE "FootbalLab-Ofis"
$bin = Join-Path $env:USERPROFILE ".local\bin"

Write-Host "1/4 Claude Code kontrol ediliyor..."
if (-not (Get-Command claude -ErrorAction SilentlyContinue) -and -not (Test-Path (Join-Path $bin "claude.exe"))) {
  [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
  Invoke-RestMethod https://claude.ai/install.ps1 | Invoke-Expression
}

Write-Host "2/4 Komut yolu ayarlaniyor..."
$yol = [Environment]::GetEnvironmentVariable("Path", "User")
if ((Test-Path (Join-Path $bin "claude.exe")) -and ($yol -notlike "*$bin*")) {
  [Environment]::SetEnvironmentVariable("Path", "$yol;$bin", "User")
}

Write-Host "3/4 Ofis dosyalari kopyalaniyor: $hedef"
# bilgi ve taslaklar klasorlerinde yazdiklariniz korunur; program dosyalari guncellenir.
Get-ChildItem $PSScriptRoot -Recurse -File -Force | ForEach-Object {
  $yeni = Join-Path $hedef $_.FullName.Substring($PSScriptRoot.Length + 1)
  $korunan = $_.FullName.Substring($PSScriptRoot.Length + 1) -match '^(bilgi|taslaklar)[\\/]'
  if (-not ($korunan -and (Test-Path $yeni))) {
    New-Item -ItemType Directory -Force (Split-Path $yeni) | Out-Null
    Copy-Item $_.FullName $yeni -Force
  }
}

Write-Host "4/4 Masaustu kisayollari olusturuluyor..."
$kabuk = New-Object -ComObject WScript.Shell
$masa = [Environment]::GetFolderPath("Desktop")
foreach ($k in @(@("FootbalLab Ofis", "BASLAT.bat"), @("FootbalLab Ofis Paneli", "PANEL.bat"))) {
  $l = $kabuk.CreateShortcut((Join-Path $masa ($k[0] + ".lnk")))
  $l.TargetPath = Join-Path $hedef $k[1]
  $l.WorkingDirectory = $hedef
  $l.Save()
}
Write-Host ""
Write-Host "Kurulum bitti. Masaustundeki 'FootbalLab Ofis' simgesine cift tiklayin." -ForegroundColor Green
