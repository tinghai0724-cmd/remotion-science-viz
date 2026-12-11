#requires -Version 7.0
<#
.SYNOPSIS
  渲染 Remotion 成片并强制校验关键参数，防止静默出 yuvj420p / 帧数不对。

.EXAMPLE
  # 单帧（改视觉时秒级反馈）
  ./render-check.ps1 -ProjectDir C:\work\my-video -Composition SteppedLeader -Still -Frame 200

.EXAMPLE
  # 出片并校验帧数
  ./render-check.ps1 -ProjectDir C:\work\my-video -Composition SteppedLeader -ExpectFrames 300
#>
param(
  [Parameter(Mandatory = $true)][string]$ProjectDir,
  [Parameter(Mandatory = $true)][string]$Composition,
  [string]$Out = "out/final.mp4",
  [int]$Concurrency = 4,
  [string]$Chrome = "C:\Program Files\Google\Chrome\Application\chrome.exe",
  [int]$ExpectFrames = 0,
  [switch]$Still,
  [int]$Frame = 0
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path (Join-Path $ProjectDir 'package.json'))) {
  throw "找不到 package.json：$ProjectDir"
}

$chromeArgs = @()
if (Test-Path $Chrome) { $chromeArgs = @("--browser-executable=$Chrome") }
else { Write-Warning "未找到 Chrome：$Chrome，将回退到 Remotion 自带的 Headless Shell" }

Push-Location $ProjectDir
try {
  if ($Still) {
    $png = Join-Path 'out' ("still-$Frame.png")
    & npx.cmd remotion still $Composition $png --frame=$Frame --overwrite @chromeArgs
    if ($LASTEXITCODE -ne 0) { throw "静帧渲染失败（exit $LASTEXITCODE）" }
    Write-Host "OK  $png" -ForegroundColor Green
    return
  }

  & npx.cmd remotion render $Composition $Out --concurrency=$Concurrency @chromeArgs
  if ($LASTEXITCODE -ne 0) { throw "渲染失败（exit $LASTEXITCODE）" }

  if (-not (Test-Path $Out)) { throw "渲染结束但没有产出文件：$Out" }

  $probe = & ffprobe -v error -select_streams v:0 `
    -show_entries stream=pix_fmt,nb_frames,width,height -show_entries format=duration `
    -of default=nw=1 $Out
  $map = @{}
  foreach ($line in $probe) {
    $kv = $line -split '=', 2
    if ($kv.Count -eq 2) { $map[$kv[0]] = $kv[1] }
  }

  Write-Host ("{0}  {1}x{2}  {3}f  {4}s  {5}" -f $Out, $map['width'], $map['height'], $map['nb_frames'], $map['duration'], $map['pix_fmt'])

  $fail = @()
  if ($map['pix_fmt'] -ne 'yuv420p') {
    $fail += "pix_fmt=$($map['pix_fmt'])，应为 yuv420p（full-range 的 yuvj420p 会压掉暗部，检查 remotion.config.ts 的 setVideoImageFormat 是否为 png）"
  }
  if ($ExpectFrames -gt 0 -and [int]$map['nb_frames'] -ne $ExpectFrames) {
    $fail += "nb_frames=$($map['nb_frames'])，应为 $ExpectFrames（检查 Composition 的 durationInFrames）"
  }
  if ($fail.Count -gt 0) {
    foreach ($f in $fail) { Write-Error $f }
    exit 1
  }
  Write-Host "校验通过" -ForegroundColor Green
}
finally {
  Pop-Location
}