$ErrorActionPreference = 'Stop'

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $projectRoot

powershell -ExecutionPolicy Bypass -File (Join-Path $projectRoot 'data\generate_dataset.ps1')

Add-Type -AssemblyName System.Web

$listener = [System.Net.HttpListener]::new()
$prefix = 'http://localhost:3000/'
$listener.Prefixes.Add($prefix)
$listener.Start()

function Get-ContentType {
    param([string]$Path)

    switch ([System.IO.Path]::GetExtension($Path).ToLowerInvariant()) {
        '.html' { 'text/html; charset=utf-8' }
        '.css' { 'text/css; charset=utf-8' }
        '.js' { 'application/javascript; charset=utf-8' }
        '.json' { 'application/json; charset=utf-8' }
        '.csv' { 'text/csv; charset=utf-8' }
        '.md' { 'text/markdown; charset=utf-8' }
        '.png' { 'image/png' }
        '.jpg' { 'image/jpeg' }
        '.jpeg' { 'image/jpeg' }
        '.svg' { 'image/svg+xml' }
        '.ico' { 'image/x-icon' }
        default { 'application/octet-stream' }
    }
}

function Write-Response {
    param(
        [System.Net.HttpListenerResponse]$Response,
        [int]$StatusCode,
        [byte[]]$Bytes,
        [string]$ContentType
    )

    $Response.StatusCode = $StatusCode
    $Response.ContentType = $ContentType
    $Response.ContentLength64 = $Bytes.Length
    $Response.OutputStream.Write($Bytes, 0, $Bytes.Length)
    $Response.OutputStream.Close()
}

Start-Process $prefix
Write-Host ''
Write-Host 'UrbanEstate AI is running.' -ForegroundColor Green
Write-Host "Open: $prefix" -ForegroundColor Cyan
Write-Host 'Press Ctrl+C to stop the server.' -ForegroundColor Yellow
Write-Host ''

try {
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $requestPath = [System.Web.HttpUtility]::UrlDecode($context.Request.Url.AbsolutePath.TrimStart('/'))
        if ([string]::IsNullOrWhiteSpace($requestPath)) {
            $requestPath = 'index.html'
        }

        $localPath = Join-Path $projectRoot $requestPath
        $resolvedRoot = [System.IO.Path]::GetFullPath($projectRoot)
        $resolvedPath = [System.IO.Path]::GetFullPath($localPath)

        if (-not $resolvedPath.StartsWith($resolvedRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
            $bytes = [System.Text.Encoding]::UTF8.GetBytes('403 Forbidden')
            Write-Response -Response $context.Response -StatusCode 403 -Bytes $bytes -ContentType 'text/plain; charset=utf-8'
            continue
        }

        if ((Test-Path $resolvedPath) -and (Get-Item $resolvedPath).PSIsContainer) {
            $resolvedPath = Join-Path $resolvedPath 'index.html'
        }

        if (-not (Test-Path $resolvedPath)) {
            $bytes = [System.Text.Encoding]::UTF8.GetBytes('404 Not Found')
            Write-Response -Response $context.Response -StatusCode 404 -Bytes $bytes -ContentType 'text/plain; charset=utf-8'
            continue
        }

        $bytes = [System.IO.File]::ReadAllBytes($resolvedPath)
        $contentType = Get-ContentType -Path $resolvedPath
        Write-Response -Response $context.Response -StatusCode 200 -Bytes $bytes -ContentType $contentType
    }
}
finally {
    if ($listener.IsListening) {
        $listener.Stop()
    }
    $listener.Close()
}

