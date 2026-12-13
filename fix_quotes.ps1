$path = 'C:\Users\Amar\Antigravity\Cinebox\cinebox\src\app\signup\page.tsx'
$content = Get-Content -LiteralPath $path -Raw
$content = $content -replace '[â€œâ€]', '"'
$content = $content -replace '[â€”]', '—'
Set-Content -LiteralPath $path -Value $content -Encoding UTF8
Write-Host 'Done'
