$ErrorActionPreference = 'Stop'
$nodeDir = Join-Path $PSScriptRoot '..\tools\node20\node-v20.18.1-win-x64'
if (-not (Test-Path (Join-Path $nodeDir 'node.exe'))) {
  throw "Portable Node 20.18.1 was not found at $nodeDir"
}
$env:Path = "$nodeDir;$env:Path"
Write-Host "Using Node $(& (Join-Path $nodeDir 'node.exe') --version)"
& (Join-Path $nodeDir 'npm.cmd') start
