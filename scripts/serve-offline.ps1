# PRINT IT 2026 — servidor local Windows (Range HTTP para vídeo).
$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $PSScriptRoot
if (-not (Test-Path (Join-Path $Root "index.html"))) {
    $Root = $PSScriptRoot
}
Set-Location $Root

function Test-PortFree([int]$Port) {
    try {
        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $Port)
        $listener.Start()
        $listener.Stop()
        return $true
    } catch {
        return $false
    }
}

$Port = 8765
if (-not (Test-PortFree $Port)) {
    for ($p = 8766; $p -le 8799; $p++) {
        if (Test-PortFree $p) { $Port = $p; break }
    }
}

$Prefix = "http://127.0.0.1:$Port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($Prefix)
try {
    $listener.Start()
} catch {
    Write-Host "No se pudo abrir el puerto $Port."
    Write-Host $_.Exception.Message
    Write-Host "Prueba a ejecutar PowerShell como usuario normal o cierra el programa que usa ese puerto."
    exit 1
}

$PidFile = Join-Path $Root ".offline-server.pid"
$UrlFile = Join-Path $Root ".offline-server.url"
[System.IO.File]::WriteAllText($PidFile, $PID.ToString())
[System.IO.File]::WriteAllText($UrlFile, $Prefix)

Write-Host "CATALOGO PRINT IT 2026 — OFFLINE"
Write-Host "Carpeta: $Root"
Write-Host "URL:     $Prefix"
Write-Host "PRINTIT_OFFLINE_URL=$Prefix"
Write-Host "Cierra esta ventana para detener el servidor."
Write-Host ""

$Mime = @{
    ".html" = "text/html; charset=utf-8"
    ".htm"  = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
    ".jpeg" = "image/jpeg"
    ".webp" = "image/webp"
    ".gif"  = "image/gif"
    ".ico"  = "image/x-icon"
    ".woff2"= "font/woff2"
    ".woff" = "font/woff"
    ".mp4"  = "video/mp4"
    ".webm" = "video/webm"
    ".mp3"  = "audio/mpeg"
    ".txt"  = "text/plain; charset=utf-8"
}

try {
    while ($listener.IsListening) {
        $ctx = $listener.GetContext()
        $req = $ctx.Request
        $res = $ctx.Response
        try {
            $rel = [System.Uri]::UnescapeDataString($req.Url.AbsolutePath.TrimStart("/"))
            if ([string]::IsNullOrWhiteSpace($rel) -or $rel.EndsWith("/")) {
                $rel = $rel + "index.html"
            }
            $rel = $rel -replace "/", [IO.Path]::DirectorySeparatorChar
            $path = [IO.Path]::GetFullPath((Join-Path $Root $rel))
            if (-not $path.StartsWith($Root, [StringComparison]::OrdinalIgnoreCase)) {
                $res.StatusCode = 403
                $res.Close()
                continue
            }
            if (-not (Test-Path -LiteralPath $path -PathType Leaf)) {
                $res.StatusCode = 404
                $bytes = [Text.Encoding]::UTF8.GetBytes("Not found")
                $res.OutputStream.Write($bytes, 0, $bytes.Length)
                $res.Close()
                continue
            }
            $ext = [IO.Path]::GetExtension($path).ToLowerInvariant()
            $ctype = $Mime[$ext]
            if (-not $ctype) { $ctype = "application/octet-stream" }
            $res.Headers["X-Content-Type-Options"] = "nosniff"
            $res.ContentType = $ctype
            $fs = [IO.File]::Open($path, "Open", "Read", "Read")
            try {
                $len = $fs.Length
                $start = 0L
                $end = $len - 1
                $range = $req.Headers["Range"]
                $isVideo = $ext -eq ".mp4" -or $ext -eq ".webm" -or $ext -eq ".mov"
                if ($isVideo) {
                    $res.Headers["Accept-Ranges"] = "bytes"
                }
                if ($isVideo -and $range -and $range.StartsWith("bytes=")) {
                    $spec = $range.Substring(6)
                    $parts = $spec.Split("-")
                    if ($parts[0] -ne "") { $start = [int64]$parts[0] }
                    if ($parts.Length -gt 1 -and $parts[1] -ne "") { $end = [int64]$parts[1] }
                    if ($start -ge $len -or $start -lt 0 -or $end -lt $start) {
                        $res.StatusCode = 416
                        $res.Headers["Content-Range"] = "bytes */$len"
                        $res.Close()
                        continue
                    }
                    if ($end -ge $len) { $end = $len - 1 }
                    $res.StatusCode = 206
                    $res.Headers["Content-Range"] = "bytes $start-$end/$len"
                    $res.ContentLength64 = ($end - $start + 1)
                    $fs.Position = $start
                    $remaining = $end - $start + 1
                } else {
                    $res.StatusCode = 200
                    $res.ContentLength64 = $len
                    $remaining = $len
                }
                $buffer = New-Object byte[] 262144
                while ($remaining -gt 0) {
                    $toRead = [Math]::Min($buffer.Length, $remaining)
                    $read = $fs.Read($buffer, 0, $toRead)
                    if ($read -le 0) { break }
                    $res.OutputStream.Write($buffer, 0, $read)
                    $remaining -= $read
                }
            } finally {
                $fs.Close()
            }
        } catch {
            try { $res.StatusCode = 500 } catch {}
        } finally {
            try { $res.Close() } catch {}
        }
    }
} finally {
    $listener.Stop()
    Remove-Item -LiteralPath $PidFile, $UrlFile -ErrorAction SilentlyContinue
}
