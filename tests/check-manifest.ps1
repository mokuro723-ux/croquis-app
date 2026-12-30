# check-manifest.ps1 — 「3点セット」の整合チェック
# index.html が読み込む js/css・sw.js の STATIC_CACHE・ディスク上の実ファイルの三者が一致しているか確認する。
# 使い方: リポジトリ直下で `powershell -ExecutionPolicy Bypass -File tests/check-manifest.ps1` を実行する。

$ErrorActionPreference = 'Stop'

$repoRoot = Join-Path $PSScriptRoot '..'
$indexPath = Join-Path $repoRoot 'index.html'
$swPath = Join-Path $repoRoot 'sw.js'

$indexContent = Get-Content -Raw $indexPath
$setA = New-Object System.Collections.Generic.HashSet[string]

[regex]::Matches($indexContent, '<script\s+src="([^"]+)"') | ForEach-Object {
    $p = $_.Groups[1].Value
    if ($p -notmatch '^https?://') { $setA.Add($p.TrimStart('./')) | Out-Null }
}
[regex]::Matches($indexContent, '<link\s+[^>]*href="([^"]+\.css)"') | ForEach-Object {
    $p = $_.Groups[1].Value
    if ($p -notmatch '^https?://') { $setA.Add($p.TrimStart('./')) | Out-Null }
}

$swContent = Get-Content -Raw $swPath
$setB = New-Object System.Collections.Generic.HashSet[string]
$excludeFromB = @('index.html', 'manifest.json', 'icon.png')
if ($swContent -match 'STATIC_CACHE\s*=\s*\[([\s\S]*?)\]') {
    $body = $matches[1]
    [regex]::Matches($body, "'\./([^']+)'") | ForEach-Object {
        $p = $_.Groups[1].Value
        if ($excludeFromB -notcontains $p) { $setB.Add($p) | Out-Null }
    }
}

$warnings = New-Object System.Collections.Generic.List[string]

foreach ($p in $setA) {
    if (-not $setB.Contains($p)) { $warnings.Add("警告: STATIC_CACHE に未登録: $p") }
}
foreach ($p in $setB) {
    if (-not $setA.Contains($p)) { $warnings.Add("警告: index.html から参照されていない: $p") }
}

$allPaths = New-Object System.Collections.Generic.HashSet[string]
foreach ($p in $setA) { $allPaths.Add($p) | Out-Null }
foreach ($p in $setB) { $allPaths.Add($p) | Out-Null }
foreach ($p in $allPaths) {
    $fullPath = Join-Path $repoRoot $p
    if (-not (Test-Path $fullPath)) { $warnings.Add("警告: ファイルが存在しない: $p") }
}

if ($warnings.Count -eq 0) {
    Write-Host "OK: index.html / STATIC_CACHE / 実ファイル は一致しています"
    exit 0
} else {
    foreach ($w in $warnings) { Write-Host $w }
    exit 1
}
