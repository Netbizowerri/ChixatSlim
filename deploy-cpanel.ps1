# --- CHIXAT SLIM FIT - cPanel Deployment Script ---
# Run this script to build and prepare files for cPanel upload.

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   CHIXAT SLIM FIT - cPanel Deployment Builder   " -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Step 1: Run Vite build
Write-Host "[1/3] Building production bundle..." -ForegroundColor Yellow
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Host ""
    Write-Host "Build FAILED. Fix errors above and try again." -ForegroundColor Red
    exit 1
}

# Step 2: Verify output
$indexFile = "public_html\index.html"
if (Test-Path $indexFile) {
    $size = [math]::Round((Get-Item $indexFile).Length / 1KB, 1)
    Write-Host "[2/3] Build successful! index.html = ${size}KB" -ForegroundColor Green
} else {
    Write-Host "[2/3] index.html not found in public_html/" -ForegroundColor Red
    exit 1
}

# Step 3: List deployment files
Write-Host "[3/3] Files ready for cPanel upload:" -ForegroundColor Yellow
Write-Host ""
Get-ChildItem -Path "public_html" -Recurse | ForEach-Object {
    $rel = $_.FullName.Replace((Get-Item "public_html").FullName, "")
    $sizeStr = if ($_.PSIsContainer) { "[DIR]" } else { "$([math]::Round($_.Length / 1KB, 1))KB" }
    Write-Host "  * $rel  ($sizeStr)" -ForegroundColor White
}

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "   DEPLOYMENT READY!" -ForegroundColor Green
Write-Host ""
Write-Host "  Upload ALL files from the 'public_html/' folder" -ForegroundColor White
Write-Host "  to your cPanel File Manager -> public_html/" -ForegroundColor White
Write-Host ""
Write-Host "  Methods:" -ForegroundColor Yellow
Write-Host "  1. cPanel File Manager -> Upload (zip and extract)" -ForegroundColor White
Write-Host "  2. FTP client (FileZilla) -> upload to /public_html" -ForegroundColor White
Write-Host ""
Write-Host "  Domain: https://www.chixatslimfit.com" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host ""

# Security check: make sure no secrets in output
Write-Host "Running security check..." -ForegroundColor Yellow
$content = Get-Content $indexFile -Raw
if ($content -match "sk_live_" -or $content -match "sk_test_") {
    Write-Host "WARNING: Secret key detected in build output!" -ForegroundColor Red
    Write-Host "   DO NOT upload until this is fixed." -ForegroundColor Red
    exit 1
} else {
    Write-Host "Security check PASSED - no secret keys in output." -ForegroundColor Green
}
