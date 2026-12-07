# Alive'ı kaynaktan derler: Windows ile gelen .NET Framework C# derleyicisini kullanır, ek indirme gerekmez.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$bin = Join-Path $root 'bin'
New-Item -ItemType Directory -Force $bin | Out-Null
$csc = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $csc)) { throw '.NET Framework C# derleyicisi bulunamadı; 64 bit Windows üzerinde derleyin.' }
$appVersion = (Get-Content -LiteralPath (Join-Path $root '..\tools\version.json') -Raw | ConvertFrom-Json).version
if ($appVersion -notmatch '^\d+\.\d+\.\d+$') { throw 'Geçersiz sürüm numarası' }
$versionSource = Join-Path $bin 'Alive-version.cs'
$versionText = @"
using System.Reflection;
[assembly: AssemblyTitle("Alive")]
[assembly: AssemblyProduct("Alive")]
[assembly: AssemblyVersion("$appVersion.0")]
[assembly: AssemblyFileVersion("$appVersion.0")]
[assembly: AssemblyCopyright("Copyright 2026 mew1010")]
"@
[IO.File]::WriteAllText($versionSource, $versionText, (New-Object Text.UTF8Encoding($false)))
& $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32manifest:"$root\app.manifest" `
    /win32icon:"$root\Alive.ico" `
    /out:"$bin\Alive.exe" `
    /r:System.dll /r:System.Drawing.dll /r:System.Windows.Forms.dll /r:System.Web.Extensions.dll `
    "$root\Alive.cs" "$root\Brain.cs" "$root\PetWindow.cs" "$root\Native.cs" "$versionSource"
if ($LASTEXITCODE -ne 0) { throw 'Derleme başarısız' }
Copy-Item -LiteralPath (Join-Path $root 'Alive.ico') -Destination (Join-Path $bin 'Alive.ico') -Force
Write-Host "Derleme tamamlandı: $bin\Alive.exe"
