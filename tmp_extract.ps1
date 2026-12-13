$ErrorActionPreference = "Stop"
$out = "C:\Users\Amar\Antigravity\Cinebox\cinebox\tmp_auth_extract.txt"
" " | Out-File $out
Get-ChildItem -Recurse ".next" -Filter *.map | ForEach-Object {
  $raw = Get-Content -Raw $_.FullName
  if ($raw -match '"sourcesContent"') {
    try {
      $j = $raw | ConvertFrom-Json
    } catch {
      continue
    }
    if ($j.sources) {
      for ($i = 0; $i -lt $j.sources.Count; $i++) {
        $sc = $null
        if ($j.sourcesContent -and $j.sourcesContent[$i]) { $sc = $j.sourcesContent[$i] }
        if ($sc -and ($sc -match "LoginForm|SignupForm|FEATURES|24h Stories")) {
          "$($_.FullName) :: $($j.sources[$i])" | Out-File $out -Append
        }
      }
    }
  }
}
Get-Content $out
