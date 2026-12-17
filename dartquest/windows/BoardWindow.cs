using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class BoardWindow {
 readonly Form owner;
 readonly CoreWebView2Environment env;
 readonly string preference;
 Form board;
 ContextMenuStrip menu;
 public BoardWindow(Form main,CoreWebView2Environment environment,bool testing){
  owner=main;env=environment;
  preference=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"DartQuest","Monitor.txt");
  if(!testing && File.Exists(preference)){
   try{
    string saved=File.ReadAllText(preference);
    foreach(var s in Screen.AllScreens) if(s.DeviceName==saved && s.DeviceName!=Screen.FromControl(main).DeviceName) Open(s);
   }catch(IOException){}
  }
 }
 public void Choose(){
  if(menu!=null)menu.Dispose();
  menu=new ContextMenuStrip{Font=new Font("Segoe UI",12),ShowImageMargin=false};
  menu.Items.Add("Board-Anzeige").Enabled=false;
  int i=0;
  foreach(var s in Screen.AllScreens){
   var monitor=s;
   var label="Monitor "+(++i)+"   "+s.Bounds.Width+" × "+s.Bounds.Height;
   if(s.DeviceName==Screen.FromControl(owner).DeviceName)menu.Items.Add(label+"   (Spiel)").Enabled=false;
   else menu.Items.Add(label,null,(a,b)=>Open(monitor));
  }
  menu.Items.Add("Vorschau im Fenster",null,(a,b)=>Open(null));
  menu.Items.Add("Anzeige ausschalten",null,(a,b)=>{if(board!=null)board.Close();Save("");});
  var choices=new System.Collections.Generic.List<ToolStripItem>();
  foreach(ToolStripItem item in menu.Items)if(item.Enabled)choices.Add(item);
  menu.KeyDown+=(s,e)=>{
   int n=choices.FindIndex(item=>item.Selected);
   if(e.KeyCode==Keys.Subtract) menu.Close();
   else if(e.KeyCode==Keys.NumPad5 && n>=0){menu.Close();choices[n].PerformClick();}
   else if(e.KeyCode==Keys.NumPad8||e.KeyCode==Keys.Multiply)choices[(n+choices.Count-1)%choices.Count].Select();
   else if(e.KeyCode==Keys.NumPad2||e.KeyCode==Keys.Add)choices[(n+1)%choices.Count].Select();
   else return;
   e.SuppressKeyPress=true;
  };
  menu.Show(owner,new Point(Math.Max(0,owner.ClientSize.Width/2-160),Math.Max(0,owner.ClientSize.Height/2-90)));
  choices[0].Select();
 }
 void Save(string value){
  try{Directory.CreateDirectory(Path.GetDirectoryName(preference));File.WriteAllText(preference,value);}
  catch(Exception e){MessageBox.Show(e.Message,"Monitorwahl");}
 }
 async void Open(Screen screen){
  if(board!=null)board.Close();
  var f=new Form{Text="DartQuest · Board-Anzeige",BackColor=Color.FromArgb(8,15,22),Icon=owner.Icon,StartPosition=FormStartPosition.Manual};
  board=f;
  var area=Screen.FromControl(owner).WorkingArea;
  if(screen==null)f.Bounds=new Rectangle(area.Left+area.Width/5,area.Top+area.Height/6,area.Width*3/5,area.Height*3/5);
  else {f.FormBorderStyle=FormBorderStyle.None;f.Bounds=screen.Bounds;}
  var w=new WebView2{Dock=DockStyle.Fill};
  f.Controls.Add(w);
  f.FormClosed+=(s,e)=>{if(board==f)board=null;};
  f.Show(owner);
  try{
   await w.EnsureCoreWebView2Async(env);
   if(f.IsDisposed)return;
   w.CoreWebView2.SetVirtualHostNameToFolderMapping("dartquest.example",Path.Combine(Application.StartupPath,"www"),CoreWebView2HostResourceAccessKind.DenyCors);
   w.CoreWebView2.WebMessageReceived+=(s,e)=>{if(e.WebMessageAsJson=="\"close\"")f.Close();};
   w.CoreWebView2.Navigate("https://dartquest.example/board.html");
   if(screen!=null){Save(screen.DeviceName);owner.Activate();}
  }catch(Exception e){if(!f.IsDisposed){f.Close();MessageBox.Show(e.Message,"Board-Anzeige");}}
 }
}
