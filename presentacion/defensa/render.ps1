# render.ps1 — exporta defensa.pptx a PDF con PowerPoint (render fiel, mismas fuentes que verá el tribunal)
param([string]$Entrada = "defensa.pptx", [string]$Salida = "render\defensa.pdf")
$ErrorActionPreference = "Stop"
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
$in = Join-Path $base $Entrada
$out = Join-Path $base $Salida
New-Item -ItemType Directory -Force (Split-Path $out) | Out-Null
$app = New-Object -ComObject PowerPoint.Application
try {
  $deck = $app.Presentations.Open($in, -1, 0, 0)
  $deck.SaveAs($out, 32)   # 32 = ppSaveAsPDF
  $deck.Close()
} finally { $app.Quit() }
Write-Output "PDF: $out"
