// Alive · masaüstünde yaşayan canlılar
//
// Yaptıkları:
//   1. Canlıyı (şimdilik Tarçın) her pencerenin üstünde, görev çubuğunu zemin bilen saydam bir pencerede yaşatır (PetWindow, Brain)
//   2. Tepsi simgesi ve menüsü: çağır, uyut, çizim tarzı, boy, hareketlilik, dil, Windows ile başlat, güncelle, çıkış
//   3. Tam ekran uygulamada, kilitli oturumda ve kapalı ekranda canlıyı gizler
//   4. Güncelleme: GitHub'daki tools/version.json yeniyse tools\update.ps1 (git pull, derleme, yeniden açma)
//
// Windows'taki .NET Framework derleyicisiyle derlenir (C# 5), bkz. build.ps1.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

static class Program
{
    public static readonly string ExitEventName = "AliveHost_Exit" + InstallProfile.Suffix;
    public static readonly string CallEventName = "AliveHost_Call" + InstallProfile.Suffix;

    static void Signal(string name)
    {
        Native.AllowSetForegroundWindow(-1);
        EventWaitHandle ev;
        if (EventWaitHandle.TryOpenExisting(name, out ev)) ev.Set();
    }

    // Alive.exe --exit: çalışan örnek kapanır. Alive.exe (zaten çalışıyorsa): canlı çağrılır. --autostart: oturum açılışı
    [STAThread]
    static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--exit") { Signal(ExitEventName); return; }
        bool autostart = Array.IndexOf(args, "--autostart") >= 0;
        bool created;
        var mutex = new Mutex(true, "AliveHost_Singleton" + InstallProfile.Suffix, out created);
        if (!created)
        {
            if (!autostart) Signal(CallEventName);
            return;
        }
        Log.Rotate();
        // Fiziksel pikselle çalışılır: ekran, görev çubuğu ve imleç koordinatları fiziksel pikseldir
        if (!Native.SetProcessDpiAwarenessContext(new IntPtr(-4))) Native.SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.SetUnhandledExceptionMode(UnhandledExceptionMode.CatchException);
        Application.ThreadException += delegate(object s, ThreadExceptionEventArgs e) { Log.Write("İşlenmeyen hata: " + e.Exception); };
        AppDomain.CurrentDomain.UnhandledException += delegate(object s, UnhandledExceptionEventArgs e) { Log.Write("Ölümcül hata: " + e.ExceptionObject); };
        string root = Path.GetFullPath(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, @"..\.."));
        foreach (string a in args) if (!a.StartsWith("--")) root = a;
        try { Application.Run(new HostContext(root)); }
        catch (Exception ex)
        {
            Log.Write("Başlatılamadı: " + ex);
            MessageBox.Show(I18n.T("errStart", "msg", ex.Message) + "\n\n" + I18n.T("errSeeLog", "path", Log.FilePath), "Alive");
        }
        GC.KeepAlive(mutex);
    }
}

static class Log
{
    public static readonly string DataDir = InstallProfile.DataDir;
    public static readonly string FilePath = Path.Combine(DataDir, "host.log");

    // Açılışta 1 MB'ı aşan günlük host.log.old olur
    public static void Rotate()
    {
        try
        {
            var f = new FileInfo(FilePath);
            if (!f.Exists || f.Length <= 1048576) return;
            File.Delete(FilePath + ".old");
            f.MoveTo(FilePath + ".old");
        }
        catch { }
    }

    public static void Write(string msg)
    {
        try
        {
            Directory.CreateDirectory(DataDir);
            File.AppendAllText(FilePath, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss ") + msg + "\r\n");
        }
        catch { }
    }
}

static class Json
{
    static readonly JavaScriptSerializer S = new JavaScriptSerializer();
    public static object Parse(string s) { return S.DeserializeObject(s); }
    public static string Stringify(object o) { return S.Serialize(o); }
    public static Dictionary<string, object> Obj(params object[] kv)
    {
        var d = new Dictionary<string, object>();
        for (int i = 0; i + 1 < kv.Length; i += 2) d[(string)kv[i]] = kv[i + 1];
        return d;
    }
}

// %LOCALAPPDATA%\Alive\settings.json; yalnız tanınan değerler kabul edilir
static class Settings
{
    static readonly string FilePath = Path.Combine(Log.DataDir, "settings.json");
    public static string Pet = "cat";
    public static string Style = "hd";                  // "hd" yüksek çözünürlük, "pixel" piksel
    public static int Size = 96;                        // mantıksal px: 64 küçük, 80 orta, 96 büyük
    public static string Activity = "normal";           // calm, normal, playful
    public static string Lang = "auto";
    public static string SeenVersion = "";              // yenilikleri gösterilmiş son sürüm (boşsa ilk kurulum)

    public static readonly string[] Styles = { "hd", "pixel" };
    public static readonly int[] Sizes = { 64, 80, 96 };
    public static readonly string[] Activities = { "calm", "normal", "playful" };

    public static double ActivityFactor { get { return Activity == "calm" ? 0.6 : Activity == "playful" ? 1.6 : 1; } }

    public static void Load()
    {
        try
        {
            if (!File.Exists(FilePath)) return;
            var root = Json.Parse(File.ReadAllText(FilePath, Encoding.UTF8)) as Dictionary<string, object>;
            if (root == null) return;
            object v;
            if (root.TryGetValue("style", out v) && Array.IndexOf(Styles, v as string) >= 0) Style = (string)v;
            if (root.TryGetValue("size", out v) && v is int && Array.IndexOf(Sizes, (int)v) >= 0) Size = (int)v;
            if (root.TryGetValue("activity", out v) && Array.IndexOf(Activities, v as string) >= 0) Activity = (string)v;
            if (root.TryGetValue("lang", out v) && v is string) Lang = (string)v;
            if (root.TryGetValue("seen", out v) && v is string) SeenVersion = (string)v;
            Log.Write("Ayarlar okundu: " + Style + ", " + Size + ", " + Activity);
        }
        catch (Exception ex) { Log.Write("Ayarlar okunamadı (varsayılanlar kullanılacak): " + ex.Message); }
    }

    public static void Save()
    {
        try
        {
            Directory.CreateDirectory(Log.DataDir);
            string tmp = FilePath + ".tmp";               // önce geçici dosya: yarıda kesilen yazma ayarları bozmasın
            File.WriteAllText(tmp, Json.Stringify(Json.Obj("version", 1, "pet", Pet, "style", Style, "size", Size,
                "activity", Activity, "lang", Lang, "seen", SeenVersion)), new UTF8Encoding(false));
            if (File.Exists(FilePath)) File.Replace(tmp, FilePath, null); else File.Move(tmp, FilePath);
        }
        catch (Exception ex) { Log.Write("Ayarlar kaydedilemedi: " + ex.Message); }
    }
}

// Arayüz metinleri i18n/<dil>.json içindeki "host" bölümünde. Varsayılan sistem dili; desteklenmeyen dilde İngilizce
static class I18n
{
    public static readonly string[] Supported = { "en", "tr" };
    public static string Code = "en", Sys = "en";
    static Dictionary<string, object> cur, en;

    public static void Load(string root, string setting)
    {
        string two = System.Globalization.CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
        Sys = Array.IndexOf(Supported, two) >= 0 ? two : "en";
        Code = Array.IndexOf(Supported, setting) >= 0 ? setting : Sys;
        en = Read(root, "en");
        cur = Code == "en" ? en : Read(root, Code);
    }

    static Dictionary<string, object> Read(string root, string code)
    {
        try
        {
            var d = Json.Parse(File.ReadAllText(Path.Combine(Path.Combine(root, "i18n"), code + ".json"), Encoding.UTF8)) as Dictionary<string, object>;
            object h;
            return d != null && d.TryGetValue("host", out h) ? h as Dictionary<string, object> : null;
        }
        catch (Exception ex) { Log.Write("Dil dosyası okunamadı (" + code + "): " + ex.Message); return null; }
    }

    // {ad} yerine sonradan çift olarak verilen değer yazılır
    public static string T(string key, params string[] kv)
    {
        object v = null;
        bool found = (cur != null && cur.TryGetValue(key, out v)) || (en != null && en.TryGetValue(key, out v));
        string str = found ? (v as string ?? key) : key;
        for (int i = 0; i + 1 < kv.Length; i += 2) str = str.Replace("{" + kv[i] + "}", kv[i + 1]);
        return str;
    }
}

// Oturum kilidi ve ekranın açık/kapalı durumu
class SessionWatch : NativeWindow, IDisposable
{
    public bool Locked { get; private set; }
    public bool DisplayOff { get; private set; }
    IntPtr displayNotify;

    public SessionWatch()
    {
        var cp = new CreateParams();
        cp.Parent = new IntPtr(-3);                     // HWND_MESSAGE: yalnız mesaj penceresi
        CreateHandle(cp);
        if (!Native.WTSRegisterSessionNotification(Handle, 0)) Log.Write("Oturum kilidi bildirimi alınamıyor");
        var displayState = new Guid("6fe69556-704a-47a0-8f24-c28d936fda47");   // GUID_CONSOLE_DISPLAY_STATE
        displayNotify = Native.RegisterPowerSettingNotification(Handle, ref displayState, 0);
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x02B1 /* WM_WTSSESSION_CHANGE */)
        {
            long what = m.WParam.ToInt64();
            if (what == 7 || what == 8) Locked = what == 7;
        }
        if (m.Msg == 0x0218 /* WM_POWERBROADCAST */ && m.WParam.ToInt64() == 0x8013 /* PBT_POWERSETTINGCHANGE */)
            DisplayOff = Marshal.ReadInt32(m.LParam, 20) == 0;   // GUID (16) + uzunluk (4) + değer: 0 kapalı
        base.WndProc(ref m);
    }

    public void Dispose()
    {
        if (displayNotify != IntPtr.Zero) Native.UnregisterPowerSettingNotification(displayNotify);
        displayNotify = IntPtr.Zero;
        if (Handle != IntPtr.Zero) { Native.WTSUnRegisterSessionNotification(Handle); DestroyHandle(); }
    }
}

class HostContext : ApplicationContext
{
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run", RunName = "Alive";
    const string VersionUrl = "https://raw.githubusercontent.com/mew1010/Alive/main/tools/version.json";
    const string RepoUrl = "https://github.com/mew1010/Alive";

    readonly string root;
    readonly PetDef def;
    readonly PetWindow petWin;
    readonly NotifyIcon tray;
    readonly ContextMenuStrip menu;
    readonly ToolStripMenuItem updateItem, callItem, sleepItem, hideItem, styleItem, sizeItem, activityItem, langItem, autoStartItem, exitItem;
    readonly SessionWatch session = new SessionWatch();
    readonly System.Windows.Forms.Timer watch = new System.Windows.Forms.Timer(), updateTimer = new System.Windows.Forms.Timer();
    readonly EventWaitHandle exitEvent, callEvent;
    DateTime saveDue = DateTime.MaxValue;
    bool manualHide, exiting;

    // güncelleme
    string notifiedVersion, updateVersion;
    bool updateBusy, updateAuto;
    volatile bool checkReady;
    string checkLatest, checkError;
    Process updateProc;

    public HostContext(string root)
    {
        this.root = root;
        Log.Write("Başladı, klasör: " + root + ", sürüm " + CurrentVersion());
        Settings.Load();
        I18n.Load(root, Settings.Lang);
        def = PetDef.Load(Path.Combine(Path.Combine(root, "pets"), Settings.Pet));
        exitEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.ExitEventName);
        callEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.CallEventName);

        var bold = new Font(SystemFonts.MenuFont, FontStyle.Bold);
        updateItem = new ToolStripMenuItem("", UpdateArrow(), delegate { CheckForUpdates(false); }) { Font = bold };
        callItem = new ToolStripMenuItem("", null, delegate { CallPet(); }) { Font = bold };
        sleepItem = new ToolStripMenuItem("", null, delegate { petWin.Pet.SetSleep(!petWin.Pet.Sleeping); });
        hideItem = new ToolStripMenuItem("", null, delegate { manualHide = !manualHide; });
        styleItem = new ToolStripMenuItem("");
        foreach (string s in Settings.Styles) AddChoice(styleItem, "style_" + s, s, delegate(object v) { Settings.Style = (string)v; ApplyLook(); }, () => Settings.Style);
        sizeItem = new ToolStripMenuItem("");
        foreach (int s in Settings.Sizes) AddChoice(sizeItem, "size_" + s, s, delegate(object v) { Settings.Size = (int)v; ApplyLook(); }, () => Settings.Size);
        activityItem = new ToolStripMenuItem("");
        foreach (string s in Settings.Activities) AddChoice(activityItem, "activity_" + s, s, delegate(object v) { Settings.Activity = (string)v; petWin.Pet.Activity = Settings.ActivityFactor; }, () => Settings.Activity);
        langItem = new ToolStripMenuItem("");
        AddChoice(langItem, "lang_auto", "auto", SetLang, () => Array.IndexOf(I18n.Supported, Settings.Lang) >= 0 ? Settings.Lang : "auto");
        AddChoice(langItem, "lang_tr", "tr", SetLang, () => Settings.Lang);
        AddChoice(langItem, "lang_en", "en", SetLang, () => Settings.Lang);
        autoStartItem = new ToolStripMenuItem("", null, delegate { SetAutoStart(!IsAutoStart()); });
        exitItem = new ToolStripMenuItem("", null, delegate { Exit(); });

        menu = new ContextMenuStrip();
        menu.Items.AddRange(new ToolStripItem[] {
            updateItem, new ToolStripSeparator(),
            callItem, sleepItem, hideItem, new ToolStripSeparator(),
            styleItem, sizeItem, activityItem, langItem, autoStartItem, new ToolStripSeparator(),
            exitItem,
        });
        menu.Opening += delegate { ApplyTexts(); };
        ApplyTexts();

        tray = new NotifyIcon { Icon = new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Alive.ico")), Text = "Alive", ContextMenuStrip = menu };
        tray.MouseUp += delegate(object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) CallPet(); };
        tray.Visible = true;

        petWin = new PetWindow(def) { PopupMenu = menu };
        petWin.Pet.Activity = Settings.ActivityFactor;
        petWin.Hidden = delegate { return manualHide || session.Locked || session.DisplayOff || FullscreenFront(); };
        petWin.Configure(Settings.Style, Settings.Size);
        petWin.Show();

        ShowWelcomeOrNews();
        watch.Interval = 500;
        watch.Tick += delegate { Watch(); };
        watch.Start();
        updateTimer.Interval = 30000;                    // açılıştan 30 sn sonra ilk denetim, sonra saatte bir
        updateTimer.Tick += delegate { updateTimer.Interval = 3600000; CheckForUpdates(true); };
        updateTimer.Start();
    }

    string PetName { get { return def.NameIn(I18n.Code); } }

    // Alt menüde tek seçimli öğe
    void AddChoice(ToolStripMenuItem parent, string textKey, object value, Action<object> set, Func<object> current)
    {
        var item = new ToolStripMenuItem("") { Tag = textKey };
        item.Click += delegate { set(value); SaveSoon(); };
        parent.DropDownOpening += delegate { item.Checked = Equals(current(), value); };
        parent.DropDownItems.Add(item);
    }

    void ApplyTexts()
    {
        updateItem.Text = I18n.T("trayUpdate") + "  ·  " + I18n.T("trayVersion", "version", CurrentVersion());
        callItem.Text = I18n.T("trayCall", "name", PetName);
        sleepItem.Text = I18n.T(petWin != null && petWin.Pet.Sleeping ? "trayWake" : "traySleep", "name", PetName);
        hideItem.Text = I18n.T("trayHide", "name", PetName);
        hideItem.Checked = manualHide;
        styleItem.Text = I18n.T("trayStyle");
        sizeItem.Text = I18n.T("traySize");
        activityItem.Text = I18n.T("trayActivity");
        langItem.Text = I18n.T("trayLang");
        foreach (ToolStripMenuItem parent in new[] { styleItem, sizeItem, activityItem, langItem })
            foreach (ToolStripItem i in parent.DropDownItems) i.Text = I18n.T((string)i.Tag);
        autoStartItem.Text = I18n.T("trayAutostart");
        autoStartItem.Checked = IsAutoStart();
        exitItem.Text = I18n.T("trayExit");
    }

    void ApplyLook()
    {
        petWin.Configure(Settings.Style, Settings.Size);
        Log.Write("Görünüm: " + Settings.Style + ", " + Settings.Size);
    }

    void SetLang(object v)
    {
        Settings.Lang = (string)v;
        I18n.Load(root, Settings.Lang);
        ApplyTexts();
    }

    // Çağırınca imlecin üstünden ekrana düşer
    void CallPet()
    {
        manualHide = false;
        petWin.CallTo(Cursor.Position.X);
    }

    static Bitmap UpdateArrow()
    {
        var image = new Bitmap(16, 16);
        using (Graphics g = Graphics.FromImage(image))
        using (var back = new SolidBrush(Color.FromArgb(30, 160, 110)))
        {
            g.SmoothingMode = System.Drawing.Drawing2D.SmoothingMode.AntiAlias;
            g.FillEllipse(back, 0, 0, 15, 15);
            g.FillPolygon(Brushes.White, new[] { new PointF(7.5f, 3f), new PointF(12f, 8f), new PointF(9f, 8f), new PointF(9f, 12f), new PointF(6f, 12f), new PointF(6f, 8f), new PointF(3f, 8f) });
        }
        return image;
    }

    // Öndeki pencere bütün ekranı kaplıyor (tam ekran video, oyun, sunum): canlı gizlenir
    static readonly int OwnPid = Process.GetCurrentProcess().Id;
    static bool FullscreenFront()
    {
        IntPtr fg = Native.GetForegroundWindow();
        if (fg == IntPtr.Zero || !Native.IsWindowVisible(fg) || Native.IsCloaked(fg)) return false;
        if (Native.IsDesktopOrTaskbar(Native.ClassOf(fg))) return false;
        uint pid;
        Native.GetWindowThreadProcessId(fg, out pid);
        if (pid == OwnPid) return false;
        Native.RECT r;
        Native.GetWindowRect(fg, out r);
        Rectangle s = Screen.FromHandle(fg).Bounds;
        return s.Equals(Screen.PrimaryScreen.Bounds) && r.Left <= s.Left && r.Top <= s.Top && r.Right >= s.Right && r.Bottom >= s.Bottom;
    }

    // İlk açılışta hoş geldin; güncellemeden sonraki ilk açılışta whatsnew.json'daki yenilikler
    void ShowWelcomeOrNews()
    {
        string cur = CurrentVersion(), seen = Settings.SeenVersion;
        if (seen == cur) return;
        if (seen == "") Balloon(I18n.T("welcomeTitle", "name", PetName), I18n.T("welcomeBody", "name", PetName));
        else
        {
            try
            {
                var news = Json.Parse(File.ReadAllText(Path.Combine(root, "whatsnew.json"), Encoding.UTF8)) as Dictionary<string, object>;
                var lines = new List<string>();
                if (news != null)
                    foreach (var kv in news)
                    {
                        if (!IsNewer(kv.Key, seen) || IsNewer(kv.Key, cur)) continue;
                        var entry = kv.Value as Dictionary<string, object>;
                        object list;
                        if (entry == null || (!entry.TryGetValue(I18n.Code, out list) && !entry.TryGetValue("en", out list))) continue;
                        foreach (object o in (object[])list) if (o is string && lines.Count < 5) lines.Add("• " + o);
                    }
                if (lines.Count > 0) Balloon(I18n.T("newsTitle", "version", cur), string.Join("\n", lines.ToArray()));
            }
            catch (Exception ex) { Log.Write("Yenilikler okunamadı: " + ex.Message); }
        }
        Settings.SeenVersion = cur;
        SaveSoon();
    }

    void Balloon(string title, string text)
    {
        try { tray.ShowBalloonTip(8000, title, text, ToolTipIcon.Info); } catch { }
    }

    // ---- Güncelleme: GitHub tools/version.json sürümü okunur; yeniyse tools\update.ps1 çalışır ----
    static string CurrentVersion()
    {
        Version v = new Version(Application.ProductVersion);
        return v.Major + "." + v.Minor + "." + Math.Max(v.Build, 0);
    }

    static bool IsNewer(string latest, string current)
    {
        Version a, b;
        if (!Version.TryParse(latest, out a) || !Version.TryParse(current, out b)) return false;
        return new Version(a.Major, a.Minor, Math.Max(a.Build, 0)).CompareTo(new Version(b.Major, b.Minor, Math.Max(b.Build, 0))) > 0;
    }

    // auto: saatlik denetim; yalnız yeni sürümü bildirir, kurmaz. Menüden: yeni sürüm varsa hemen kurar
    void CheckForUpdates(bool auto)
    {
        if (updateBusy || exiting || updateProc != null) return;
        updateBusy = true;
        updateAuto = auto;
        if (!auto) updateItem.Enabled = false;
        ThreadPool.QueueUserWorkItem(delegate
        {
            string latest = null, err = null;
            try
            {
                System.Net.ServicePointManager.SecurityProtocol = (System.Net.SecurityProtocolType)3072;   // TLS 1.2
                using (var wc = new System.Net.WebClient())
                {
                    wc.Encoding = Encoding.UTF8;
                    wc.Headers[System.Net.HttpRequestHeader.UserAgent] = "Alive";
                    wc.Headers[System.Net.HttpRequestHeader.CacheControl] = "no-cache";
                    var o = Json.Parse(wc.DownloadString(VersionUrl + "?t=" + DateTime.UtcNow.Ticks)) as Dictionary<string, object>;
                    latest = o != null && o.ContainsKey("version") ? (o["version"] as string ?? "").Trim() : "";
                    Version tmp;
                    if (!Version.TryParse(latest, out tmp)) { latest = null; err = "version.json"; }
                }
            }
            catch (Exception ex) { err = ex.Message; }
            checkLatest = latest;
            checkError = err;
            checkReady = true;
        });
    }

    void FinishUpdateCheck()
    {
        updateBusy = false;
        updateItem.Enabled = true;
        string latest = checkLatest, current = CurrentVersion();
        string title = I18n.T("updateTitle");
        if (latest == null)
        {
            Log.Write("Güncelleme denetlenemedi: " + checkError);
            if (!updateAuto) Balloon(title, I18n.T("updateCheckFail", "msg", checkError ?? ""));
            return;
        }
        if (!IsNewer(latest, current))
        {
            Log.Write("Sürüm güncel: " + current + " (sunucudaki: " + latest + ")");
            if (!updateAuto) Balloon(title, I18n.T("updateNone", "version", current));
            return;
        }
        Log.Write("Yeni sürüm: " + latest + " (şu anki " + current + ")");
        updateVersion = latest;
        if (!updateAuto) { StartUpdate(); return; }
        if (notifiedVersion != latest) { notifiedVersion = latest; Balloon(title, I18n.T("updateReady", "version", latest)); }
    }

    // git kopyasında güncelleme betiği (programı kapatır, derler, yeniden açar); değilse GitHub sayfası
    void StartUpdate()
    {
        string script = Path.Combine(Path.Combine(root, "tools"), "update.ps1");
        bool canSelfUpdate = File.Exists(script) && (Directory.Exists(Path.Combine(root, ".git")) || File.Exists(Path.Combine(root, ".git")));
        string title = I18n.T("updateTitle");
        if (!canSelfUpdate)
        {
            Balloon(title, I18n.T("updateManual", "version", updateVersion));
            try { Process.Start(RepoUrl); } catch { }
            return;
        }
        try
        {
            Balloon(title, I18n.T("updateFound", "version", updateVersion));
            var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" + script + "\" -Silent");
            psi.WorkingDirectory = root;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            updateProc = Process.Start(psi);
        }
        catch (Exception ex)
        {
            Log.Write("Güncelleme betiği başlatılamadı: " + ex.Message);
            Balloon(title, I18n.T("updateStartFail", "msg", ex.Message));
        }
    }

    // ---- Windows ile başlat: kullanıcının Başlangıç klasöründe kısayol; olmazsa Run kaydı ----
    static string ShortcutPath { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "Alive.lnk"); } }

    static object OpenShortcut()
    {
        object shell = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        try { return shell.GetType().InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell, new object[] { ShortcutPath }); }
        finally { Marshal.FinalReleaseComObject(shell); }
    }

    static object Prop(object o, string name) { return o.GetType().InvokeMember(name, BindingFlags.GetProperty, null, o, null); }
    static void SetProp(object o, string name, object v) { o.GetType().InvokeMember(name, BindingFlags.SetProperty, null, o, new[] { v }); }

    static bool IsAutoStart()
    {
        if (File.Exists(ShortcutPath))
        {
            object link = null;
            try
            {
                link = OpenShortcut();
                string args = Prop(link, "Arguments") as string;
                if (string.Equals(Prop(link, "TargetPath") as string, Application.ExecutablePath, StringComparison.OrdinalIgnoreCase)
                    && args != null && args.Contains("--autostart")) return true;
            }
            catch { }
            finally { if (link != null) Marshal.FinalReleaseComObject(link); }
        }
        if (InstallProfile.Isolated) return false;
        using (RegistryKey k = Registry.CurrentUser.OpenSubKey(RunKey))
        {
            string v = k == null ? null : k.GetValue(RunName) as string;
            return v != null && v.IndexOf(Application.ExecutablePath, StringComparison.OrdinalIgnoreCase) >= 0;
        }
    }

    static bool CreateShortcut()
    {
        object link = null;
        try
        {
            link = OpenShortcut();
            SetProp(link, "TargetPath", Application.ExecutablePath);
            SetProp(link, "Arguments", "--autostart");
            SetProp(link, "WorkingDirectory", Path.GetDirectoryName(Application.ExecutablePath));
            SetProp(link, "IconLocation", Application.ExecutablePath + ",0");
            SetProp(link, "Description", "Alive");
            link.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
            return File.Exists(ShortcutPath);
        }
        catch (Exception ex) { Log.Write("Başlangıç kısayolu oluşturulamadı: " + ex.Message); return false; }
        finally { if (link != null) Marshal.FinalReleaseComObject(link); }
    }

    void SetAutoStart(bool on)
    {
        if (InstallProfile.Isolated) return;           // deneme profili kayda dokunmaz
        try
        {
            using (RegistryKey k = Registry.CurrentUser.CreateSubKey(RunKey))
            {
                if (on && !CreateShortcut()) k.SetValue(RunName, "\"" + Application.ExecutablePath + "\" --autostart");
                else k.DeleteValue(RunName, false);
            }
            if (!on && File.Exists(ShortcutPath)) File.Delete(ShortcutPath);
            Log.Write(on ? "Otomatik başlatma açıldı" : "Otomatik başlatma kapatıldı");
        }
        catch (Exception ex) { Log.Write("Otomatik başlatma ayarlanamadı: " + ex.Message); }
    }

    void SaveSoon() { saveDue = DateTime.Now.AddMilliseconds(600); }

    void Watch()
    {
        if (exitEvent.WaitOne(0)) { Exit(); return; }
        if (callEvent.WaitOne(0)) CallPet();
        if (checkReady) { checkReady = false; FinishUpdateCheck(); }
        if (updateProc != null && updateProc.HasExited)  // başarılı betik bu programı kapatır; açıkken bittiyse güncelleme alınamadı
        {
            int code = updateProc.ExitCode;
            Log.Write("Güncelleme tamamlanamadı (ayrıntı update.log içinde), çıkış kodu " + code);
            updateProc.Dispose(); updateProc = null;
            Balloon(I18n.T("updateTitle"), I18n.T(code == 2 ? "updateLocal" : code == 3 ? "updateNet" : "updateFail"));
        }
        if (DateTime.Now >= saveDue) { saveDue = DateTime.MaxValue; Settings.Save(); }
    }

    void Exit()
    {
        if (exiting) return;
        exiting = true;
        watch.Stop(); updateTimer.Stop();
        if (saveDue != DateTime.MaxValue) Settings.Save();
        tray.Visible = false;
        session.Dispose();
        petWin.Close();
        Log.Write("Çıkış");
        ExitThread();
    }
}

// Veri klasörü ve tek örnek kimliği. ALIVE_PROFILE_DIR ile yalıtılmış profil açılır (deneme için).
static class InstallProfile
{
    public static readonly string Override = Environment.GetEnvironmentVariable("ALIVE_PROFILE_DIR");
    public static readonly bool Isolated = !string.IsNullOrEmpty(Override);
    public static readonly string DataDir = Isolated ? Path.GetFullPath(Override) : Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Alive");
    public static readonly string Suffix = MakeSuffix();
    static string MakeSuffix()
    {
        if (!Isolated) return "";
        using (var hash = System.Security.Cryptography.SHA256.Create())
            return "_" + BitConverter.ToString(hash.ComputeHash(Encoding.UTF8.GetBytes(DataDir.ToUpperInvariant()))).Replace("-", "").Substring(0, 24);
    }
}
