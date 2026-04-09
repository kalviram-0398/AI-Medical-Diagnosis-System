$port = 8000
$path = "$(Get-Location)"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")

try {
    $listener.Start()
    Write-Host "Serving static files from $path on http://localhost:$port/"
    
    while ($listener.IsListening) {
        $context = $listener.GetContext()
        $response = $context.Response
        $request = $context.Request

        $url = $request.Url.LocalPath
        if ($url -eq "/") { $url = "/index.html" }
        
        # Security: Prevent directory traversal
        $normalizedUrl = $url.Replace("/", "\").TrimStart("\")
        $filePath = Join-Path $path $normalizedUrl

        if ($filePath.StartsWith($path) -and (Test-Path $filePath -PathType Leaf)) {
            $response.StatusCode = 200
            $ext = [System.IO.Path]::GetExtension($filePath)
            switch ($ext.ToLower()) {
                ".html" { $response.ContentType = "text/html" }
                ".css" { $response.ContentType = "text/css" }
                ".js" { $response.ContentType = "application/javascript" }
                ".json" { $response.ContentType = "application/json" }
                ".png" { $response.ContentType = "image/png" }
                ".jpg" { $response.ContentType = "image/jpeg" }
                ".svg" { $response.ContentType = "image/svg+xml" }
                default { $response.ContentType = "application/octet-stream" }
            }
            
            $content = [System.IO.File]::ReadAllBytes($filePath)
            $response.ContentLength64 = $content.Length
            $response.OutputStream.Write($content, 0, $content.Length)
        } else {
            $response.StatusCode = 404
            $errorMsg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $response.ContentLength64 = $errorMsg.Length
            $response.OutputStream.Write($errorMsg, 0, $errorMsg.Length)
        }
        $response.Close()
    }
} catch {
    Write-Error "Server stopped: $_"
} finally {
    if ($listener.IsListening) {
        $listener.Stop()
    }
}
