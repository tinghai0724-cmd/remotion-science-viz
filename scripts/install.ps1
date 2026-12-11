#requires -Version 5.1
<#
.SYNOPSIS
  把 remotion-science-viz 装进本机各个 agent 的 skill 目录，并可选地生成一个能直接跑的工程。

.DESCRIPTION
  做的事情很单纯：把仓库放进 agent 认的 skills 根目录（每个 agent 一个子目录名 = skill name）。
  已存在且是同一仓库的工作树时走 git pull，不是 git 仓库时跳过并提示，绝不覆盖本地改动。

  -Project 会额外从 assets\remotion-project 复制一份骨架到指定目录、装依赖、渲染一帧做冒烟测试。

.EXAMPLE
  # 自动探测本机所有 skill 根目录并装进去
  ./install.ps1

.EXAMPLE
  # 装到指定根目录，同时生成工程并验证能出图
  ./install.ps1 -Roots "$env:USERPROFILE\.agents\skills" -Project C:\work\my-viz

.EXAMPLE
  # 从本地已有目录安装（离线、或想装正在改的版本）
  ./install.ps1 -FromLocal "D:\src\remotion-science-viz"
#>
param(
  [string[]]$Roots,
  [string]$Project,
  [string]$FromLocal,
  [string]$Repo = "https://github.com/tinghai0724-cmd/remotion-science-viz.git",
  [string]$Branch = "main",
  [switch]$SkipNpmInstall,
  [switch]$Force,
  [int]$SmokeFrame = 200
)

$ErrorActionPreference = 'Stop'
$SkillName = 'remotion-science-viz'

function Get-GitExe {
  $cmd = Get-Command git -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  foreach ($p in @("$env:ProgramFiles\Git\cmd\git.exe", "${env:ProgramFiles(x86)}\Git\cmd\git.exe")) {
    if (Test-Path $p) { return $p }
  }
  return $null
}

function Get-DefaultRoots {
  # 只返回本机真实存在的根目录；一个都没有时退到 .agents\skills
  $map = @(
    @{ Name = 'Claude Code'; Path = Join-Path $env:USERPROFILE '.claude\skills' },
    @{ Name = 'Agent Skills 通用'; Path = Join-Path $env:USERPROFILE '.agents\skills' },
    @{ Name = '豆包 用户级'; Path = Join-Path $env:USERPROFILE 'Doubao\skills' },
    @{ Name = '豆包 agent_mode'; Path = 'C:\Users\Administrator\AppData\Local\Doubao\User Data\Default\.doubao\agent_mode\workspace\.user_skills' }
  )
  $found = @($map | Where-Object { Test-Path $_.Path })
  if ($found.Count -eq 0) {
    $fallback = Join-Path $env:USERPROFILE '.agents\skills'
    New-Item -ItemType Directory -Force -Path $fallback | Out-Null
    $found = @(@{ Name = 'Agent Skills 通用（新建）'; Path = $fallback })
  }
  return $found
}

function Install-One {
  param([string]$Root, [string]$Git)

  if (-not (Test-Path $Root)) { New-Item -ItemType Directory -Force -Path $Root | Out-Null }
  $target = Join-Path $Root $SkillName

  # 防止 -Force 把正在运行的这份 skill 自己删掉
  $selfRoot = Split-Path -Parent $PSScriptRoot
  if (Test-Path $target) {
    $a = (Resolve-Path $target).Path.TrimEnd('\')
    $b = (Resolve-Path $selfRoot).Path.TrimEnd('\')
    if ($a -eq $b) { return "跳过（目标就是当前 skill 目录本身）：$target" }
  }

  if (Test-Path $target) {
    if ($Force -and -not $FromLocal) {
      # 明确要求重装：删掉镜像目录重来（不动 skill 源目录本身）
      Remove-Item $target -Recurse -Force
    }
    else {
      $isRepo = Test-Path (Join-Path $target '.git')
      if ($FromLocal) { return "跳过（已存在，未覆盖）：$target" }
      if ($isRepo -and $Git) {
        & $Git -C $target rev-parse --abbrev-ref HEAD > $null 2>&1
        if ($LASTEXITCODE -eq 0) {
          & $Git -C $target pull --ff-only origin $Branch 2>&1 | Out-Null
          if ($LASTEXITCODE -eq 0) { return "已更新（git pull）：$target" }
          return "跳过（已有本地改动或分叉）：$target"
        }
      }
      return "跳过（已存在且不是仓库工作树，加 -Force 可重装）：$target"
    }
  }

  if ($FromLocal) {
    Copy-Item -Recurse -Force $FromLocal $target
    return "已从本地复制：$target"
  }

  if ($Git) {
    $out = & $Git clone --depth 1 --branch $Branch $Repo $target 2>&1
    if ($LASTEXITCODE -eq 0) { return "已克隆：$target" }
    $reason = ($out | ForEach-Object { $_.ToString() } | Where-Object { $_ -match 'fatal|error' } | Select-Object -First 1)
    Write-Warning "git clone 失败，改用 zip 下载。原因：$reason"
    # 清掉 clone 留下的半成品，避免和 zip 内容混在一起
    if (Test-Path $target) { Remove-Item $target -Recurse -Force -ErrorAction SilentlyContinue }
  }

  # 兜底：没有 git 或 clone 失败，直接拿 zip
  $zip = Join-Path $env:TEMP "$SkillName.zip"
  $url = "https://codeload.github.com/tinghai0724-cmd/$SkillName/zip/refs/heads/$Branch"
  Invoke-WebRequest -Uri $url -OutFile $zip -UseBasicParsing
  $tmp = Join-Path $env:TEMP "$SkillName-extract"
  if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
  Expand-Archive -Path $zip -DestinationPath $tmp -Force
  $inner = Get-ChildItem $tmp -Directory | Select-Object -First 1
  Copy-Item -Recurse -Force $inner.FullName $target
  Remove-Item $zip, $tmp -Recurse -Force -ErrorAction SilentlyContinue
  return "已解压安装：$target"
}

# ---- 1. 安装到各 skill 根目录 ----
$git = Get-GitExe
if (-not $git) { Write-Warning "未找到 git，将改用 zip 下载安装" }

if ($Roots) {
  $targets = @($Roots | ForEach-Object { @{ Name = '自定义'; Path = $_ } })
} else {
  $targets = Get-DefaultRoots
}

Write-Host "`n=== 安装 $SkillName ===" -ForegroundColor Cyan
$results = @()
foreach ($t in $targets) {
  $msg = Install-One -Root $t.Path -Git $git
  $results += [pscustomobject]@{ Agent = $t.Name; Root = $t.Path; Result = $msg }
}
$installed = 0
foreach ($r in $results) {
  $color = 'Green'
  if ($r.Result -like '跳过*') { $color = 'Yellow' } else { $installed++ }
  Write-Host ("  [{0}] {1}" -f $r.Agent, $r.Result) -ForegroundColor $color
}
Write-Host "  本次安装/更新 $installed 处" -ForegroundColor DarkGray

# ---- 2. 校验 SKILL.md ----
$checkPaths = @($targets | ForEach-Object { Join-Path $_.Path $SkillName })
$ok = 0
foreach ($p in $checkPaths) {
  $md = Join-Path $p 'SKILL.md'
  if (Test-Path $md) {
    $head = Get-Content $md -TotalCount 12 -Encoding UTF8
    $hasName = ($head -match "^name:\s*$SkillName").Count -gt 0
    if ($hasName) { $ok++ } else { Write-Warning "frontmatter 里没有 name: $SkillName（$md）" }
  }
}
Write-Host "SKILL.md 校验：$ok / $($checkPaths.Count) 个位置可被识别" -ForegroundColor $(if($ok -eq $checkPaths.Count){'Green'}else{'Yellow'})

# ---- 3. 可选：生成并验证工程 ----
if ($Project) {
  Write-Host "`n=== 生成工程 $Project ===" -ForegroundColor Cyan
  $src = Join-Path $checkPaths[0] 'assets\remotion-project'
  if (-not (Test-Path $src)) { throw "找不到骨架：$src" }
  if (Test-Path $Project) {
    Write-Warning "目标目录已存在，只补齐缺失文件，不覆盖：$Project"
    Copy-Item (Join-Path $src '*') $Project -Recurse -Force
  } else {
    New-Item -ItemType Directory -Force -Path $Project | Out-Null
    Copy-Item (Join-Path $src '*') $Project -Recurse -Force
  }

  Push-Location $Project
  try {
    if (-not $SkipNpmInstall -and -not (Test-Path 'node_modules')) {
      Write-Host "npm install（首次约 240 个包）…" -ForegroundColor DarkGray
      & npm.cmd install --no-audit --no-fund 2>&1 | Select-Object -Last 3 | Write-Host
      if ($LASTEXITCODE -ne 0) { throw "npm install 失败（exit $LASTEXITCODE）" }
    }
    $renderCheck = Join-Path $checkPaths[0] 'scripts\render-check.ps1'
    & $renderCheck -ProjectDir $Project -Composition SteppedLeader -Still -Frame $SmokeFrame
    Write-Host "`n工程可用：$Project" -ForegroundColor Green
    if ((Test-Path (Join-Path $Project 'out')) -and -not (Test-Path (Join-Path $Project '.gitignore'))) {
      Set-Content -Path (Join-Path $Project '.gitignore') -Value "node_modules/`nout/`n*.mp4`n*.png"
    }
  }
  finally { Pop-Location }
}

exit 0