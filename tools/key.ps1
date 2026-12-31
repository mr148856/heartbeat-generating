# 向指定进程的可见主窗口投递按键（PostMessage，不依赖前台焦点）：pwsh tools/key.ps1 -Key space [-Proc aozora-letter] [-N 3] [-Delay 250]
param([string]$Proc = 'aozora-letter', [string]$Key = 'space', [int]$N = 1, [int]$Delay = 250)
$map = @{ space = 0x20; enter = 0x0D; esc = 0x1B; left = 0x25; up = 0x26; right = 0x27; down = 0x28; a = 0x41; l = 0x4C; s = 0x53; f11 = 0x7A; d1 = 0x31; d2 = 0x32; d3 = 0x33 }
$vk = $map[$Key.ToLower()]; if (-not $vk) { Write-Output "unknown key $Key"; exit 1 }
Add-Type @"
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
public class K {
  public delegate bool EnumProc(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumProc cb, IntPtr l);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool GetClientRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint msg, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int cmd);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  public static IntPtr Biggest(uint pid) {
    IntPtr best = IntPtr.Zero; long area = 0;
    EnumWindows((h, l) => {
      uint p; GetWindowThreadProcessId(h, out p);
      if (p == pid && IsWindowVisible(h)) { RECT r; GetClientRect(h, out r); long a = (long)(r.R - r.L) * (r.B - r.T); if (a > area) { area = a; best = h; } }
      return true; }, IntPtr.Zero);
    return best;
  }
}
"@
$p = Get-Process -Name $Proc -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $p) { Write-Output "no process $Proc"; exit 1 }
$h = [K]::Biggest([uint32]$p.Id)
if ($h -eq [IntPtr]::Zero) { Write-Output "no window"; exit 1 }
[void][K]::ShowWindow($h, 9); [void][K]::SetForegroundWindow($h); Start-Sleep -Milliseconds 300
for ($i = 0; $i -lt $N; $i++) {
  [void][K]::PostMessage($h, 0x100, [IntPtr]$vk, [IntPtr]1)
  Start-Sleep -Milliseconds 40
  [void][K]::PostMessage($h, 0x101, [IntPtr]$vk, [IntPtr]0xC0000001L)
  Start-Sleep -Milliseconds $Delay
}
Write-Output "sent $N x $Key"
