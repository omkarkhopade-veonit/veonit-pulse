param([switch]$Production)
$ErrorActionPreference = 'Stop'
$port = if ($Production) { 5279 } else { 5276 }
$origin = "http://127.0.0.1:$port"
$server = $null
$listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
if ($listener) {
    $health = Invoke-RestMethod "$origin/api/v1/health"
    if ($health.application -ne 'VeonIT Pulse') { throw "Port $port is occupied by a different service" }
    Write-Output "Reusing local Pulse listener PID $($listener.OwningProcess)"
}
try {
    if (!$listener) {
        $arguments = @('node_modules/vite/bin/vite.js')
        if ($Production) { $arguments += 'preview' } else { $env:VITE_PULSE_PREVIEW = '1' }
        $arguments += @('--host','127.0.0.1','--port',$port,'--strictPort')
        $server = Start-Process node -ArgumentList $arguments -PassThru -WindowStyle Hidden
        for ($attempt = 0; $attempt -lt 45; $attempt++) {
            if ($server.HasExited) { throw 'Local Vite process exited during startup' }
            try { if ((Invoke-RestMethod "$origin/api/v1/health" -TimeoutSec 2).success) { break } } catch {}
            Start-Sleep -Seconds 1
        }
    }
    if ($Production) {
        node scripts/check-ui.mjs $origin --production
        if ($LASTEXITCODE) { throw 'Production preview suite failed' }
    } else {
        foreach ($suite in @('check-document-release','check-workflows','check-workspace-routes','check-ui')) {
            node "scripts/$suite.mjs" $origin
            if ($LASTEXITCODE) { throw "$suite failed" }
        }
    }
} finally {
    if ($server -and !$server.HasExited) { taskkill /PID $server.Id /T /F | Out-Null }
}
