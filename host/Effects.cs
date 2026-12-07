// Ekrandaki geçici izler (cama çizik, pati izi, buğu).

using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Windows.Forms;

// Tıklamayı geçiren, her zaman üstte, saydam küçük pencere: iz bir kez çizilir, sonra bütün pencere solar
class MarkWindow : Form
{
    const double Hold = 2.6, Life = 4.2;                // tam görünür süre, toplam süre (sn)
    readonly DateTime born = DateTime.Now;
    readonly double rise;                               // belirme süresi: buğu soluk verdikçe yavaşça oluşur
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
            if (kind == "paw") Paw(g); else if (kind == "fog") Fog(g); else Scratch(g);
        }
        at = new Point((int)Math.Round(x) - size / 2, (int)Math.Round(y) - size / 2);
        rise = kind == "fog" ? 0.6 : 0;
        Show();
        Draw(rise > 0 ? (byte)0 : (byte)255);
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

    // Camda buğu: soluğun yoğunlaştığı yumuşak kenarlı beyazımsı leke, ortasında hafif burun izi
    static void Fog(Graphics g)
    {
        using (var path = new GraphicsPath())
        {
            path.AddEllipse(-20, -14, 40, 28);
            using (var b = new PathGradientBrush(path))
            {
                b.CenterColor = Color.FromArgb(170, 232, 238, 245);
                b.SurroundColors = new[] { Color.FromArgb(0, 232, 238, 245) };
                b.FocusScales = new PointF(.45f, .4f);
                g.FillPath(b, path);
            }
        }
        using (var nose = new SolidBrush(Color.FromArgb(70, 120, 128, 140)))
        {
            g.FillEllipse(nose, -6.5f, -2.5f, 5.5f, 4f);
            g.FillEllipse(nose, 1f, -2.5f, 5.5f, 4f);
        }
    }

    // Belirir, bekler, soldurur; bitince false
    public bool Fade()
    {
        double t = (DateTime.Now - born).TotalSeconds;
        if (t >= Life) return false;
        byte a = (byte)(t < rise ? 255 * t / rise : t <= Hold ? 255 : 255 * (1 - (t - Hold) / (Life - Hold)));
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
