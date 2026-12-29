param([string]$Editor=$env:COCOS_CREATOR)
if (-not $Editor) {
    $Editor = (Get-Command CocosCreator.exe -ErrorAction Stop).Source
}
$root=(Resolve-Path "$PSScriptRoot\..").Path
$scene=(Get-Content -Raw "$root\assets\CoastRush.scene.meta" | ConvertFrom-Json).uuid
$options="platform=web-mobile;name=web-mobile;buildPath=project://build;startScene=$scene"
& $Editor --project $root --build $options 2>&1 | Out-File -Encoding utf8 "$root\builder.log"
"Exit=$LASTEXITCODE" | Add-Content "$root\builder.log"
