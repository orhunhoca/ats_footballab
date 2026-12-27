# Ofis paneline "kim calisiyor" bilgisini yazar. Hata olsa da ofisi durdurmaz.
try {
  $olay = [Console]::In.ReadToEnd() | ConvertFrom-Json
  $panel = Join-Path $PSScriptRoot "..\..\panel"
  $json = Join-Path $panel "durum.json"
  $kilit = New-Object System.Threading.Mutex($false, "FootbalLabOfisDurum")
  [void]$kilit.WaitOne(3000)
  try {
    $durum = @{}
    if ((Test-Path $json) -and $olay.hook_event_name -ne "SessionStart") {
      (Get-Content $json -Raw | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $durum[$_.Name] = [int]$_.Value }
    }
    $ad = [string]$olay.agent_type
    switch ($olay.hook_event_name) {
      "UserPromptSubmit" { $durum["yonetici"] = 1 }
      "Stop"             { $durum = @{} }
      "SubagentStart"    { if ($ad) { $durum[$ad] = 1 + [int]$durum[$ad] } }
      "SubagentStop"     { if ($ad) { $durum[$ad] = [Math]::Max(0, [int]$durum[$ad] - 1) } }
    }
    $metin = ConvertTo-Json $durum -Compress
    Set-Content -Path $json -Value $metin -Encoding ASCII
    Set-Content -Path (Join-Path $panel "durum.js") -Value "window.OFIS_DURUM = $metin;" -Encoding ASCII
  } finally { $kilit.ReleaseMutex() }
} catch {}
exit 0
