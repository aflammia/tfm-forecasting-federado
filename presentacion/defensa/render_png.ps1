# render_png.ps1 — exporta las diapositivas a PNG con el propio PowerPoint (render fiel).
# Sin argumentos exporta todas; -Diapos 3,8 exporta solo esas.
param([int[]]$Diapos = @(), [int]$Ancho = 1600)
$base = Split-Path -Parent $MyInvocation.MyCommand.Path
New-Item -ItemType Directory -Force (Join-Path $base "render") | Out-Null
$app = New-Object -ComObject PowerPoint.Application
try {
  $deck = $app.Presentations.Open((Join-Path $base "defensa.pptx"), -1, 0, 0)
  if ($Diapos.Count -eq 0) { $Diapos = 1..$deck.Slides.Count }
  foreach ($n in $Diapos) {
    $deck.Slides.Item($n).Export((Join-Path $base ("render\png-{0:D2}.png" -f $n)), "PNG", $Ancho, [int]($Ancho * 0.5625))
  }
  $deck.Close()
} finally { $app.Quit() }
