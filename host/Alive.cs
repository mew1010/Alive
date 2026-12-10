// Alive · masaüstünde yaşayan canlılar
//
// Yaptıkları:
//   1. Canlıyı (şimdilik kedi) her pencerenin üstünde, görev çubuğunu zemin bilen saydam bir pencerede yaşatır (PetWindow, Brain);
//      ve ekrana bıraktığı geçici izler (Effects)
//   2. Ayar penceresi (ui/settings.html, WebView2): maskot ve adı, yaş, cins, boy, hareketlilik, davranışlar, hatırlatmalar, dil, güncelleme,
//      kaynak kullanımı (ResourceMonitor); güncellemeden sonraki ilk açılışta yenilikler bu pencerede gösterilir
//      Tepsi simgesi: sol tık ayarlar, sağ tık menü (ayarlar, çağır, uyut, gizle, Windows ile başlat, güncelle, çıkış)
//   3. Tam ekran uygulamada, kilitli oturumda ve kapalı ekranda canlıyı gizler
//   4. Hatırlatmalar (Reminders): su iç, ayağa kalk ve kullanıcının kendileri; vakti gelince kedinin başında balon (BubbleWindow)
//   5. Güncelleme: GitHub'daki tools/version.json yeniyse tools\update.ps1 (git pull, derleme, yeniden açma)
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
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;

static class Program
{
    public static readonly string ExitEventName = "AliveHost_Exit" + InstallProfile.Suffix;
    public static readonly string SettingsEventName = "AliveHost_Settings" + InstallProfile.Suffix;

    static void Signal(string name)
    {
        Native.AllowSetForegroundWindow(-1);
        EventWaitHandle ev;
        if (EventWaitHandle.TryOpenExisting(name, out ev)) ev.Set();
    }

    // Alive.exe --exit: çalışan örnek kapanır. Alive.exe (zaten çalışıyorsa): ayarlar açılır. --autostart: oturum açılışı, ayarlar açılmaz
    [STAThread]
    static void Main(string[] args)
    {
        if (args.Length > 0 && args[0] == "--exit") { Signal(ExitEventName); return; }
        bool autostart = Array.IndexOf(args, "--autostart") >= 0;
        bool created;
        var mutex = new Mutex(true, "AliveHost_Singleton" + InstallProfile.Suffix, out created);
        if (!created)
        {
            if (!autostart) Signal(SettingsEventName);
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
        if (!InstallProfile.Isolated) { Sunset.Run(root); GC.KeepAlive(mutex); return; }
        try { Application.Run(new HostContext(root, !autostart)); }
        catch (Exception ex)
        {
            Log.Write("Başlatılamadı: " + ex);
            MessageBox.Show(I18n.T("errStart", "msg", ex.Message) + "\n\n" + I18n.T("errSeeLog", "path", Log.FilePath), "Alive");
        }
        GC.KeepAlive(mutex);
    }
}

// 0.23.0: Alive, Flowers'ın içine taşındı. Son sürüm bunu duyurur, ayarları Flowers'a aktarır ve kendini bu bilgisayardan siler.
static class Sunset
{
    const string FlowersUrl = "https://github.com/mew1010/Flowers";

    public static void Run(string root)
    {
        I18n.Load(root, "auto");
        MessageBox.Show(I18n.T("sunsetBody"), I18n.T("sunsetTitle"), MessageBoxButtons.OK, MessageBoxIcon.Warning,
            MessageBoxDefaultButton.Button1, (MessageBoxOptions)0x40000);   // MB_TOPMOST
        try { Process.Start(new ProcessStartInfo(FlowersUrl) { UseShellExecute = true }); } catch (Exception ex) { Log.Write("Flowers sayfası açılamadı: " + ex.Message); }

        // ayarlar (ad, cins, hatırlatıcılar) Flowers'a geçer; aktarılamadıysa veri klasörü silinmez
        bool kept = true;
        try
        {
            string src = Path.Combine(Log.DataDir, "settings.json");
            string dst = Path.Combine(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Flowers"), "alive.json");
            if (File.Exists(src) && !File.Exists(dst))
            {
                Directory.CreateDirectory(Path.GetDirectoryName(dst));
                File.Copy(src, dst);
            }
            kept = !File.Exists(src) || File.Exists(dst);
        }
        catch (Exception ex) { kept = false; Log.Write("Ayarlar Flowers'a aktarılamadı: " + ex.Message); }

        try
        {
            string lnk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Startup), "Alive.lnk");
            if (File.Exists(lnk)) File.Delete(lnk);
            using (RegistryKey k = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run", true))
                if (k != null) k.DeleteValue("Alive", false);
        }
        catch (Exception ex) { Log.Write("Otomatik başlatma kaldırılamadı: " + ex.Message); }

        SelfDelete(root);   // günlüğe yazar, bu yüzden veri klasöründen önce

        try { if (kept && Directory.Exists(Log.DataDir)) Directory.Delete(Log.DataDir, true); }
        catch { }   // kalan dosyalar zararsızdır
    }

    // Çalışan exe kendi klasörünü silemez: gizli bir betik, program kapandıktan sonra klasörü siler ve kendini de siler.
    // Yalnızca gerçekten bir Alive kopyasıysa ve yol güvenliyse silinir.
    static void SelfDelete(string root)
    {
        try
        {
            root = Path.GetFullPath(root).TrimEnd('\\');
            string profile = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile).TrimEnd('\\');
            bool real = File.Exists(Path.Combine(root, @"host\Alive.cs")) && File.Exists(Path.Combine(root, @"tools\update.ps1")) && Directory.Exists(Path.Combine(root, ".git"));
            bool inside = Application.ExecutablePath.StartsWith(root + "\\", StringComparison.OrdinalIgnoreCase);
            bool deep = root.Length > 8 && !string.Equals(root, profile, StringComparison.OrdinalIgnoreCase)
                && !profile.StartsWith(root + "\\", StringComparison.OrdinalIgnoreCase);
            if (!real || !inside || !deep || root.IndexOfAny("%&\"^!<>|".ToCharArray()) >= 0) { Log.Write("Klasör silinmedi: " + root); return; }

            string cmd = Path.Combine(Path.GetTempPath(), "alive-kaldir-" + Guid.NewGuid().ToString("N") + ".cmd");
            File.WriteAllText(cmd, string.Join("\r\n", new[] {
                "@echo off", "chcp 65001 >nul", "set n=0", ":loop",
                "rmdir /s /q \"" + root + "\" 2>nul",
                "if not exist \"" + root + "\" goto done",
                "set /a n+=1", "if %n% GEQ 60 goto done", "ping 127.0.0.1 -n 3 >nul", "goto loop",
                ":done", "(goto) 2>nul & del \"%~f0\"", "" }), new UTF8Encoding(false));
            Process.Start(new ProcessStartInfo("cmd.exe", "/c \"\"" + cmd + "\"\"") { CreateNoWindow = true, UseShellExecute = false, WindowStyle = ProcessWindowStyle.Hidden, WorkingDirectory = Path.GetTempPath() });
        }
        catch (Exception ex) { Log.Write("Kendini silme başlatılamadı: " + ex.Message); }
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
    public static string Name = "";                     // kullanıcının verdiği ad (boşsa "kedin")
    public static string Coat = "mainecoon";            // cins: pet.json "coats" listesinden
    public static bool Kitten;                          // 1-2 aylık yavru hâli
    public static int Size = 158;                       // mantıksal px: 94 küçük, 125 orta, 158 büyük
    public static string Activity = "playful";          // calm, normal, playful
    public static bool Windows = true;                  // pencerelerin üstüne çıkma
    public static bool Interact = true;                 // ekranla oynama: çizik, pati izi
    public static bool Quiet = true;                    // yazarken çalışılan pencerenin önünden çekilme
    public static string Lang = "auto";
    public static string SeenVersion = "";              // yenilikleri gösterilmiş son sürüm (boşsa ilk kurulum)
    public static string LastGreet = "";                // son selamlama (yyyy-MM-dd:m veya :n)
    public static bool FirstRun;                        // ayar dosyası yoktu
    public static readonly Reminders Reminders = new Reminders(DateTime.Now);

    public static readonly int[] Sizes = { 94, 125, 158 };
    public static readonly string[] Activities = { "calm", "normal", "playful" };
    public const int NameMax = 24;

    public static double ActivityFactor { get { return Activity == "calm" ? 1.56 : Activity == "playful" ? 3.84 : 2.4; } }

    public static void Load()
    {
        try
        {
            if (!File.Exists(FilePath)) { FirstRun = true; return; }
            var root = Json.Parse(File.ReadAllText(FilePath, Encoding.UTF8)) as Dictionary<string, object>;
            if (root == null) return;
            object v;
            if (root.TryGetValue("name", out v) && v is string) Name = CleanName((string)v);
            if (root.TryGetValue("coat", out v) && v is string) Coat = (string)v;   // canlının listesinde yoksa ilk cins kullanılır
            if (root.TryGetValue("kitten", out v) && v is bool) Kitten = (bool)v;
            if (root.TryGetValue("size", out v) && v is int)
            {
                int n = (int)v, old = Math.Max(Array.IndexOf(new[] { 64, 80, 96 }, n), Array.IndexOf(new[] { 78, 104, 132 }, n));   // eski boylar
                if (Array.IndexOf(Sizes, n) >= 0) Size = n;
                else if (old >= 0) Size = Sizes[old];
            }
            if (root.TryGetValue("activity", out v) && Array.IndexOf(Activities, v as string) >= 0) Activity = (string)v;
            if (root.TryGetValue("windows", out v) && v is bool) Windows = (bool)v;
            if (root.TryGetValue("interact", out v) && v is bool) Interact = (bool)v;
            if (root.TryGetValue("quiet", out v) && v is bool) Quiet = (bool)v;
            if (root.TryGetValue("lang", out v) && v is string) Lang = (string)v;
            if (root.TryGetValue("seen", out v) && v is string) SeenVersion = (string)v;
            if (root.TryGetValue("lastGreet", out v) && v is string) LastGreet = (string)v;
            if (root.TryGetValue("reminders", out v)) Reminders.Apply(v, DateTime.Now);
            Log.Write("Ayarlar okundu: " + Coat + ", " + Size + ", " + Activity);
        }
        catch (Exception ex) { Log.Write("Ayarlar okunamadı (varsayılanlar kullanılacak): " + ex.Message); }
    }

    public static void Save()
    {
        try
        {
            Directory.CreateDirectory(Log.DataDir);
            string tmp = FilePath + ".tmp";               // önce geçici dosya: yarıda kesilen yazma ayarları bozmasın
            File.WriteAllText(tmp, Json.Stringify(Json.Obj("version", 3, "pet", Pet, "name", Name, "coat", Coat, "kitten", Kitten,
                "size", Size, "activity", Activity, "windows", Windows, "interact", Interact, "quiet", Quiet, "lang", Lang, "seen", SeenVersion,
                "lastGreet", LastGreet, "reminders", Reminders.Data(true))), new UTF8Encoding(false));
            if (File.Exists(FilePath)) File.Replace(tmp, FilePath, null); else File.Move(tmp, FilePath);
        }
        catch (Exception ex) { Log.Write("Ayarlar kaydedilemedi: " + ex.Message); }
    }

    // ad: denetim karakterleri atılır, kırpılır, en çok 24 karakter
    public static string CleanName(string s)
    {
        var b = new StringBuilder();
        foreach (char ch in s) if (!char.IsControl(ch)) b.Append(ch);
        string n = b.ToString().Trim();
        return n.Length > NameMax ? n.Substring(0, NameMax) : n;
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
    const string VersionApiUrl = "https://api.github.com/repos/mew1010/Alive/contents/tools/version.json";
    const string VersionUrl = "https://raw.githubusercontent.com/mew1010/Alive/main/tools/version.json";
    const string RepoUrl = "https://github.com/mew1010/Alive";

    readonly string root;
    readonly List<PetDef> pets = new List<PetDef>();
    PetDef def;
    readonly PetWindow petWin;
    readonly NotifyIcon tray;
    readonly ContextMenuStrip menu;
    readonly ToolStripMenuItem settingsItem, updateItem, callItem, sleepItem, hideItem, autoStartItem, exitItem;
    readonly Font boldFont;
    readonly Bitmap updateIcon;
    readonly Icon baseIcon;
    Icon breedIcon;
    SettingsWindow settingsWin;
    Dictionary<string, List<string>> whatsNew;          // güncellemeden sonra gösterilecek yenilikler, dile göre (yoksa null)
    readonly SessionWatch session = new SessionWatch();
    readonly System.Windows.Forms.Timer watch = new System.Windows.Forms.Timer(), updateTimer = new System.Windows.Forms.Timer();
    readonly EventWaitHandle exitEvent, settingsEvent;
    DateTime saveDue = DateTime.MaxValue;
    bool manualHide, exiting;
    readonly ResourceMonitor monitor = new ResourceMonitor();
    volatile string statsMessage;                       // arka planda ölçülen kaynak kullanımı, Watch() sayfaya gönderir
    volatile bool statsBusy;
    DateTime nextStats, nextRemLeft;
    string lastRemLeft = "";
    readonly DateTime startedAt = DateTime.Now;

    // güncelleme
    string notifiedVersion, updateVersion;
    bool updateBusy, updateAuto, updateQuiet;
    string updateStatus = "", updateError = "";   // ayar sayfasına: checking / available / installing / latest / error
    int updatePercent;                            // installing iken indirme yüzdesi (update.ps1'in git ilerleme dosyasından)
    volatile bool checkReady;
    string checkLatest, checkError;
    Process updateProc;

    public HostContext(string root, bool showSettings)
    {
        this.root = root;
        Log.Write("Başladı, klasör: " + root + ", sürüm " + CurrentVersion());
        Settings.Load();
        I18n.Load(root, Settings.Lang);
        string petsDir = Path.Combine(root, "pets");
        var petOrder = new List<string> { "cat", "dog" };
        if (Directory.Exists(petsDir))
            foreach (string d in Directory.GetDirectories(petsDir))
            {
                string id = Path.GetFileName(d);
                if (!petOrder.Contains(id) && File.Exists(Path.Combine(d, "pet.json"))) petOrder.Add(id);
            }
        foreach (string id in petOrder)
        {
            string d = Path.Combine(petsDir, id);
            if (File.Exists(Path.Combine(d, "pet.json"))) pets.Add(PetDef.Load(d));
        }
        foreach (PetDef p in pets) if (p.Id == Settings.Pet) def = p;
        if (def == null) def = pets[0];
        Settings.Pet = def.Id;
        if (!def.Coats.Contains(Settings.Coat)) Settings.Coat = def.Coats[0];
        exitEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.ExitEventName);
        settingsEvent = new EventWaitHandle(false, EventResetMode.AutoReset, Program.SettingsEventName);

        boldFont = new Font(SystemFonts.MenuFont, FontStyle.Bold);
        updateIcon = UpdateArrow();
        updateItem = new ToolStripMenuItem("", updateIcon, delegate { CheckForUpdates(false, false); }) { Font = boldFont };
        settingsItem = new ToolStripMenuItem("", null, delegate { OpenSettings(); }) { Font = boldFont };
        callItem = new ToolStripMenuItem("", null, delegate { CallPet(); });
        sleepItem = new ToolStripMenuItem("", null, delegate { petWin.Pet.SetSleep(!petWin.Pet.Sleeping); });
        hideItem = new ToolStripMenuItem("", null, delegate { manualHide = !manualHide; });
        autoStartItem = new ToolStripMenuItem("", null, delegate { SetAutoStart(!IsAutoStart()); });
        exitItem = new ToolStripMenuItem("", null, delegate { Exit(); });

        menu = new ContextMenuStrip();
        menu.Items.AddRange(new ToolStripItem[] {
            updateItem, new ToolStripSeparator(),
            settingsItem, callItem, sleepItem, hideItem, autoStartItem, new ToolStripSeparator(),
            exitItem,
        });
        menu.Opening += delegate { ApplyTexts(); };
        ApplyTexts();

        baseIcon = new Icon(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Alive.ico"));
        tray = new NotifyIcon { Icon = baseIcon, Text = "Alive", ContextMenuStrip = menu };
        tray.MouseUp += delegate(object s, MouseEventArgs e) { if (e.Button == MouseButtons.Left) OpenSettings(); };   // sol tık: ayarlar
        ApplyBreedIcon();
        tray.Visible = true;
        ApplyTexts();

        petWin = new PetWindow(def) { PopupMenu = menu };
        petWin.Pet.Activity = Settings.ActivityFactor;
        petWin.Hidden = delegate { return manualHide || session.Locked || session.DisplayOff || FullscreenFront(); };
        petWin.Pet.CanUseWindows = Settings.Windows;
        petWin.Pet.CanInteract = Settings.Interact;
        petWin.Pet.Polite = Settings.Quiet;
        petWin.Configure(Settings.Coat, Settings.Kitten, Settings.Size);
        petWin.Show();

        if (Settings.FirstRun) { SetAutoStart(true); Settings.SeenVersion = CurrentVersion(); SaveSoon(); }   // ilk kurulumda Windows ile başlar
        else PrepareWhatsNew();
        if (whatsNew != null) showSettings = true;      // güncellemeden sonra yenilikler ekranda (oturum açılışında da)
        watch.Interval = 500;
        watch.Tick += delegate { Watch(); };
        watch.Start();
        updateTimer.Interval = 30000;                    // açılıştan 30 sn sonra ilk denetim, sonra saatte bir
        updateTimer.Tick += delegate { updateTimer.Interval = 3600000; CheckForUpdates(true, true); };
        updateTimer.Start();
        if (showSettings) OpenSettings();             // elle açılınca ya da yenilik varsa; yoksa oturum açılışında pencere yok
    }

    string PetName { get { return Settings.Name != "" ? Settings.Name : I18n.T("petFallback"); } }

    Icon LoadBreedIcon(string coat)
    {
        string path = Path.Combine(def.Dir, "icons.png");
        if (!File.Exists(path)) return null;
        IntPtr h = IntPtr.Zero;
        try
        {
            using (var file = new Bitmap(path))
            using (var strip = new Bitmap(file))
            {
                int s = strip.Height;
                int idx = Math.Max(0, def.Coats.IndexOf(coat));
                if ((idx + 1) * s > strip.Width) idx = 0;
                using (Bitmap tile = strip.Clone(new Rectangle(idx * s, 0, s, s), System.Drawing.Imaging.PixelFormat.Format32bppArgb))
                {
                    h = tile.GetHicon();
                    using (Icon tmp = Icon.FromHandle(h)) return (Icon)tmp.Clone();
                }
            }
        }
        catch (Exception ex) { Log.Write("Cins simgesi yüklenemedi (" + coat + "): " + ex.Message); return null; }
        finally { if (h != IntPtr.Zero) Native.DestroyIcon(h); }
    }

    void ApplyBreedIcon()
    {
        Icon next = LoadBreedIcon(Settings.Coat), old = breedIcon;
        breedIcon = next;
        Icon active = breedIcon ?? baseIcon;
        if (tray != null) tray.Icon = active;
        if (settingsWin != null && !settingsWin.IsDisposed) settingsWin.Icon = active;
        if (old != null) old.Dispose();
    }

    void ApplyTexts()
    {
        updateItem.Text = I18n.T("trayUpdate") + "  ·  " + I18n.T("trayVersion", "version", CurrentVersion());
        callItem.Text = I18n.T("trayCall");
        sleepItem.Text = I18n.T(petWin != null && petWin.Pet.Sleeping ? "trayWake" : "traySleep");
        hideItem.Text = I18n.T("trayHide");
        hideItem.Checked = manualHide;
        settingsItem.Text = I18n.T("traySettings");
        autoStartItem.Text = I18n.T("trayAutostart");
        autoStartItem.Checked = IsAutoStart();
        exitItem.Text = I18n.T("trayExit");
        if (tray != null) tray.Text = "Alive · " + PetName;   // simgenin ipucunda kedinin adı
    }

    // ---- Ayar penceresi ----
    void OpenSettings()
    {
        if (exiting) return;
        if (settingsWin == null || settingsWin.IsDisposed)
        {
            settingsWin = new SettingsWindow(root, breedIcon ?? baseIcon, OnSettingsMessage);
            settingsWin.FormClosed += delegate { settingsWin = null; };
        }
        if (settingsWin.WindowState == FormWindowState.Minimized) settingsWin.WindowState = FormWindowState.Normal;
        settingsWin.Show();
        settingsWin.Activate();
    }

    void Post(params object[] kv) { if (settingsWin != null) settingsWin.Post(Json.Stringify(Json.Obj(kv))); }
    void PostUpdateState() { Post("t", "updateState", "version", updateVersion, "status", updateStatus, "error", updateError, "percent", updatePercent); }

    // Ayar sayfasından gelen iletiler; değerler yalnız tanınan listelerden kabul edilir
    void OnSettingsMessage(string msg)
    {
        var m = Json.Parse(msg) as Dictionary<string, object>;
        if (m == null) return;
        object t, v;
        m.TryGetValue("t", out t);
        m.TryGetValue("v", out v);
        switch (t as string)
        {
            case "hello":
                lastRemLeft = "";
                var petList = new List<object>();
                foreach (PetDef p in pets) petList.Add(Json.Obj("id", p.Id, "name", p.Name));
                Post("t", "init", "pet", def.Id, "pets", petList, "name", Settings.Name,
                    "coat", def.Coats.Contains(Settings.Coat) ? Settings.Coat : def.Coats[0], "coats", def.Coats, "kitten", Settings.Kitten,
                    "size", Settings.Size, "activity", Settings.Activity, "windows", Settings.Windows, "interact", Settings.Interact, "quiet", Settings.Quiet,
                    "lang", Settings.Lang, "langEff", I18n.Code, "autostart", IsAutoStart(), "isolated", InstallProfile.Isolated,
                    "version", CurrentVersion(), "whatsNew", whatsNew, "welcome", Settings.FirstRun,
                    "reminders", Settings.Reminders.Data(false, DateTime.Now), "intervals", Reminders.Intervals);
                if (updateStatus != "") PostUpdateState();
                break;
            case "pref":
                object key;
                if (m.TryGetValue("key", out key)) SetPref(key as string, v);
                break;
            case "whatsNewSeen":                        // yenilikler ya da hoş geldin penceresi kapandı
                whatsNew = null;
                Settings.FirstRun = false;
                Settings.SeenVersion = CurrentVersion();
                SaveSoon();
                break;
            case "reminders":                           // hatırlatma listesi (eklendi, silindi, açıldı / kapandı, aralığı değişti)
                object list;
                if (m.TryGetValue("list", out list)) { Settings.Reminders.Apply(list, DateTime.Now); lastRemLeft = ""; Log.Write("Hatırlatmalar: " + Settings.Reminders.List.Count); SaveSoon(); }
                break;
            case "updateCheck": CheckForUpdates(false, true); break;
            case "updateProgram": StartUpdate(true); break;
        }
    }

    void SetPref(string key, object v)
    {
        if (key == "autostart") { SetAutoStart(Equals(v, 1)); return; }   // Windows kaydıdır, settings.json'a yazılmaz
        if (key == "pet" && v is string)
        {
            PetDef next = null;
            foreach (PetDef p in pets) if (p.Id == (string)v) { next = p; break; }
            if (next == null) return;
            def = next;
            Settings.Pet = def.Id;
            if (!def.Coats.Contains(Settings.Coat)) Settings.Coat = def.Coats[0];
            petWin.SetPet(def, Settings.Coat, Settings.Kitten, Settings.Size);
            ApplyBreedIcon();
            Log.Write("Tercih: pet = " + def.Id);
            SaveSoon();
            return;
        }
        if (key == "coat" && def.Coats.Contains(v as string)) Settings.Coat = (string)v;
        else if (key == "name" && v is string) { Settings.Name = Settings.CleanName((string)v); ApplyTexts(); }
        else if (key == "kitten" && v is int) Settings.Kitten = (int)v == 1;
        else if (key == "interact" && v is int) petWin.Pet.CanInteract = Settings.Interact = (int)v == 1;
        else if (key == "quiet" && v is int) petWin.Pet.Polite = Settings.Quiet = (int)v == 1;
        else if (key == "size" && v is int && Array.IndexOf(Settings.Sizes, (int)v) >= 0) Settings.Size = (int)v;
        else if (key == "activity" && Array.IndexOf(Settings.Activities, v as string) >= 0) { Settings.Activity = (string)v; petWin.Pet.Activity = Settings.ActivityFactor; }
        else if (key == "windows" && v is int) petWin.Pet.CanUseWindows = Settings.Windows = (int)v == 1;
        else if (key == "lang" && v is string)
        {
            Settings.Lang = (string)v;
            I18n.Load(root, Settings.Lang);
            ApplyTexts();
            Post("t", "lang", "eff", I18n.Code);
        }
        else return;
        if (key == "coat" || key == "kitten" || key == "size") petWin.Configure(Settings.Coat, Settings.Kitten, Settings.Size);
        if (key == "coat") ApplyBreedIcon();
        Log.Write("Tercih: " + key + " = " + v);
        SaveSoon();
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

    // Güncellemeden sonraki ilk açılış: whatsnew.json'da görülen sürümden yeni maddeler, her dil için (en çok 6, yeni sürüm önce).
    // Ayar penceresi açılınca ekranda gösterilir; kapatılınca (whatsNewSeen) görüldü sayılır
    void PrepareWhatsNew()
    {
        string cur = CurrentVersion(), seen = Settings.SeenVersion;
        if (seen == cur) return;
        try
        {
            var news = Json.Parse(File.ReadAllText(Path.Combine(root, "whatsnew.json"), Encoding.UTF8)) as Dictionary<string, object>;
            var versions = new List<string>();
            if (news != null) foreach (string k in news.Keys) if (IsNewer(k, seen) && !IsNewer(k, cur)) versions.Add(k);
            versions.Sort(delegate(string a, string b) { return IsNewer(a, b) ? -1 : IsNewer(b, a) ? 1 : 0; });
            var all = new Dictionary<string, List<string>>();
            foreach (string code in I18n.Supported)
            {
                var items = new List<string>();
                foreach (string ver in versions)
                {
                    var entry = news[ver] as Dictionary<string, object>;
                    object list;
                    if (entry == null || (!entry.TryGetValue(code, out list) && !entry.TryGetValue("en", out list))) continue;
                    var arr = list as object[];
                    if (arr != null) foreach (object o in arr) if (o is string && items.Count < 6) items.Add((string)o);
                }
                if (items.Count > 0) all[code] = items;
            }
            if (all.Count > 0) whatsNew = all;
        }
        catch (Exception ex) { Log.Write("Yenilikler okunamadı: " + ex.Message); }
        if (whatsNew == null) { Settings.SeenVersion = cur; SaveSoon(); }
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

    // auto: saatlik denetim; yalnız yeni sürümü bildirir, kurmaz. quiet: ayar penceresinden; sonucu sayfa söyler, kurulum düğmeyle.
    // Tepsi menüsünden: yeni sürüm varsa hemen kurar
    void CheckForUpdates(bool auto, bool quiet)
    {
        if (updateBusy || exiting || updateProc != null) return;
        updateBusy = true;
        updateAuto = auto;
        updateQuiet = quiet;
        if (!auto) { updateItem.Enabled = false; updateStatus = "checking"; updateError = ""; PostUpdateState(); }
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
                    string raw;
                    try
                    {
                        wc.Headers[System.Net.HttpRequestHeader.Accept] = "application/vnd.github.raw";
                        raw = wc.DownloadString(VersionApiUrl);
                    }
                    catch
                    {
                        wc.Headers.Remove(System.Net.HttpRequestHeader.Accept);
                        raw = wc.DownloadString(VersionUrl + "?t=" + DateTime.UtcNow.Ticks);
                    }
                    var o = Json.Parse(raw) as Dictionary<string, object>;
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
            if (updateAuto) return;
            updateStatus = "error"; updateError = "check"; PostUpdateState();
            if (!updateQuiet) Balloon(title, I18n.T("updateCheckFail", "msg", checkError ?? ""));
            return;
        }
        if (!IsNewer(latest, current))
        {
            Log.Write("Sürüm güncel: " + current + " (sunucudaki: " + latest + ")");
            if (updateAuto) return;
            updateStatus = "latest"; updateVersion = current; updateError = ""; PostUpdateState();
            if (!updateQuiet) Balloon(title, I18n.T("updateNone", "version", current));
            return;
        }
        Log.Write("Yeni sürüm: " + latest + " (şu anki " + current + ")");
        updateVersion = latest; updateStatus = "available"; updateError = "";
        PostUpdateState();
        if (!updateAuto && !updateQuiet) { StartUpdate(false); return; }
        if (updateAuto && notifiedVersion != latest) { notifiedVersion = latest; Balloon(title, I18n.T("updateReady", "version", latest)); }
    }

    // git kopyasında güncelleme betiği (programı kapatır, derler, yeniden açar); değilse GitHub sayfası
    void StartUpdate(bool quiet)
    {
        if (updateBusy || exiting || updateProc != null || updateVersion == null || (updateStatus != "available" && updateStatus != "error")) return;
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
            try { File.Delete(ProgressFile); } catch { }   // önceki güncellemenin %100'ü görünmesin
            updateStatus = "installing"; updateError = ""; updatePercent = 0; PostUpdateState();
            if (!quiet) Balloon(title, I18n.T("updateFound", "version", updateVersion));
            var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File \"" + script + "\" -Silent");
            psi.WorkingDirectory = root;
            psi.UseShellExecute = false;
            psi.CreateNoWindow = true;
            updateProc = Process.Start(psi);
        }
        catch (Exception ex)
        {
            Log.Write("Güncelleme betiği başlatılamadı: " + ex.Message);
            updateStatus = "error"; updateError = "start"; PostUpdateState();
            Balloon(title, I18n.T("updateStartFail", "msg", ex.Message));
        }
    }

    // update.ps1'in yazdığı git stderr'i; git ilerlemeyi \r ile aynı satıra yazar
    static readonly string ProgressFile = Path.Combine(Log.DataDir, "update-progress.txt");
    static readonly Regex ProgressLine = new Regex(@"^(Receiving objects|Unpacking objects|Resolving deltas|Updating files):\s+(\d+)%");

    // İndirme %0-90, delta çözme %90-98, dosyaların yazılması %98-100; bulunamazsa -1
    static int ReadProgress()
    {
        try
        {
            using (var f = new FileStream(ProgressFile, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
            {
                var buf = new byte[Math.Min(f.Length, 1024)];
                f.Seek(-buf.Length, SeekOrigin.End);
                int n = f.Read(buf, 0, buf.Length);
                string[] lines = Encoding.ASCII.GetString(buf, 0, n).Split('\r', '\n');
                for (int i = lines.Length - 1; i >= 0; i--)
                {
                    Match m = ProgressLine.Match(lines[i]);
                    if (!m.Success) continue;
                    int p = Math.Min(int.Parse(m.Groups[2].Value), 100);
                    string phase = m.Groups[1].Value;
                    return phase == "Resolving deltas" ? 90 + p * 8 / 100 : phase == "Updating files" ? 98 + p * 2 / 100 : p * 90 / 100;
                }
            }
        }
        catch { }
        return -1;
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
        if (InstallProfile.Isolated) { Post("t", "autostart", "v", IsAutoStart()); return; }   // deneme profili kayda dokunmaz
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
        Post("t", "autostart", "v", IsAutoStart());
    }

    void SaveSoon() { saveDue = DateTime.Now.AddMilliseconds(600); }

    void Watch()
    {
        if (exitEvent.WaitOne(0)) { Exit(); return; }
        if (settingsEvent.WaitOne(0)) OpenSettings();
        if (checkReady) { checkReady = false; FinishUpdateCheck(); }
        if (updateProc != null && !updateProc.HasExited)
        {
            int p = ReadProgress();
            if (p > updatePercent) { updatePercent = p; PostUpdateState(); }
        }
        if (updateProc != null && updateProc.HasExited)  // başarılı betik bu programı kapatır; açıkken bittiyse güncelleme alınamadı
        {
            int code = updateProc.ExitCode;
            Log.Write("Güncelleme tamamlanamadı (ayrıntı update.log içinde), çıkış kodu " + code);
            updateProc.Dispose(); updateProc = null;
            updateStatus = "error"; updateError = code == 2 ? "local" : code == 3 ? "net" : "start"; PostUpdateState();
            Balloon(I18n.T("updateTitle"), I18n.T(code == 2 ? "updateLocal" : code == 3 ? "updateNet" : "updateFail"));
        }
        if (DateTime.Now >= saveDue) { saveDue = DateTime.MaxValue; Settings.Save(); }
        PumpStats();
        Remind();
        Greet();
        if (settingsWin != null && DateTime.Now >= nextRemLeft)
        {
            nextRemLeft = DateTime.Now.AddSeconds(2);
            var leftMap = Settings.Reminders.LeftMap(DateTime.Now);
            string curLeft = Json.Stringify(leftMap);
            if (curLeft != lastRemLeft) { lastRemLeft = curLeft; Post("t", "remLeft", "map", leftMap); }
        }
    }

    // Vakti gelen hatırlatma, kedi görünürken ve başka balon yokken söylenir
    DateTime lastRemind = DateTime.Now;
    void Remind()
    {
        DateTime now = DateTime.Now;
        double dt = (now - lastRemind).TotalSeconds;
        lastRemind = now;
        if (dt < 0 || dt > 60) dt = 0;                  // uyku ya da saat değişikliği sayılmaz
        Reminder r = Settings.Reminders.Tick(now, dt, Native.IdleMs() / 1000.0);
        if (r == null || petWin.Asking || petWin.Hidden()) return;
        string text = r.Kind == "water" ? I18n.T("remindWater") : r.Kind == "stand" ? I18n.T("remindStand") : r.Text;
        Log.Write("Hatırlatma: " + r.Kind);
        petWin.Ask(text, I18n.T("remindOk"), I18n.T("remindLater"), delegate(bool ok)
        {
            DateTime doneAt = DateTime.Now;
            if (ok) Settings.Reminders.Done(r, doneAt); else Settings.Reminders.Later(r, doneAt);
            lastRemLeft = "";
            SaveSoon();
            Post("t", "reminders", "list", Settings.Reminders.Data(false, doneAt));   // bir kezlik olan kapanmış olabilir
        }, r.Kind == "water");   // su hatırlatmasında kabın başında su içer
    }

    // Sabah günaydın / yıl dönümü, gece geç saatte dinlenme önerisi (tıklamadan kendiliğinden kapanır)
    void Greet()
    {
        DateTime now = DateTime.Now;
        if ((now - startedAt).TotalSeconds < 6 || petWin.Asking || petWin.Hidden() || whatsNew != null || Settings.FirstRun) return;
        string today = now.ToString("yyyy-MM-dd");
        int hour = now.Hour;
        if (hour >= 6 && hour < 12 && Settings.LastGreet != today + ":m")
        {
            Settings.LastGreet = today + ":m"; SaveSoon();
            petWin.Say(I18n.T("greetMorning"), 5.0);
        }
        else if ((hour >= 23 || hour < 4) && Native.IdleMs() < 60000)
        {
            string nightKey = (hour < 4 ? now.AddDays(-1) : now).ToString("yyyy-MM-dd") + ":n";
            if (Settings.LastGreet != nightKey)
            {
                Settings.LastGreet = nightKey; SaveSoon();
                petWin.Say(I18n.T("greetNight"), 5.5);
            }
        }
    }

    // Ayar penceresi açıkken kaynak kullanımı 2 saniyede bir arka planda ölçülür (GPU sayaçlarını okumak yavaş olabilir)
    void PumpStats()
    {
        string msg = statsMessage;
        if (msg != null) { statsMessage = null; if (settingsWin != null) settingsWin.Post(msg); }
        if (settingsWin == null || statsBusy || DateTime.Now < nextStats) return;
        nextStats = DateTime.Now.AddSeconds(2);
        statsBusy = true;
        ThreadPool.QueueUserWorkItem(delegate
        {
            try
            {
                monitor.Sample();
                statsMessage = Json.Stringify(Json.Obj("t", "stats", "cpu", monitor.Cpu, "ram", monitor.Ram, "gpu", monitor.Gpu));
            }
            catch (Exception ex) { Log.Write("Kaynak kullanımı okunamadı: " + ex.Message); }
            finally { statsBusy = false; }
        });
    }

    void Exit()
    {
        if (exiting) return;
        exiting = true;
        watch.Stop(); watch.Dispose();
        updateTimer.Stop(); updateTimer.Dispose();
        if (saveDue != DateTime.MaxValue) Settings.Save();
        tray.Visible = false; tray.Dispose();
        menu.Dispose(); updateIcon.Dispose(); boldFont.Dispose();
        if (settingsWin != null) { try { settingsWin.Close(); } catch { } }
        if (breedIcon != null) breedIcon.Dispose();
        baseIcon.Dispose();
        exitEvent.Close(); settingsEvent.Close();
        monitor.Dispose();
        if (updateProc != null) { updateProc.Dispose(); updateProc = null; }
        session.Dispose();
        petWin.Close();
        Log.Write("Çıkış");
        ExitThread();
    }
}

// Canlının (Alive.exe) kaynak kullanımı; ayar penceresinin WebView2 süreçleri sayılmaz, pencere kapanınca onlar da kapanır.
// CPU = işlemci süresi artışı / (aralık × mantıksal işlemci); RAM = çalışma kümesi (MB); GPU = "GPU Engine" sayaçlarında
// motor türlerinin en yükseği (çizimi Windows'un masaüstü birleştiricisi yaptığı için çoğunlukla sıfıra yakın). Alınamayan -1.
class ResourceMonitor : IDisposable
{
    public double Cpu = -1, Ram = -1, Gpu = -1;
    readonly Dictionary<string, PerformanceCounter> gpuCounters = new Dictionary<string, PerformanceCounter>();
    TimeSpan lastCpu;
    DateTime lastTime = DateTime.MinValue;
    int gpuFails;
    bool gpuOff;

    public void Sample()
    {
        DateTime now = DateTime.UtcNow;
        using (Process p = Process.GetCurrentProcess())
        {
            TimeSpan t = p.TotalProcessorTime;
            if (lastTime != DateTime.MinValue)
            {
                double wall = (now - lastTime).TotalMilliseconds * Environment.ProcessorCount;
                Cpu = wall > 0 ? Math.Min(100, (t - lastCpu).TotalMilliseconds / wall * 100) : 0;
            }
            lastCpu = t; lastTime = now;
            Ram = p.WorkingSet64 / 1048576.0;
            Gpu = SampleGpu("pid_" + p.Id + "_");
        }
    }

    double SampleGpu(string prefix)
    {
        if (gpuOff) return -1;
        try
        {
            var live = new Dictionary<string, bool>();
            var byType = new Dictionary<string, double>();
            foreach (string n in new PerformanceCounterCategory("GPU Engine").GetInstanceNames())
            {
                if (!n.StartsWith(prefix)) continue;           // pid_1234_luid_0x..._phys_0_eng_0_engtype_3D
                live[n] = true;
                PerformanceCounter c;
                if (!gpuCounters.TryGetValue(n, out c))
                {
                    gpuCounters[n] = c = new PerformanceCounter("GPU Engine", "Utilization Percentage", n, true);
                    c.NextValue();                              // ilk okuma anlamsızdır
                    continue;
                }
                int et = n.LastIndexOf("engtype_");
                string type = et >= 0 ? n.Substring(et) : "";
                double sum;
                byType.TryGetValue(type, out sum);
                byType[type] = sum + c.NextValue();
            }
            var stale = new List<string>();
            foreach (string k in gpuCounters.Keys) if (!live.ContainsKey(k)) stale.Add(k);
            foreach (string k in stale) { try { gpuCounters[k].Dispose(); } catch { } gpuCounters.Remove(k); }
            double max = 0;
            foreach (double v in byType.Values) if (v > max) max = v;
            gpuFails = 0;
            return Math.Min(100, max);
        }
        catch (Exception ex)
        {
            if (++gpuFails >= 3) { gpuOff = true; Log.Write("GPU kullanımı alınamıyor: " + ex.Message); }
            return -1;
        }
    }

    public void Dispose()
    {
        foreach (PerformanceCounter c in gpuCounters.Values) { try { c.Dispose(); } catch { } }
        gpuCounters.Clear();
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
