# Generates build/icon.png (512x512 app icon) without any external image service.
# Flat vector-style mark: gradient rounded-square badge, bitten cookie, emerald shield.
# Usage: powershell -ExecutionPolicy Bypass -File scripts/make-icon.ps1
Add-Type -AssemblyName System.Drawing

$size = 512
$bmp = New-Object System.Drawing.Bitmap($size, $size)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic

function New-RoundedRectPath([int]$w, [int]$h, [int]$r) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $d = $r * 2
  $p.AddArc(0, 0, $d, $d, 180, 90)
  $p.AddArc($w - $d, 0, $d, $d, 270, 90)
  $p.AddArc($w - $d, $h - $d, $d, $d, 0, 90)
  $p.AddArc(0, $h - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  return $p
}

# --- badge background: slate-950 -> cyan-800 diagonal gradient ---
$badge = New-RoundedRectPath $size $size 112
$brush = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point(0, 0)),
  (New-Object System.Drawing.Point($size, $size)),
  [System.Drawing.ColorTranslator]::FromHtml('#0f172a'),
  [System.Drawing.ColorTranslator]::FromHtml('#155e75'))
$g.FillPath($brush, $badge)

# soft top-left highlight removed (read as a smudge at icon sizes)

# --- cookie with a bite taken out ---
# The bite is repainted with the SAME absolute-coordinate gradient as the badge,
# so it blends seamlessly into the background (no path-boolean needed).
$cookieBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#d97706'))
$g.FillEllipse($cookieBrush, 78, 92, 304, 304)   # center (230,244) r152
$cookiePen = New-Object System.Drawing.Pen([System.Drawing.ColorTranslator]::FromHtml('#92400e'), 10)
$g.DrawEllipse($cookiePen, 78, 92, 304, 304)
$g.FillEllipse($brush, 296, 52, 168, 168)        # bite: same gradient = seamless (no outline: the cookie's own rim ends at the bite)

# chocolate chips (kept clear of the bite)
$chipBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#78350f'))
foreach ($c in @(@(168, 176, 44), @(252, 236, 36), @(150, 282, 34), @(236, 330, 40), @(300, 268, 30))) {
  $g.FillEllipse($chipBrush, $c[0] - $c[2] / 2, $c[1] - $c[2] / 2, $c[2], $c[2])
}

# --- emerald shield, bottom-right ---
$shield = New-Object System.Drawing.Drawing2D.GraphicsPath
$shield.AddLine(296, 288, 412, 288)
$shield.AddLine(412, 288, 412, 356)
$shield.AddBezier(412, 356, 412, 398, 386, 428, 354, 446)
$shield.AddBezier(354, 446, 322, 428, 296, 398, 296, 356)
$shield.CloseFigure()
$shieldBrush = New-Object System.Drawing.SolidBrush([System.Drawing.ColorTranslator]::FromHtml('#10b981'))
$g.FillPath($shieldBrush, $shield)
$shieldPen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 14)
$shieldPen.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$shieldPen.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$g.DrawPath($shieldPen, $shield)

# white checkmark inside the shield
$check = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 18)
$check.StartCap = [System.Drawing.Drawing2D.LineCap]::Round
$check.EndCap = [System.Drawing.Drawing2D.LineCap]::Round
$check.LineJoin = [System.Drawing.Drawing2D.LineJoin]::Round
$pts = @(
  (New-Object System.Drawing.Point(322, 352)),
  (New-Object System.Drawing.Point(346, 380)),
  (New-Object System.Drawing.Point(388, 322))
)
$g.DrawLines($check, $pts)

$g.Dispose()
$out = Join-Path (Split-Path $PSScriptRoot -Parent) 'build\icon.png'
New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()
Write-Output "wrote $out"
