# Postulacion diaria: busca ofertas, abre el navegador "Empleo" y le pide al agente de IA (agy, CLI de Antigravity)
# que postule siguiendo instrucciones-postulacion-diaria.md. Programalo en el Programador de tareas de Windows
# (al iniciar sesion y a las 7:00). Si falla, te avisa por Telegram en vez de quedarse en silencio.
$raiz = $PSScriptRoot
$log = Join-Path $raiz "lanzador.log"
$salida = Join-Path $raiz "agy-diaria.log"
$agy = Join-Path $env:USERPROFILE ".gemini\bin\agy.exe"          # cambia la ruta si usas otro agente
$orden = "Lee el archivo $raiz\instrucciones-postulacion-diaria.md y ejecuta todo lo que dice, de principio a fin, sin preguntarme nada."

# Permisos solo para esta ejecucion: Playwright, leer el repo, escribir la bitacora y abrir solo portales de empleo.
$permisos = Join-Path $env:TEMP "agy-permisos-empleo.json"
(Get-Content (Join-Path $raiz "agy-permisos.json") -Raw).Replace("<RAIZ>", ($raiz -replace "\\", "/")) | Set-Content -Encoding UTF8 $permisos

# Una sola vez al dia.
$hoy = Get-Date -Format "yyyy-MM-dd"
$marca = Join-Path $raiz "ultima-postulacion.txt"
if ((Get-Content $marca -ErrorAction SilentlyContinue) -eq $hoy) { exit 0 }
$candado = New-Object System.Threading.Mutex($false, "Local\EmpleoPostulacionDiaria")
if (-not $candado.WaitOne(0)) { exit 0 }

# Espera a que haya internet (hasta 3 min).
for ($i = 0; $i -lt 18; $i++) {
    try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 5 -Method Head https://co.computrabajo.com | Out-Null; break } catch { Start-Sleep -Seconds 10 }
}

# 1) Buscar ofertas (si no se hizo hoy).
if (-not (Test-Path (Join-Path $raiz "datos\postulaciones\candidatas\$hoy.md"))) {
    node (Join-Path $raiz "scripts\buscar-ofertas.mjs") | Out-Null
}

# 2) Navegador "Empleo" con puerto local 9333 (ahi estan tus sesiones iniciadas).
try { Invoke-WebRequest -UseBasicParsing -TimeoutSec 3 http://127.0.0.1:9333/json/version | Out-Null }
catch { node (Join-Path $raiz "scripts\pw.mjs") start | Out-Null; Start-Sleep -Seconds 6 }

# 3) El agente postula.
Set-Location $raiz
$inicio = Get-Date
& $agy -p $orden --settings $permisos --print-timeout 150m *> $salida
$codigo = $LASTEXITCODE
# Salir con 0 sin dejar diario tambien es un fallo (p. ej. una herramienta sin permiso).
if ($codigo -eq 0 -and ((Get-Content $salida -Raw -ErrorAction SilentlyContinue) -match "no output produced|auto-denied" -or -not (Test-Path (Join-Path $raiz "datos\postulaciones\diario\$hoy.md")))) { $codigo = 3 }
$min = [int]((Get-Date) - $inicio).TotalMinutes
Add-Content -Encoding UTF8 $log ("{0:yyyy-MM-dd HH:mm} agente codigo {1}, {2} min" -f $inicio, $codigo, $min)
if ($codigo -eq 0) { Set-Content -Encoding ASCII $marca $hoy }
else { node (Join-Path $raiz "scripts\avisar.mjs") "Empleo: la postulacion automatica de hoy fallo (codigo $codigo, $min min). Se reintenta al prender el PC. Revisa agy-diaria.log." | Out-Null }
exit $codigo
