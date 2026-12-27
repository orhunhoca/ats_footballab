# FootbalLab Ofis panel sunucusu: yalniz bu bilgisayardan erisilir (localhost).
# Panelden yazilan isi arka planda Claude Code ile calistirir.
param([int]$Port = 47810, [switch]$TarayiciAcma)
$ErrorActionPreference = "Stop"
$kok = $PSScriptRoot
$panel = Join-Path $kok "panel"
$taslaklar = Join-Path $kok "taslaklar"
$utf8 = New-Object System.Text.UTF8Encoding($false)
try { [Console]::InputEncoding = $utf8 } catch {}

$claude = Join-Path $HOME ".local\bin\claude.exe"
if (-not (Test-Path $claude)) {
  $bul = Get-Command claude -ErrorAction SilentlyContinue
  if (-not $bul) {
    Write-Host "Claude Code bulunamadi. Once KUR dosyasini calistirin." -ForegroundColor Red
    Read-Host "Kapatmak icin Enter"
    exit 1
  }
  $claude = $bul.Source
}

# Bos bir kapi bulur. Kapi doluysa once bizim panel mi diye bakar; baska programsa sonrakini dener.
$dinleyici = $null
$dolu = @([System.Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() | ForEach-Object { $_.Port })
foreach ($deneme in $Port..($Port + 19)) {
  $adres = "http://localhost:$deneme/"
  if ($dolu -contains $deneme) {
    $bizim = $false
    try { $bizim = (Invoke-WebRequest $adres -UseBasicParsing -TimeoutSec 5).Content -like "*FootbalLab Sanal Ofis*" } catch {}
    if ($bizim) {
      Write-Host "Panel zaten acik: $adres"
      if (-not $TarayiciAcma) { Start-Process $adres }
      exit
    }
    continue
  }
  $aday = New-Object System.Net.HttpListener
  $aday.Prefixes.Add($adres)
  try { $aday.Start(); $dinleyici = $aday; $Port = $deneme; break } catch { }
}
if (-not $dinleyici) {
  Write-Host "Panel acilamadi: bos kapi bulunamadi. Bu pencerenin fotografini gonderin." -ForegroundColor Red
  Read-Host "Kapatmak icin Enter"
  exit 1
}
# Her acilista yeni anahtar: baska web siteleri ofise is gonderemez.
$anahtar = [Guid]::NewGuid().ToString("N")
$is = $null
$oturum = $null

function Yanit($c, [int]$kod, [string]$tur, [byte[]]$veri) {
  $c.Response.StatusCode = $kod
  $c.Response.ContentType = $tur
  $c.Response.Headers.Add("Cache-Control", "no-store")
  $c.Response.OutputStream.Write($veri, 0, $veri.Length)
  $c.Response.Close()
}
function Json($c, $nesne, [int]$kod = 200) {
  Yanit $c $kod "application/json; charset=utf-8" $utf8.GetBytes((ConvertTo-Json $nesne -Compress -Depth 4))
}
function IsiBaslat([string]$metin) {
  $bilgi = New-Object System.Diagnostics.ProcessStartInfo
  $bilgi.FileName = $script:claude
  $arg = "-p --output-format json --permission-mode acceptEdits --strict-mcp-config"
  if ($script:oturum) { $arg += " --resume $($script:oturum)" }
  $bilgi.Arguments = $arg
  $bilgi.WorkingDirectory = $kok
  $bilgi.UseShellExecute = $false
  $bilgi.CreateNoWindow = $true
  $bilgi.RedirectStandardInput = $true
  $bilgi.RedirectStandardOutput = $true
  $bilgi.RedirectStandardError = $true
  $bilgi.StandardOutputEncoding = $utf8
  $bilgi.StandardErrorEncoding = $utf8
  $p = [System.Diagnostics.Process]::Start($bilgi)
  $cikti = $p.StandardOutput.ReadToEndAsync()
  $hata = $p.StandardError.ReadToEndAsync()
  $veri = $utf8.GetBytes($metin)
  $p.StandardInput.BaseStream.Write($veri, 0, $veri.Length)
  $p.StandardInput.BaseStream.Close()
  return @{ surec = $p; cikti = $cikti; hata = $hata }
}
function DurumuSifirla {
  Set-Content -Path (Join-Path $panel "durum.js") -Value "window.OFIS_DURUM = {};" -Encoding ASCII
  Remove-Item (Join-Path $panel "durum.json") -ErrorAction SilentlyContinue
}

DurumuSifirla
Write-Host "FootbalLab Ofis Paneli calisiyor: $adres" -ForegroundColor Green
Write-Host "Paneli kullanirken bu pencereyi KAPATMAYIN (kucultebilirsiniz)."
if (-not $TarayiciAcma) { Start-Process $adres }

while ($dinleyici.IsListening) {
  $bekle = $dinleyici.GetContextAsync()
  while (-not $bekle.Wait(300)) {}
  $c = $bekle.Result
  try {
    $yol = $c.Request.Url.AbsolutePath
    if ($c.Request.UserHostName -ne "localhost:$Port") { Json $c @{ hata = "yasak" } 403; continue }
    if ($yol -eq "/") {
      $html = [IO.File]::ReadAllText((Join-Path $panel "panel.html"), $utf8).Replace("__ANAHTAR__", $anahtar)
      Yanit $c 200 "text/html; charset=utf-8" $utf8.GetBytes($html); continue
    }
    if ($yol -eq "/logo.png") { Yanit $c 200 "image/png" ([IO.File]::ReadAllBytes((Join-Path $panel "logo.png"))); continue }
    if ($yol -eq "/durum.js") {
      $d = Join-Path $panel "durum.js"
      $m = if (Test-Path $d) { Get-Content $d -Raw } else { "window.OFIS_DURUM = {};" }
      Yanit $c 200 "application/javascript" $utf8.GetBytes([string]$m); continue
    }
    if ($c.Request.Headers["X-Ofis"] -ne $anahtar) { Json $c @{ hata = "Sayfayi yenileyin (F5)." } 403; continue }

    $govde = ""
    if ($c.Request.HasEntityBody) {
      $okur = New-Object IO.StreamReader($c.Request.InputStream, $utf8)
      $govde = $okur.ReadToEnd()
    }
    if ($yol -eq "/is" -and $c.Request.HttpMethod -eq "POST") {
      if ($is) { Json $c @{ hata = "Ofis su an bir is uzerinde." } 409; continue }
      $metin = [string](ConvertFrom-Json $govde).metin
      if (-not $metin.Trim()) { Json $c @{ hata = "Bos is." } 400; continue }
      $is = IsiBaslat $metin
      Json $c @{ tamam = $true }
    }
    elseif ($yol -eq "/sonuc") {
      if (-not $is) { Json $c @{ bitti = $true; bos = $true } }
      elseif (-not $is.surec.HasExited) { Json $c @{ bitti = $false } }
      else {
        $ham = $is.cikti.Result
        $yanit = $null
        try { $yanit = ConvertFrom-Json $ham } catch {}
        if ($yanit -and $yanit.result) {
          if ($yanit.session_id -match '^[0-9a-f-]{36}$') { $oturum = $yanit.session_id }
          Json $c @{ bitti = $true; metin = [string]$yanit.result; sorun = [bool]$yanit.is_error }
        } else {
          Json $c @{ bitti = $true; sorun = $true; metin = ("Is tamamlanamadi.`n" + $is.hata.Result + $ham) }
        }
        $is = $null
        DurumuSifirla
      }
    }
    elseif ($yol -eq "/durdur") {
      if ($is) { try { $is.surec.Kill() } catch {}; $is = $null; DurumuSifirla }
      Json $c @{ tamam = $true }
    }
    elseif ($yol -eq "/yeni") { $oturum = $null; Json $c @{ tamam = $true } }
    elseif ($yol -eq "/taslaklar") {
      $liste = @(Get-ChildItem $taslaklar -Filter *.md -File | Sort-Object LastWriteTime -Descending | Select-Object -First 15 | ForEach-Object { $_.Name })
      Json $c @{ dosyalar = $liste }
    }
    elseif ($yol -eq "/taslak") {
      $ad = [IO.Path]::GetFileName([string]$c.Request.QueryString["ad"])
      $dosya = Join-Path $taslaklar $ad
      if ($ad -like "*.md" -and (Test-Path $dosya)) { Json $c @{ metin = [IO.File]::ReadAllText($dosya, $utf8) } }
      else { Json $c @{ hata = "Dosya yok." } 404 }
    }
    else { Json $c @{ hata = "yok" } 404 }
  } catch {
    Write-Host "Hata: $($_.Exception.Message)" -ForegroundColor Red
    try { Json $c @{ hata = "Sunucu hatasi: $($_.Exception.Message)" } 500 } catch {}
  }
}
