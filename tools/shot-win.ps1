# 截取指定进程的可见主窗口（PrintWindow，后台也能截）：pwsh tools/shot-win.ps1 -Proc aozora-letter -Out <abs.png>
param([string]$Proc = 'aozora-letter', [string]$Out = 'D:\Master Local APP\aozora-letter\shots\win.png')
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class W {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr h);
  [DllImport("user32.dll")] public static extern bool PrintWindow(IntPtr h, IntPtr dc, uint flags);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  public static List<IntPtr> Find(uint pid) {
    var r = new List<IntPtr>();
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p == pid && IsWindowVisible(h)) r.Add(h); return true; }, IntPtr.Zero);
    return r;
  }
}
"@
[void][W]::SetProcessDPIAware()
$procs = Get-Process -Name $Proc -ErrorAction SilentlyContinue
if (-not $procs) { Write-Output "no process $Proc"; exit 1 }
$hs = @(); foreach ($p in $procs) { $hs += [W]::Find([uint32]$p.Id) }
if ($hs.Count -eq 0) { Write-Output "no visible window for $Proc"; exit 1 }
# 取客户区最大的那个窗口
$best = [IntPtr]::Zero; $bw = 0; $bh = 0
foreach ($cand in $hs) { $rr = New-Object W+RECT; [void][W]::GetClientRect($cand, [ref]$rr); if (($rr.R - $rr.L) * ($rr.B - $rr.T) -gt $bw * $bh) { $best = $cand; $bw = $rr.R - $rr.L; $bh = $rr.B - $rr.T } }
$h = $best
[void][W]::ShowWindow($h, 9); [void][W]::SetForegroundWindow($h); Start-Sleep -Milliseconds 800
$r = New-Object W+RECT
[void][W]::GetClientRect($h, [ref]$r)
$w = $r.R - $r.L; $hh = $r.B - $r.T
if ($w -le 0 -or $hh -le 0) { Write-Output "bad client size ${w}x${hh}"; exit 1 }
$bmp = New-Object System.Drawing.Bitmap $w, $hh
$g = [System.Drawing.Graphics]::FromImage($bmp)
$dc = $g.GetHdc()
[void][W]::PrintWindow($h, $dc, 2)
$g.ReleaseHdc($dc)
# 缩到 1280 宽，存 JPEG（PNG 2560 宽超过读取上限）
$scale = 1280 / $w
$small = New-Object System.Drawing.Bitmap 1280, ([int]($hh * $scale))
$g2 = [System.Drawing.Graphics]::FromImage($small)
$g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g2.DrawImage($bmp, 0, 0, $small.Width, $small.Height)
$small.Save($Out, [System.Drawing.Imaging.ImageFormat]::Jpeg)
$g.Dispose(); $bmp.Dispose(); $g2.Dispose(); $small.Dispose()
Write-Output "saved $Out (${w}x${hh})"
