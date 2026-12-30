# 公開対象をローカルで確認する。ネットワーク操作・Gitの変更はしない。
$ErrorActionPreference = 'Stop'
Push-Location (Join-Path $PSScriptRoot '..')
try {
    $rules = @(Get-Content -LiteralPath .vercelignore | Where-Object { $_ -and $_ -notmatch '^#' })
    $list = [regex]::Match((Get-Content sw.js -Raw), 'STATIC_CACHE\s*=\s*\[([^\]]+)\]')
    if (!$list.Success) { throw 'STATIC_CACHE が見つかりません' }
    $assets = [regex]::Matches($list.Groups[1].Value, "'\./([^']+)'") |
        ForEach-Object { $_.Groups[1].Value }
    $files = @($assets) + @('sw.js','vercel.json')
    foreach ($file in $files) {
        if ($file -cnotmatch '^(index\.html|style\.css|manifest\.json|icon\.png|sw\.js|vercel\.json|js/[a-z0-9-]+\.js)$' -or
            !(Test-Path -LiteralPath $file -PathType Leaf)) {
            throw "配信リストと実ファイルを照合してください $file"
        }
    }
    # 親フォルダを許可した直後に中身を再び除外する。順序も検査する。
    $expected = @('/*') + @($files | Where-Object { $_ -notlike 'js/*' } | ForEach-Object { "!/$_" }) +
        @('!/js/', '/js/*') + @($files | Where-Object { $_ -like 'js/*' } | ForEach-Object { "!/$_" })
    if (($rules -join "`n") -cne ($expected -join "`n")) {
        throw '.vercelignore に余分な許可、欠落、または順序の違いがあります'
    }
    Write-Host 'OK 配信対象を確認しました'
    $tracked = git -c core.quotePath=false ls-files
    if ($LASTEXITCODE -ne 0) { throw 'Git追跡対象を確認できません' }
    $private = $tracked | Where-Object {
        $_ -cne 'icon.png' -and $_ -match '(^|/)(\.env($|\.)|\.claude/|\.vercel/|croquis_backup_)|\.(zip|sut|png|jpe?g|heic|webp|psd|clip)$'
    }
    if ($private) {
        Write-Warning 'Gitの追跡対象にローカル設定または素材が含まれています。リポジトリ公開前に確認してください。'
        $private | Write-Output
        exit 1
    }
} finally {
    Pop-Location
}
