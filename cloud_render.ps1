# Render an episode's frames on GitHub Actions, then download them into <episode>\build\frames.
# Usage:  powershell -ExecutionPolicy Bypass -File cloud_render.ps1 "C:\Users\mohan\Desktop\In this town\11 age grand dad part 2" [-Chunks 10]
# Only story.json and build\timing.json are uploaded (no audio, no music).
param([Parameter(Mandatory = $true)][string]$Episode, [int]$Chunks = 10)
$ErrorActionPreference = 'Stop'
$repo = $PSScriptRoot
function gh { & "C:\Program Files\GitHub CLI\gh.exe" @args }
$slug = ((Split-Path $Episode -Leaf) -replace '[^A-Za-z0-9]+', '-').Trim('-').ToLower()
$dst = Join-Path $repo "episodes\$slug"
# Parallel-safe launch: one session at a time syncs engine, commits, pushes, dispatches and reads the run id.
$mtx = New-Object System.Threading.Mutex($false, 'Global\blockyRenderLaunch')
[void]$mtx.WaitOne()
try {
  New-Item -ItemType Directory -Force (Join-Path $dst 'build') | Out-Null
  Copy-Item (Join-Path $Episode 'story.json') $dst -Force
  Copy-Item (Join-Path $Episode 'build\timing.json') (Join-Path $dst 'build') -Force
  Copy-Item "$env:USERPROFILE\.claude\skills\blocky-shorts\engine\js\*.js" (Join-Path $repo 'engine\js') -Force
  Set-Location $repo
  git add "episodes/$slug" engine/js
  git diff --cached --quiet; if ($LASTEXITCODE -ne 0) { git commit -m "episode $slug (+engine sync)`n`nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" | Out-Null }
  git pull -q --rebase
  git push -q
  Start-Sleep 3
  gh workflow run render-frames -f episode=$slug -f chunks=$Chunks
  Start-Sleep 10
  $id = (gh run list --workflow render-frames --limit 1 --json databaseId --jq '.[0].databaseId')
} finally { $mtx.ReleaseMutex() }
Write-Host "run $id started for $slug ($Chunks chunks)"
gh run watch $id --exit-status --interval 30
$ok = $LASTEXITCODE -eq 0

$tmp = Join-Path $env:TEMP "cloud-frames-$id"
if (Test-Path $tmp) { Remove-Item -Recurse -Force $tmp }
gh run download $id -D $tmp
$frames = Join-Path $Episode 'build\frames'
New-Item -ItemType Directory -Force $frames | Out-Null
Get-ChildItem $tmp -Recurse -Filter *.jpg | Move-Item -Destination $frames -Force
Remove-Item -Recurse -Force $tmp
$n = (Get-ChildItem $frames -Filter *.jpg).Count
Write-Host "downloaded: $n frames in $frames"
if (-not $ok) { Write-Host 'Some chunks failed. Run the same command again: finished frames are kept and only missing ones matter (or render them locally).' }
