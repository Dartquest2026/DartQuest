param([Parameter(Mandatory)][string]$scorer)
# Run from dartquest after vite build with WebView2 SDK unpacked into webview/
$release="release-"+[guid]::NewGuid().ToString("N")
$ErrorActionPreference="Stop"
$csc="C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
New-Item -ItemType Directory -Force $release | Out-Null
Copy-Item webview/lib/net462/Microsoft.Web.WebView2.Core.dll,webview/lib/net462/Microsoft.Web.WebView2.WinForms.dll,webview/build/native/x64/WebView2Loader.dll,webview/LICENSE.txt,webview/NOTICE.txt $release
New-Item -ItemType Directory -Force $release\www | Out-Null
Copy-Item dist/* $release\www -Recurse -Force
Add-Type -AssemblyName System.Drawing
$img=[Drawing.Image]::FromFile((Get-ChildItem $release\www/assets/dartquest-logo*.png)[0].FullName)
$b=[Drawing.Bitmap]::new(128,128)
$g=[Drawing.Graphics]::FromImage($b)
$s=128/[math]::Max($img.Width,$img.Height)
$g.DrawImage($img,[int](64-$img.Width*$s/2),[int](64-$img.Height*$s/2),[int]($img.Width*$s),[int]($img.Height*$s))
$f=[IO.File]::Create("$PWD/windows\app.ico")
[Drawing.Icon]::FromHandle($b.GetHicon()).Save($f)
$f.Close()
& $csc /nologo /target:winexe /platform:x64 /win32icon:windows\app.ico /win32manifest:windows\app.manifest /out:$release\DartQuest.exe /r:$release\Microsoft.Web.WebView2.Core.dll /r:$release\Microsoft.Web.WebView2.WinForms.dll windows\App.cs windows\BoardWindow.cs
if($LASTEXITCODE){throw "App"}
if((Get-FileHash $scorer).Hash -ne 'B22F34F33D47D4CF5E0D68234E0E8101FA666607F62041681AE92B98CF350AD9'){throw "Scorer-Version prüfen"}
Copy-Item $scorer $release/DartQuest-Scorer.exe
Compress-Archive $release\* payload.zip -Force
& $csc /nologo /target:winexe /platform:x64 /win32icon:windows\app.ico /out:DartQuest-Setup.exe /resource:payload.zip,payload /r:System.IO.Compression.dll /r:System.IO.Compression.FileSystem.dll windows\Setup.cs
if($LASTEXITCODE){throw "Setup"}
