[CmdletBinding()]
param(
    [string]$ProjectRoot = 'E:\Anuhya\vegetable-price-dashboard',
    [switch]$Apply
)

$ErrorActionPreference = 'Stop'
$ProjectRoot = (Resolve-Path -LiteralPath $ProjectRoot).Path
$timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$backupRoot = Join-Path (Split-Path $ProjectRoot -Parent) "FreshFlow-cleanup-backup-$timestamp"

function Move-ToBackup {
    param([string]$RelativePath, [string]$Reason)
    $source = Join-Path $ProjectRoot $RelativePath
    if (-not (Test-Path -LiteralPath $source)) { return }
    $destination = Join-Path $backupRoot $RelativePath
    Write-Host "ARCHIVE: $RelativePath - $Reason"
    if ($Apply) {
        $parent = Split-Path $destination -Parent
        New-Item -ItemType Directory -Force -Path $parent | Out-Null
        Move-Item -LiteralPath $source -Destination $destination
    }
}

function Remove-Regenerable {
    param([string]$RelativePath, [string]$Reason)
    $source = Join-Path $ProjectRoot $RelativePath
    if (-not (Test-Path -LiteralPath $source)) { return }
    Write-Host "REMOVE CACHE: $RelativePath - $Reason"
    if ($Apply) { Remove-Item -LiteralPath $source -Recurse -Force }
}

Write-Host 'FreshFlow cleanup review'
Write-Host "Project: $ProjectRoot"
if ($Apply) {
    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
    Write-Host "Archive folder: $backupRoot"
} else {
    Write-Host 'DRY RUN ONLY. No files will be changed.'
}

# Remove only generated Python caches and a generated Pact log.
$backendPath = Join-Path $ProjectRoot 'backend'
if (Test-Path -LiteralPath $backendPath) {
    $cacheDirs = Get-ChildItem -LiteralPath $backendPath -Directory -Filter '__pycache__' -Recurse -ErrorAction SilentlyContinue
    foreach ($cacheDir in $cacheDirs) {
        $relative = $cacheDir.FullName.Substring($ProjectRoot.Length + 1)
        Remove-Regenerable -RelativePath $relative -Reason 'Generated Python bytecode cache.'
    }
}
Remove-Regenerable -RelativePath 'backend\.pytest_cache' -Reason 'Generated pytest cache.'
Remove-Regenerable -RelativePath 'backend\pact-mock-service.log' -Reason 'Generated Pact test log.'

# Archive historical copies, preserving them outside the project.
$allFiles = Get-ChildItem -LiteralPath $ProjectRoot -File -Recurse -Force -ErrorAction SilentlyContinue
foreach ($file in $allFiles) {
    if ($file.FullName -match '[\\/]\.git[\\/]' -or
        $file.FullName -match '[\\/]node_modules[\\/]' -or
        $file.FullName -match '[\\/]\.venv[\\/]') { continue }
    if ($file.Name -match '\.before_[^\\/]+$') {
        $relative = $file.FullName.Substring($ProjectRoot.Length + 1)
        Move-ToBackup -RelativePath $relative -Reason 'Historical pre-change copy; retained in the backup folder.'
    }
}

Move-ToBackup -RelativePath 'IMPLEMENTATION_NOTES.md' -Reason 'Historical notes; README is the primary setup and maintenance guide.'
Move-ToBackup -RelativePath 'UI_THEME_NOTES.txt' -Reason 'Design notes retained outside the active source tree.'
Move-ToBackup -RelativePath 'backend\alembic_version_backup.sql' -Reason 'Database-related backup; retain until a verified database backup exists.'

# Scan only application source locations before considering candidate files.
$scanFiles = @()
$scanPaths = @('src', 'backend\app', 'index.html', 'vite.config.js')
foreach ($scanPath in $scanPaths) {
    $fullPath = Join-Path $ProjectRoot $scanPath
    if (-not (Test-Path -LiteralPath $fullPath)) { continue }
    $item = Get-Item -LiteralPath $fullPath
    if ($item.PSIsContainer) {
        $found = Get-ChildItem -LiteralPath $fullPath -File -Recurse -ErrorAction SilentlyContinue
        foreach ($entry in $found) {
            if ($entry.Extension -match '^\.(js|jsx|ts|tsx|html|css|py)$') { $scanFiles += $entry }
        }
    } else {
        $scanFiles += $item
    }
}

$candidates = @(
    @{ Path = 'src\pages\AdminCorrectionsPage.jsx'; Pattern = 'AdminCorrectionsPage' },
    @{ Path = 'backend\app\api\routes\corrections.py'; Pattern = 'routes\.corrections|from app\.api\.routes import corrections|corrections_router' },
    @{ Path = 'src\assets\react.svg'; Pattern = 'react\.svg' },
    @{ Path = 'src\assets\vite.svg'; Pattern = 'vite\.svg' }
)

foreach ($candidate in $candidates) {
    $candidateFullPath = Join-Path $ProjectRoot $candidate.Path
    if (-not (Test-Path -LiteralPath $candidateFullPath)) { continue }
    $referenceHits = @()
    foreach ($scanFile in $scanFiles) {
        if ($scanFile.FullName -eq $candidateFullPath) { continue }
        $hit = Select-String -LiteralPath $scanFile.FullName -Pattern $candidate.Pattern -Quiet -ErrorAction SilentlyContinue
        if ($hit) { $referenceHits += $scanFile.FullName }
    }
    if ($referenceHits.Count -eq 0) {
        Move-ToBackup -RelativePath $candidate.Path -Reason 'No reference found in the scanned application sources; archived for recovery.'
    } else {
        Write-Host "KEEP: $($candidate.Path) - referenced by $($referenceHits -join ', ')"
    }
}

Write-Host ''
Write-Host 'KEEP: .git, backend\.env, backend\.env.example, backend\.venv, node_modules, dist, migrations, source code, tests, lockfiles, and deployment configuration.'
if ($Apply) {
    Write-Host "Cleanup completed. Review the archive folder before deleting anything: $backupRoot"
} else {
    Write-Host 'DRY RUN COMPLETE. Nothing was changed. Review this output before using -Apply.'
}
