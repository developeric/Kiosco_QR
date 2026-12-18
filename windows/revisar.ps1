# Revisa que esta PC pueda correr el Kiosco ANTES de instalarlo, y lo dice en palabras claras.
# Salida: 0 = se puede instalar (puede haber avisos) | 1 = hay algo que lo impide.
param([string]$Carpeta = (Split-Path -Parent $MyInvocation.MyCommand.Path), [int]$Puerto = 3000)
$ErrorActionPreference = 'Stop'
$errores = New-Object System.Collections.ArrayList
$avisos = New-Object System.Collections.ArrayList
function Bien($t) { Write-Host "  [ OK ] $t" -ForegroundColor Green }
function Aviso($t) { [void]$avisos.Add($t); Write-Host "  [ !! ] $t" -ForegroundColor Yellow }
function Error2($t) { [void]$errores.Add($t); Write-Host "  [ XX ] $t" -ForegroundColor Red }

Write-Host ''
Write-Host '  Revisando que esta PC pueda correr el Kiosco...'
Write-Host ''

# 1) Windows: 10 o mas nuevo y de 64 bits (el programa que trae el paquete es de 64 bits)
try {
  $v = [Environment]::OSVersion.Version
  $nombre = (Get-CimInstance Win32_OperatingSystem -ErrorAction SilentlyContinue).Caption
  if (-not $nombre) { $nombre = "Windows $($v.Major).$($v.Minor)" }
  if ($v.Major -lt 10) { Error2 "Este Windows es muy viejo ($nombre). El Kiosco necesita Windows 10 u 11." }
  elseif (-not [Environment]::Is64BitOperatingSystem) { Error2 "Este Windows es de 32 bits. El Kiosco necesita Windows de 64 bits." }
  else { Bien "$nombre (64 bits)" }
} catch { Aviso "No pude saber la version de Windows: $($_.Exception.Message)" }

# 2) Carpeta: tiene que poder escribirse (ahi se guardan todos los datos y las copias)
try {
  $datos = Join-Path $Carpeta 'datos'
  New-Item -ItemType Directory -Force -Path $datos | Out-Null
  $prueba = Join-Path $datos 'prueba-escritura.tmp'
  Set-Content -Path $prueba -Value 'ok'
  Remove-Item $prueba -Force
  Bien "Se puede guardar datos en $datos"
} catch { Error2 "No se puede escribir en la carpeta $Carpeta. Copiala a C:\Kiosco o abri Instalar.bat con clic derecho > Ejecutar como administrador." }

# 3) Lugar de la carpeta: mejor C:\Kiosco, no dentro de Descargas/Escritorio/OneDrive ni con rutas raras
$ruta = $Carpeta.TrimEnd('\')
if ($ruta -match '(?i)\\(Downloads|Descargas|Desktop|Escritorio|OneDrive|Temp)\\' -or $ruta -match '(?i)\\OneDrive') {
  Aviso "La carpeta esta en $ruta. Conviene moverla a C:\Kiosco (OneDrive y Descargas pueden sincronizar o borrar archivos)."
} elseif ($ruta -match '[^\x20-\x7E]') {
  Aviso "La ruta $ruta tiene tildes o letras raras. Mejor moverla a C:\Kiosco."
} else { Bien "Carpeta bien ubicada ($ruta)" }

# 4) Puerto: otro programa no puede estar usando el 3000 (si es el propio Kiosco ya prendido, esta bien)
$ocupado = $false
try {
  $l = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Parse('127.0.0.1'), $Puerto)
  $l.Start(); $l.Stop()
} catch { $ocupado = $true }
if ($ocupado) {
  $esElKiosco = $false
  try { $esElKiosco = [bool](Invoke-RestMethod "http://127.0.0.1:$Puerto/api/salud" -TimeoutSec 3).ok } catch { $esElKiosco = $false }
  if ($esElKiosco) { Bien "El Kiosco ya esta prendido (puerto $Puerto)" }
  else { Error2 "Otro programa esta usando el puerto $Puerto, que el Kiosco necesita. Cerra ese programa (o reinicia la PC) y proba de nuevo." }
} else { Bien "Puerto $Puerto libre" }

# 5) Memoria y disco (PC humilde): avisa, no impide
try {
  $ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
  if ($ram -lt 2) { Aviso "Esta PC tiene $ram GB de memoria. Va a andar pero lento; conviene no tener otros programas abiertos." } else { Bien "Memoria: $ram GB" }
} catch { }
try {
  $unidad = (Get-Item $Carpeta).PSDrive
  $libre = [math]::Round($unidad.Free / 1GB, 1)
  if ($libre -lt 2) { Aviso "Quedan solo $libre GB libres en el disco $($unidad.Name):. Las ventas ocupan poco, pero conviene liberar espacio." } else { Bien "Espacio libre en disco: $libre GB" }
} catch { }

# 6) Fecha y hora de la PC: si estan mal (pila de la placa gastada), las ventas y el Panel salen con fechas equivocadas
try {
  $archivoFecha = Join-Path $Carpeta 'fecha-paquete.txt'
  $hoy = Get-Date
  if (Test-Path $archivoFecha) {
    $armado = [datetime]::ParseExact((Get-Content $archivoFecha -TotalCount 1).Trim(), 'yyyy-MM-dd', $null)
    if ($hoy -lt $armado) { Aviso "La fecha de la PC ($($hoy.ToString('dd/MM/yyyy'))) es ANTERIOR a la del programa. Corregi la fecha y hora de Windows: sino las ventas quedan con fechas equivocadas." }
    else { Bien "Fecha y hora de la PC: $($hoy.ToString('dd/MM/yyyy HH:mm')) (verificala: tiene que ser la de hoy)" }
  } else { Bien "Fecha y hora de la PC: $($hoy.ToString('dd/MM/yyyy HH:mm')) (verificala: tiene que ser la de hoy)" }
} catch { }

# 7) Navegador: hace falta Edge o Chrome para abrir la app
$navegadores = @(
  "$env:ProgramFiles (x86)\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
  "$env:ProgramFiles\Google\Chrome\Application\chrome.exe", "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
  "$env:LocalAppData\Google\Chrome\Application\chrome.exe"
)
if ($navegadores | Where-Object { Test-Path $_ }) { Bien 'Navegador moderno encontrado (Edge o Chrome)' }
else { Aviso 'No encontre Microsoft Edge ni Google Chrome. Para instalar la app hace falta uno de los dos, actualizado.' }

# 8) Quitar el bloqueo de "descargado de internet": sin esto Windows puede mostrar avisos o frenar los archivos
try { Get-ChildItem -Path $Carpeta -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue; Bien 'Archivos desbloqueados' } catch { }

Write-Host ''
if ($errores.Count -gt 0) {
  Write-Host '  NO SE PUEDE INSTALAR todavia:' -ForegroundColor Red
  foreach ($e in $errores) { Write-Host "   - $e" -ForegroundColor Red }
  exit 1
}
if ($avisos.Count -gt 0) { Write-Host "  Se puede instalar, con $($avisos.Count) aviso(s) de arriba." -ForegroundColor Yellow } else { Write-Host '  Todo en orden.' -ForegroundColor Green }
exit 0
