# 发布 dsh-user-only-chat 到 npm，并做一遍发布后验证。
# 用法：在真实终端里执行（不要通过非交互的后台进程，npm login 需要 TTY）
#   pwsh -File publish\npm-publish.ps1
# 已经登录过会跳过 login，直接发布。

$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)

Write-Host "包目录: $(Get-Location)" -ForegroundColor Cyan

$pkg = Get-Content package.json -Raw | ConvertFrom-Json
Write-Host "包名: $($pkg.name)  版本: $($pkg.version)"

# 1. 登录状态
$who = $null
try { $who = (npm whoami 2>$null) } catch { $who = $null }
if ([string]::IsNullOrWhiteSpace($who)) {
  Write-Host "未登录，开始 npm login（浏览器授权）..." -ForegroundColor Yellow
  npm login
  if ($LASTEXITCODE -ne 0) { Write-Host "登录失败，终止。" -ForegroundColor Red; exit 1 }
  $who = (npm whoami)
} else {
  Write-Host "已登录为 $who"
}

# 2. 发布前核对：包名是否被占用、repository 是否指回仓库
try {
  Invoke-WebRequest -Uri "https://registry.npmjs.org/$($pkg.name)" -UseBasicParsing -TimeoutSec 15 | Out-Null
  Write-Host "注意：$($pkg.name) 在 registry 上已存在，本次发布会覆盖同名版本（同版本号会被拒绝）。" -ForegroundColor Yellow
} catch {
  Write-Host "包名可用（registry 返回 404）" -ForegroundColor Green
}
if ($pkg.repository.url -notmatch 'github\.com/[^/]+/') {
  Write-Host "警告：repository.url 看起来不是 GitHub 仓库，市场无法把 npm 包映射回仓库。" -ForegroundColor Yellow
}

# 3. 打包自检
npm publish --dry-run 2>&1 | Select-String 'total files|package size|filename'
if ($LASTEXITCODE -ne 0) { Write-Host "dry-run 失败，终止。" -ForegroundColor Red; exit 1 }

# 4. 发布
Write-Host "开始发布..." -ForegroundColor Cyan
npm publish --access public
if ($LASTEXITCODE -ne 0) { Write-Host "发布失败（若提示 OTP，加 --otp=<6位码> 重试）。" -ForegroundColor Red; exit 1 }

# 5. 验证
Write-Host "`n验证 published 版本..." -ForegroundColor Cyan
npm view $pkg.name version
npm view $pkg.name repository.url
npm view $pkg.name exports --json
Write-Host "`n完成。市场索引每天刷新一次，之后该条目会从 GitHub-only 变成带 npm 默认版本。" -ForegroundColor Green
