# ==============================================================================
# INSTALADOR DE SKILLS GLOBALES PARA EL EQUIPO (WINDOWS)
# ==============================================================================
# Ejecuta este script en tu Laptop o cualquier PC para:
#   1. Registrar las skills del repositorio en Antigravity (~/.gemini/config/skills).
#   2. Instalar Modern Web Guidance de forma global para todos los agentes.
# ==============================================================================

$GlobalSkillsDir = Join-Path $env:USERPROFILE ".gemini\config\skills"
$ProjectSkillsDir = Join-Path $PSScriptRoot "..\.agents\skills\*"
$LockSource = Join-Path $PSScriptRoot "..\skills-lock.json"
$LockDest = Join-Path $env:USERPROFILE ".gemini\config\skills-lock.json"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "   CONFIGURANDO SKILLS GLOBALES DE ANTIGRAVITY" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Asegurar directorio global
if (-not (Test-Path $GlobalSkillsDir)) {
    Write-Host "[1/4] Creando carpeta global: $GlobalSkillsDir" -ForegroundColor Yellow
    New-Item -ItemType Directory -Path $GlobalSkillsDir -Force | Out-Null
} else {
    Write-Host "[1/4] Carpeta global detectada en: $GlobalSkillsDir" -ForegroundColor Green
}

# 2. Copiar todas las skills del repositorio a la carpeta global
Write-Host "[2/4] Copiando skills hacia el entorno global..." -ForegroundColor Yellow
Copy-Item -Path $ProjectSkillsDir -Destination $GlobalSkillsDir -Recurse -Force

# 3. Copiar registro skills-lock.json
if (Test-Path $LockSource) {
    Write-Host "[3/4] Registrando manifiesto skills-lock.json..." -ForegroundColor Yellow
    Copy-Item -Path $LockSource -Destination $LockDest -Force
}

# 4. Instalar Modern Web Guidance global para todos los agentes detectados
Write-Host "[4/4] Instalando Modern Web Guidance global..." -ForegroundColor Yellow
npx -y skills add GoogleChrome/modern-web-guidance --skill modern-web-guidance --global --agent "*" --copy --yes
if ($LASTEXITCODE -ne 0) {
    Write-Warning "No se pudo instalar Modern Web Guidance. Verifica Node.js >= 22 y conexión a internet."
} else {
    Write-Host "   ✓ Modern Web Guidance instalada globalmente." -ForegroundColor Green
}

$Count = (Get-ChildItem -Path $GlobalSkillsDir -Directory).Count
Write-Host ""
Write-Host "==========================================================" -ForegroundColor Green
Write-Host " ¡COMPLETADO CON ÉXITO!" -ForegroundColor Green
Write-Host " Total de skills globales activas en esta máquina: $Count" -ForegroundColor Green
Write-Host " Ahora podrás usar '/' y citarlas en cualquier proyecto." -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green
