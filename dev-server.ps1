param(
  [int]$Port = 8080,
  [string]$Root = $PSScriptRoot
)

if (-not $Root) {
  $Root = (Get-Location).Path
}

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.ico'  = 'image/x-icon'
}

$listener = New-Object System.Net.HttpListener
$prefix = "http://localhost:$Port/"
$listener.Prefixes.Add($prefix)

try {
  $listener.Start()
} catch {
  Write-Error "Failed to start HttpListener on $prefix : $_"
  exit 1
}

Write-Host "Temple Fair PWA dev server running at $prefix (Root: $Root)"

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    try {
      $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) {
        $relPath = 'index.html'
      }

      $fullRoot = [System.IO.Path]::GetFullPath($Root)
      $candidate = [System.IO.Path]::GetFullPath((Join-Path $fullRoot ($relPath -replace '/', '\')))

      if (-not $candidate.StartsWith($fullRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
        $response.StatusCode = 403
        $response.Close()
        continue
      }

      if ((Test-Path $candidate -PathType Container)) {
        $candidate = Join-Path $candidate 'index.html'
      }

      if (Test-Path $candidate -PathType Leaf) {
        $ext = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
        if ($mimeTypes.ContainsKey($ext)) {
          $response.ContentType = $mimeTypes[$ext]
        } else {
          $response.ContentType = 'application/octet-stream'
        }
        $response.AddHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
        $bytes = [System.IO.File]::ReadAllBytes($candidate)
        $response.ContentLength64 = $bytes.Length
        $response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $response.StatusCode = 404
        $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $relPath")
        $response.ContentType = 'text/plain; charset=utf-8'
        $response.ContentLength64 = $notFound.Length
        $response.OutputStream.Write($notFound, 0, $notFound.Length)
      }
    } catch {
      $response.StatusCode = 500
    } finally {
      $response.OutputStream.Close()
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
