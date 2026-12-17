using System;
using System.IO;
using System.IO.Compression;
using System.Windows.Forms;
using System.Diagnostics;
using Microsoft.Win32;
using System.Reflection;
class Setup {
 const string key=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\DartQuest";
 static string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","DartQuest");
 static string exe=Path.Combine(root,"DartQuest.exe");
 static string[] links={Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"DartQuest.lnk"),Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),"DartQuest.lnk")};
 static bool Ask(string text){return MessageBox.Show(text,"DartQuest",MessageBoxButtons.YesNo,MessageBoxIcon.Question)==DialogResult.Yes;}
 [STAThread] static int Main(string[] args){
  try{
   if(args.Length==2 && args[0]=="--check"){Extract(args[1]);return 0;}
   if(args.Length==0 && File.Exists(exe) && File.Exists(Path.Combine(root,"DartQuest-Scorer.exe"))){
    string installed=Path.Combine(root,"DartQuest-Setup.exe");
    if(File.Exists(installed)){
     using(var sha=System.Security.Cryptography.SHA256.Create())
     using(var a=File.OpenRead(installed))
     using(var b=File.OpenRead(Application.ExecutablePath)){
      if(Convert.ToBase64String(sha.ComputeHash(a))==Convert.ToBase64String(sha.ComputeHash(b))){
       if(Process.GetProcessesByName("DartQuest").Length==0)Process.Start(exe);
       return 0;
      }
     }
    }
   }
   if(Process.GetProcessesByName("DartQuest-Scorer").Length>0)throw new Exception("Bitte zuerst den DartQuest Scorer schließen.");
   if(Process.GetProcessesByName("DartQuest").Length>0)throw new Exception("Bitte zuerst DartQuest schließen.");
   if(args.Length==1 && args[0]=="/remove"){
    if(!Ask("DartQuest deinstallieren? Lokale Spielstände und Anmeldedaten bleiben im Benutzerprofil erhalten."))return 0;
    foreach(var l in links)File.Delete(l);
    using(var z=Archive())foreach(var e in z.Entries)if(e.Name.Length>0)File.Delete(Path.Combine(root,e.FullName));
    Registry.CurrentUser.DeleteSubKeyTree(key,false);
    MessageBox.Show("DartQuest wurde entfernt.","DartQuest");
    return 0;
   }
   if(!Ask("DartQuest 0.1.3 für dieses Benutzerkonto installieren?\n\n"+root+"\n\nEinträge auf dem Desktop und im Startmenü werden erstellt."))return 0;
   Extract(root);
   string uninstall=Path.Combine(root,"DartQuest-Setup.exe");
   if(Application.ExecutablePath!=uninstall)File.Copy(Application.ExecutablePath,uninstall,true);
   dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
   foreach(var l in links){dynamic shortcut=shell.CreateShortcut(l); shortcut.TargetPath=exe;shortcut.WorkingDirectory=root;shortcut.Save();}
   using(var k=Registry.CurrentUser.CreateSubKey(key)){
    k.SetValue("DisplayName","DartQuest");k.SetValue("DisplayVersion","0.1.3");k.SetValue("DisplayIcon",exe);
    k.SetValue("UninstallString","\""+uninstall+"\" /remove");
   }
   var check=Process.Start(exe,"--runtime");check.WaitForExit();if(check.ExitCode!=0){if(Ask("Microsoft Edge WebView2 Runtime fehlt. Microsoft-Downloadseite öffnen?"))Process.Start("https://developer.microsoft.com/microsoft-edge/webview2/");return 0;}
   if(Ask("Installation abgeschlossen. DartQuest jetzt starten?"))Process.Start(exe);
   return 0;
  }catch(Exception ex){if(args.Length!=2)MessageBox.Show(ex.Message,"DartQuest");return 1;}
 }

 static ZipArchive Archive(){return new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("payload"));}
 static void Extract(string dest){
  using(var z=Archive())foreach(var e in z.Entries)if(e.Name.Length>0){
   string p=Path.Combine(dest,e.FullName);Directory.CreateDirectory(Path.GetDirectoryName(p));e.ExtractToFile(p,true);
  }
 }
}
