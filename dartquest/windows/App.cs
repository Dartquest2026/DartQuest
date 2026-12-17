using System;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
class DartQuest : Form {
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
 [System.Runtime.InteropServices.DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hwnd,int cmd);
 static void OpenScorer(){
  foreach(var name in new[]{"DartQuest-Scorer","DartQuest-Test"}){
   foreach(var p in System.Diagnostics.Process.GetProcessesByName(name)){
    if(p.MainWindowHandle==IntPtr.Zero) continue;
    ShowWindow(p.MainWindowHandle,9);
    SetForegroundWindow(p.MainWindowHandle);
    return;
   }
  }
  var path=Path.Combine(Application.StartupPath,"DartQuest-Scorer.exe");
  try{System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(path){WorkingDirectory=Application.StartupPath});}
  catch(Exception e){MessageBox.Show(e.Message,"DartQuest Scorer");}
 }
 [STAThread] static void Main(string[] args) {
  if(args.Length>0 && args[0]=="--runtime"){try{CoreWebView2Environment.GetAvailableBrowserVersionString();}catch{Environment.ExitCode=1;}return;} Application.EnableVisualStyles();
  var f = new DartQuest {Text="DartQuest", StartPosition=FormStartPosition.Manual, FormBorderStyle=FormBorderStyle.None, Bounds=Screen.PrimaryScreen.Bounds, BackColor=System.Drawing.Color.FromArgb(11,17,24), Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath)};
  var w=new WebView2 {Dock=DockStyle.Fill};
  f.Controls.Add(w);
  f.Shown += async delegate {
   try {
    var env=await CoreWebView2Environment.CreateAsync(null,args.Length>0 ? Path.Combine(Application.StartupPath,"TestProfile") : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DartQuest","Profile"));
    await w.EnsureCoreWebView2Async(env);
    var c=w.CoreWebView2;
    c.SetVirtualHostNameToFolderMapping("dartquest.example",Path.Combine(Application.StartupPath,"www"),CoreWebView2HostResourceAccessKind.DenyCors);
    c.NewWindowRequested+=(s,e)=>{e.Handled=true; if(e.Uri.StartsWith("https://") || e.Uri.StartsWith("mailto:")) System.Diagnostics.Process.Start(e.Uri);};
    bool testing=args.Length>0 && args[0]=="--test";
    var display=new BoardWindow(f,env,testing);
    c.WebMessageReceived+=(sender,e)=>{
     if(new Uri(e.Source).GetLeftPart(UriPartial.Authority)!="https://dartquest.example")return;
     if(e.WebMessageAsJson=="\"monitor\""){display.Choose();return;}
     if(e.WebMessageAsJson=="\"scorer\""){OpenScorer();return;}
     if(e.WebMessageAsJson=="\"exit\""){
      if(testing) Environment.ExitCode=0;
      f.BeginInvoke(new Action(f.Close));
     }
     if(e.WebMessageAsJson=="\"toggle\""){
      var screen=Screen.FromControl(f);
      bool full=f.FormBorderStyle==FormBorderStyle.None;
      f.WindowState=FormWindowState.Normal;
      f.FormBorderStyle=full?FormBorderStyle.Sizable:FormBorderStyle.None;
      var area=screen.WorkingArea;
      f.Bounds=full?System.Drawing.Rectangle.Inflate(area,-area.Width/12,-area.Height/12):screen.Bounds;
     }
    };
    await c.AddScriptToExecuteOnDocumentCreatedAsync(@"window.addEventListener('keydown',e=>{
      if(e.key==='F11'){e.preventDefault();if(!e.repeat)window.chrome.webview.postMessage('toggle')}
    },true)");
    if(testing){
     var timer=new Timer {Interval=5000};
     Environment.ExitCode=1;
     timer.Tick+=async delegate {
      timer.Stop();
      var info=await c.ExecuteScriptAsync("JSON.stringify([innerWidth,innerHeight,devicePixelRatio,document.querySelector('.desktop-exit')?.innerText,document.querySelector('.desktop-exit')?.getBoundingClientRect().bottom])");
      File.WriteAllText("fullscreen-test.txt",f.Bounds+" "+Screen.FromControl(f).Bounds+" "+info);
      if(f.Bounds!=Screen.FromControl(f).Bounds || f.FormBorderStyle!=FormBorderStyle.None){f.Close();return;}
      await c.ExecuteScriptAsync("document.querySelector('.desktop-exit')?.click()");
      var timeout=new Timer{Interval=2000};
      timeout.Tick+=delegate{timeout.Stop();f.Close();};
      timeout.Start();
     };
     timer.Start();
    }
    c.Navigate("https://dartquest.example/index.html");
   }catch(Exception ex){if(args.Length>0)File.WriteAllText("test-error.txt",ex.ToString());else MessageBox.Show(ex.Message,"DartQuest");Environment.ExitCode=1;f.Close();}
  };
  Application.Run(f);
 }
}
