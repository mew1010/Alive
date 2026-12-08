// Ayar penceresi: içinde WebView2 ile ui/settings.html. Depo kökü https://app.local olarak bağlanır (sayfa sprite ve dil dosyalarını okur)
using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class SettingsWindow : Form
{
    readonly WebView2 web;
    readonly string root;
    readonly Action<string> onMessage;

    public SettingsWindow(string root, Icon icon, Action<string> onMessage)
    {
        this.root = root;
        this.onMessage = onMessage;
        Text = "Alive";
        Icon = icon;
        StartPosition = FormStartPosition.CenterScreen;
        float s = Native.GetDpiForSystem() / 96f;       // süreç fiziksel pikselle çalışır
        Rectangle wa = Screen.PrimaryScreen.WorkingArea;
        int w = Math.Min(wa.Width - 24, (int)(1020 * s));
        int h = Math.Min(wa.Height - 40, (int)(700 * s));
        ClientSize = new Size(w, h);
        MinimumSize = new Size((int)(820 * s), Math.Min(wa.Height - 40, (int)(620 * s)));
        BackColor = Color.FromArgb(14, 26, 43);         // settings.html --bg
        web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
        web.CreationProperties = new CoreWebView2CreationProperties { UserDataFolder = Path.Combine(Log.DataDir, "WebView2") };
        Controls.Add(web);
    }

    // Başlık çubuğu sayfanın zeminine boyanır (Windows 11; eski sistemde değişmez)
    protected override void OnHandleCreated(EventArgs e)
    {
        base.OnHandleCreated(e);
        int dark = 1, color = 0x002B1A0E;              // COLORREF 0x00BBGGRR
        Native.DwmSetWindowAttribute(Handle, 20 /* DWMWA_USE_IMMERSIVE_DARK_MODE */, ref dark, 4);
        Native.DwmSetWindowAttribute(Handle, 35 /* DWMWA_CAPTION_COLOR */, ref color, 4);
    }

    protected override async void OnShown(EventArgs e)
    {
        base.OnShown(e);
        try
        {
            await web.EnsureCoreWebView2Async(null);
            if (IsDisposed) return;
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("app.local", root, CoreWebView2HostResourceAccessKind.Allow);
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.WebMessageReceived += delegate(object o, CoreWebView2WebMessageReceivedEventArgs a)
            {
                try { onMessage(a.TryGetWebMessageAsString()); }
                catch (Exception ex) { Log.Write("Ayar iletisi işlenemedi: " + ex.Message); }
            };
            core.Navigate("https://app.local/ui/settings.html?v=" + Uri.EscapeDataString(Application.ProductVersion));
        }
        catch (Exception ex)
        {
            Log.Write("Ayar penceresi açılamadı: " + ex);
            MessageBox.Show(I18n.T("errSettings", "msg", ex.Message), "Alive");
            Close();
        }
    }

    public void Post(string json)
    {
        try { if (!IsDisposed && web.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsString(json); }
        catch { }
    }
}
