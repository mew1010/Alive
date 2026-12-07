// Ekrandaki geçici izler (cama çizik, pati izi) ve kedi sesleri.

using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Media;
using System.Windows.Forms;

// Tıklamayı geçiren, her zaman üstte, saydam küçük pencere: iz bir kez çizilir, sonra bütün pencere solar
class MarkWindow : Form
{
    const double Hold = 2.6, Life = 4.2;                // tam görünür süre, toplam süre (sn)
    readonly DateTime born = DateTime.Now;
    readonly Bitmap image;
    readonly Point at;
    byte shown = 255;

    public MarkWindow(string kind, double x, double y, double scale, int dir)
    {
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        int size = (int)Math.Ceiling(56 * scale);
        image = new Bitmap(size, size, PixelFormat.Format32bppArgb);
        using (Graphics g = Graphics.FromImage(image))
        {
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TranslateTransform(size / 2f, size / 2f);
            g.ScaleTransform((float)scale * dir, (float)scale);   // mantıksal px, kedinin baktığı yöne
            if (kind == "paw") Paw(g); else Scratch(g);
        }
        at = new Point((int)Math.Round(x) - size / 2, (int)Math.Round(y) - size / 2);
        Show();
        Draw(255);
    }

    protected override CreateParams CreateParams
    {
        get
        {
            CreateParams cp = base.CreateParams;
            cp.ExStyle |= Native.WS_EX_LAYERED | Native.WS_EX_TRANSPARENT | Native.WS_EX_TOOLWINDOW | Native.WS_EX_NOACTIVATE | Native.WS_EX_TOPMOST;
            return cp;
        }
    }
    protected override bool ShowWithoutActivation { get { return true; } }

    // Üç pençe izi: yukarıdan aşağı, hafif eğik ve kavisli; açık renkli çizik, altında ince koyu gölge. Uçlarda incelir
    static void Scratch(Graphics g)
    {
        for (int i = 0; i < 3; i++)
        {
            float ox = -6 + i * 6, len = i == 1 ? 34 : 29, top = -17 + (i == 1 ? -2 : 0);
            var pts = new List<PointF>();
            var back = new List<PointF>();
            const int n = 12;
            for (int k = 0; k <= n; k++)
            {
                float u = (float)k / n, w = (float)(Math.Sin(Math.PI * Math.Pow(u, 0.8)) * 1.5 + 0.15);
                float cx = ox + 5 * u - 3 * u * u, cy = top + len * u;
                pts.Add(new PointF(cx - w, cy)); back.Add(new PointF(cx + w, cy));
            }
            back.Reverse(); pts.AddRange(back);
            var poly = pts.ToArray();
            using (var shadow = new SolidBrush(Color.FromArgb(150, 25, 22, 28)))
            {
                g.TranslateTransform(.9f, .9f); g.FillPolygon(shadow, poly); g.TranslateTransform(-.9f, -.9f);
            }
            using (var light = new SolidBrush(Color.FromArgb(225, 246, 244, 238))) g.FillPolygon(light, poly);
        }
    }

    // Camda pati izi: buğulu, yarı saydam taban yastığı ve dört parmak
    static void Paw(Graphics g)
    {
        using (var b = new SolidBrush(Color.FromArgb(120, 232, 236, 244)))
        using (var edge = new Pen(Color.FromArgb(90, 90, 96, 110), .8f))
        {
            Action<float, float, float, float> blob = delegate(float x, float y, float w, float h)
            { g.FillEllipse(b, x - w / 2, y - h / 2, w, h); g.DrawEllipse(edge, x - w / 2, y - h / 2, w, h); };
            using (var pad = new GraphicsPath())
            {
                pad.AddBezier(-8, 7, -9, -1, -3, -1, 0, -1);
                pad.AddBezier(0, -1, 3, -1, 9, -1, 8, 7);
                pad.AddBezier(8, 7, 7, 11, -7, 11, -8, 7);
                g.FillPath(b, pad); g.DrawPath(edge, pad);
            }
            blob(-10, -6, 5.5f, 7); blob(-4, -11, 5.5f, 7.5f); blob(3, -11, 5.5f, 7.5f); blob(9.5f, -6, 5.5f, 7);
        }
    }

    // Soldurur; bitince false
    public bool Fade()
    {
        double t = (DateTime.Now - born).TotalSeconds;
        if (t >= Life) return false;
        byte a = (byte)(t <= Hold ? 255 : 255 * (1 - (t - Hold) / (Life - Hold)));
        if (a != shown) Draw(a);
        return true;
    }

    void Draw(byte alpha)
    {
        shown = alpha;
        IntPtr bmp = image.GetHbitmap(Color.FromArgb(0));
        var dst = new Native.POINT(at.X, at.Y);
        var size = new Native.SIZE(image.Width, image.Height);
        var src = new Native.POINT(0, 0);
        var blend = new Native.BLENDFUNCTION { Op = 0, Flags = 0, Alpha = alpha, Format = 1 /* AC_SRC_ALPHA */ };
        IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen);
        IntPtr old = Native.SelectObject(mem, bmp);
        Native.UpdateLayeredWindow(Handle, screen, ref dst, ref size, mem, ref src, 0, ref blend, 2 /* ULW_ALPHA */);
        Native.SelectObject(mem, old);
        Native.DeleteDC(mem);
        Native.ReleaseDC(IntPtr.Zero, screen);
        Native.DeleteObject(bmp);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) image.Dispose();
        base.Dispose(disposing);
    }
}

// sounds/*.wav (16 bit PCM). Ses düzeyi örneklere uygulanır; yavruda "-kitten" sürümü, birden çok sürüm varsa (meow2) rastgele
class CatSounds
{
    readonly string dir;
    readonly Dictionary<string, byte[]> raw = new Dictionary<string, byte[]>(), scaled = new Dictionary<string, byte[]>();
    readonly Random rnd = new Random();
    SoundPlayer player;                                 // çalan ses (çöp toplayıcı erken silmesin)
    int volume;

    public CatSounds(string root, int volume)
    {
        dir = Path.Combine(root, "sounds");
        try { foreach (string f in Directory.GetFiles(dir, "*.wav")) raw[Path.GetFileNameWithoutExtension(f)] = File.ReadAllBytes(f); }
        catch (Exception ex) { Log.Write("Sesler okunamadı: " + ex.Message); }
        Volume = volume;
    }

    public int Volume
    {
        get { return volume; }
        set { volume = Math.Max(0, Math.Min(100, value)); scaled.Clear(); }
    }

    public void Play(string name, bool kitten)
    {
        if (volume == 0) return;
        if (kitten && raw.ContainsKey("kitten-" + name)) name = "kitten-" + name;
        var pick = new List<string>();
        foreach (string k in raw.Keys) if (k == name || (k.StartsWith(name) && char.IsDigit(k[k.Length - 1]) && k.Length == name.Length + 1)) pick.Add(k);
        if (pick.Count == 0) return;
        string key = pick[rnd.Next(pick.Count)];
        byte[] data;
        if (!scaled.TryGetValue(key, out data)) scaled[key] = data = Scale(raw[key], volume / 100.0);
        try
        {
            player = new SoundPlayer(new MemoryStream(data));
            player.Play();
        }
        catch (Exception ex) { Log.Write("Ses çalınamadı (" + key + "): " + ex.Message); }
    }

    // "data" bölümündeki 16 bitlik örnekler ölçeklenir (kulak logaritmik duyar: düzey kareyle)
    static byte[] Scale(byte[] wav, double v)
    {
        var o = (byte[])wav.Clone();
        double k = v * v;
        int i = 12;
        while (i + 8 <= o.Length)
        {
            int len = BitConverter.ToInt32(o, i + 4);
            if (o[i] == 'd' && o[i + 1] == 'a' && o[i + 2] == 't' && o[i + 3] == 'a')
            {
                for (int p = i + 8; p + 1 < Math.Min(o.Length, i + 8 + len); p += 2)
                {
                    int s = (short)(o[p] | (o[p + 1] << 8));
                    s = (int)(s * k);
                    o[p] = (byte)(s & 0xff); o[p + 1] = (byte)((s >> 8) & 0xff);
                }
                break;
            }
            i += 8 + len + (len & 1);
        }
        return o;
    }
}
