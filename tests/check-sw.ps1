# check-sw.ps1 — CACHE_NAME 上げ忘れチェック
# 使い方: リポジトリ直下で `powershell -ExecutionPolicy Bypass -File tests/check-sw.ps1` を実行し、
# コミット前に配信ファイルの変更と CACHE_NAME の更新有無を確認する。

$ErrorActionPreference = 'Stop'
$repoRoot = Join-Path $PSScriptRoot '..'
Push-Location $repoRoot
try {
    # STATIC_CACHE に列挙されたファイルが実在するか確認。
    # 存在しないファイルが1つでもあるとSWのインストールが失敗し、オフライン起動不能になる。
    $sw = Get-Content sw.js -Raw
    $listMatch = [regex]::Match($sw, 'STATIC_CACHE\s*=\s*\[([^\]]*)\]')
    $urls = [regex]::Matches($listMatch.Groups[1].Value, "'\./([^']+)'") | ForEach-Object { $_.Groups[1].Value }
    $missing = @($urls | Where-Object { -not (Test-Path (Join-Path $repoRoot $_)) })
    if ($missing.Count -gt 0) {
        Write-Host "警告: sw.js の STATIC_CACHE にあるファイルが見つかりません（オフライン起動が壊れます）"
        foreach ($f in $missing) { Write-Host " - $f" }
        exit 1
    }

    $changed = git diff --name-only HEAD |
        Where-Object { $_ -match '\.(js|css|html)$' } |
        Where-Object { $_ -notmatch '^tests/' -and $_ -notmatch '^docs/' }

    if (-not $changed) {
        Write-Host "OK: 配信ファイルの変更はありません"
        exit 0
    }

    $pattern = "(?m)^const CACHE_NAME = 'croquis-timer-v(\d+)';"
    $previous = [regex]::Match((git show HEAD:sw.js | Out-String), $pattern)
    $current = [regex]::Match($sw, $pattern)
    $cacheNameChanged = $previous.Success -and $current.Success -and
        ([int]$current.Groups[1].Value -gt [int]$previous.Groups[1].Value)

    if ($cacheNameChanged) {
        Write-Host "OK: CACHE_NAME が変更されています"
        exit 0
    } else {
        Write-Host "警告: 配信ファイルが変更されていますが sw.js の CACHE_NAME が上がっていません"
        foreach ($f in $changed) { Write-Host " - $f" }
        exit 1
    }
} finally {
    Pop-Location
}
