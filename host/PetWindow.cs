// Canlının penceresi: kendi boyunda, piksel düzeyinde saydam (UpdateLayeredWindow) ve her zaman üstte.
// Saydam pikseller tıklamayı alttaki pencereye geçirir; gövdeye tıklamak sever, basılı sürüklemek ensesinden tutar.

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.IO;
using System.Text;
using System.Windows.Forms;

// pets/<id>/pet.json: animasyonlar, ayak noktası, piksel hücre boyu ve cinsler
// (sprite sayfası: <cins>[-kitten].png)
class PetDef
{
    public string Id, Dir;
    public Dictionary<string, string> Name = new Dictionary<string, string>();
    public Dictionary<string, AnimInfo> Anims = new Dictionary<string, AnimInfo>();
    public int Cell;                                    // sayfadaki kare (piksel)
    public List<string> Coats = new List<string>();
    public double Logical = 96, FeetX = 48, FeetY = 88;
    public double Kitten;                               // yavru sayfalarının (<cins>-kitten.png) gösterim ölçeği; 0: yavru yok

    public static PetDef Load(string dir)
    {
        var root = (Dictionary<string, object>)Json.Parse(File.ReadAllText(Path.Combine(dir, "pet.json"), Encoding.UTF8));
        var d = new PetDef { Id = (string)root["id"], Dir = dir, Logical = Convert.ToDouble(root["logical"]) };
        var feet = (object[])root["feet"];
        d.FeetX = Convert.ToDouble(feet[0]); d.FeetY = Convert.ToDouble(feet[1]);
        foreach (var kv in (Dictionary<string, object>)root["name"]) d.Name[kv.Key] = (string)kv.Value;
        d.Cell = Convert.ToInt32(root["cell"]);
        foreach (object c in (object[])root["coats"]) d.Coats.Add((string)c);
        object k;
        if (root.TryGetValue("kitten", out k)) d.Kitten = Convert.ToDouble(k);
        foreach (var kv in (Dictionary<string, object>)root["anims"])
        {
            var a = (Dictionary<string, object>)kv.Value;
            object v;
            var info = new AnimInfo
            {
                Row = Convert.ToInt32(a["row"]), Frames = Convert.ToInt32(a["frames"]), Fps = Convert.ToInt32(a["fps"]),
                Loop = a.TryGetValue("loop", out v) && v is bool && (bool)v,
                Speed = a.TryGetValue("speed", out v) ? Convert.ToDouble(v) : 0,
                AnchorX = d.FeetX, AnchorY = d.FeetY,
            };
            if (a.TryGetValue("anchor", out v))
            {
                var p = (object[])v;
                info.AnchorX = Convert.ToDouble(p[0]); info.AnchorY = Convert.ToDouble(p[1]);
            }
            if (a.TryGetValue("hit", out v))
            {
                var p = (object[])v;
                info.HitX = Convert.ToDouble(p[0]); info.HitY = Convert.ToDouble(p[1]);
            }
            d.Anims[kv.Key] = info;
        }
        return d;
    }

}

// Sprite sayfasından ekran boyunda kareler (sağa ve sola bakan); GDI bit eşlemleri bir kez üretilip saklanır
class Sprites : IDisposable
{
    readonly Bitmap sheet;
    readonly int cell;
    readonly double logical;
    public readonly int Size;                           // ekrandaki hücre (fiziksel px)
    public readonly double Scale;                       // fiziksel px / mantıksal px
    readonly Dictionary<long, IntPtr> cache = new Dictionary<long, IntPtr>();
    readonly Dictionary<long, Bitmap> sources = new Dictionary<long, Bitmap>();   // yalnız tutulan (held) kareler için
    public int Pad { get { return Size / 3; } }         // döndürülmüş kare taşmasın diye her yanda boşluk

    public Sprites(PetDef def, string coat, bool kitten, double wantScale)
    {
        kitten = kitten && def.Kitten > 0;
        if (kitten) wantScale *= def.Kitten;              // yavru küçük gösterilir; fizik de bu ölçekle küçülür
        if (!def.Coats.Contains(coat)) coat = def.Coats[0];
        cell = def.Cell;
        logical = def.Logical;
        // kopya alınır: dosya kilitli kalırsa güncelleme (git pull) onu değiştiremez
        using (var file = new Bitmap(Path.Combine(def.Dir, coat + (kitten ? "-kitten" : "") + ".png"))) sheet = new Bitmap(file);
        Size = (int)Math.Round(def.Logical * wantScale);
        Scale = Size / def.Logical;
    }

    // Sayfadan kesilen kare; piksel çizim tam kat büyütülür (ara boyda en çok 4 kat büyütüp yumuşak küçültülür).
    // Kare ayrı bit eşleme olarak kesilir: büyütürken komşu karelerden renk sızmasın
    Bitmap Source(AnimInfo a, int frame, bool keep)
    {
        long key = ((long)a.Row << 32) + frame;
        Bitmap from;
        if (sources.TryGetValue(key, out from)) return from;
        int m = Size % cell == 0 && !keep ? Math.Max(1, Size / cell) : Math.Min(4, Math.Max(2, (int)Math.Ceiling((double)Size / cell) * 2));
        from = sheet.Clone(new Rectangle(frame * cell, a.Row * cell, cell, cell), PixelFormat.Format32bppArgb);
        if (m > 1)
        {
            var up = new Bitmap(cell * m, cell * m, PixelFormat.Format32bppArgb);
            using (Graphics u = Graphics.FromImage(up))
            {
                u.InterpolationMode = InterpolationMode.NearestNeighbor; u.PixelOffsetMode = PixelOffsetMode.Half;
                u.DrawImage(from, new Rectangle(0, 0, up.Width, up.Height), 0, 0, cell, cell, GraphicsUnit.Pixel);
            }
            from.Dispose();
            from = up;
        }
        if (keep) sources[key] = from;
        return from;
    }

    // pad: her yanda boşluk (döndürülmüş kare için); açı, anchor çevresinde
    Bitmap Draw(AnimInfo a, int frame, int dir, double angle, int pad)
    {
        bool keep = angle != 0;
        var bmp = new Bitmap(Size + 2 * pad, Size + 2 * pad, PixelFormat.Format32bppArgb);
        Bitmap from = Source(a, frame, keep);
        try
        {
            using (Graphics g = Graphics.FromImage(bmp))
            using (var attr = new ImageAttributes())
            {
                // tam katta piksel çizim olduğu gibi kopyalanır; döndürülürken ya da ara boyda keskin bilinear örneklenir
                g.InterpolationMode = from.Width == Size && angle == 0 ? InterpolationMode.NearestNeighbor : InterpolationMode.HighQualityBilinear;
                g.PixelOffsetMode = PixelOffsetMode.Half;
                g.SmoothingMode = SmoothingMode.HighQuality;
                g.TranslateTransform(pad, pad);
                if (angle != 0)
                {
                    float px = (float)((dir > 0 ? a.AnchorX : logical - a.AnchorX) * Scale), py = (float)(a.AnchorY * Scale);
                    g.TranslateTransform(px, py); g.RotateTransform((float)(angle * 180 / Math.PI)); g.TranslateTransform(-px, -py);
                }
                if (dir < 0) { g.TranslateTransform(Size, 0); g.ScaleTransform(-1, 1); }
                attr.SetWrapMode(WrapMode.TileFlipXY);
                g.DrawImage(from, new Rectangle(0, 0, Size, Size), 0, 0, from.Width, from.Height, GraphicsUnit.Pixel, attr);
            }
        }
        finally { if (!keep) from.Dispose(); }
        return bmp;
    }

    // Saklanan kare; DeleteObject edilmez (Dispose eder)
    public IntPtr Frame(AnimInfo a, int frame, int dir)
    {
        long key = ((long)a.Row << 32) | ((long)frame << 1) | (dir > 0 ? 1L : 0L);
        IntPtr h;
        if (cache.TryGetValue(key, out h)) return h;
        using (Bitmap b = Draw(a, frame, dir, 0, 0)) h = b.GetHbitmap(Color.FromArgb(0));
        cache[key] = h;
        return h;
    }

    // Döndürülmüş kare (tutulurken sallanma), her yanda Pad boşluklu: çağıran DeleteObject eder
    public IntPtr Rotated(AnimInfo a, int frame, int dir, double angle)
    {
        using (Bitmap b = Draw(a, frame, dir, angle, Pad)) return b.GetHbitmap(Color.FromArgb(0));
    }

    public void Dispose()
    {
        foreach (IntPtr h in cache.Values) Native.DeleteObject(h);
        cache.Clear();
        foreach (Bitmap b in sources.Values) b.Dispose();
        sources.Clear();
        sheet.Dispose();
    }
}

class PetWindow : Form
{
    readonly PetDef def;
    readonly Pet pet;
    Sprites sprites;
    readonly Timer timer = new Timer();
    readonly Stopwatch clock = Stopwatch.StartNew();
    double last;
    bool pressed, dragging;
    Point downAt;
    int topmostTick, ledgeTick;
    List<Ledge> ledges = new List<Ledge>();
    public Func<bool> Hidden;                           // program kediyi gizlemek istiyor (elle, kilit, tam ekran)
    public ContextMenuStrip PopupMenu;
    readonly List<MarkWindow> marks = new List<MarkWindow>();   // ekrandaki geçici çizikler ve pati izleri
    BubbleWindow bubble;                                // hatırlatma balonu (yoksa null)
    IntPtr lastBmp;
    int lastX = int.MinValue, lastY, lastPad;

    public Pet Pet { get { return pet; } }

    public PetWindow(PetDef def)
    {
        this.def = def;
        pet = new Pet(def.Anims, Environment.TickCount);
        FormBorderStyle = FormBorderStyle.None;
        ShowInTaskbar = false;
        StartPosition = FormStartPosition.Manual;
        Text = "Alive";
        timer.Interval = 33;                            // ~30 fps
        timer.Tick += delegate { Tick(); };
        pet.Mark = delegate(string kind, double x, double y) { if (marks.Count < 6) marks.Add(new MarkWindow(kind, x, y, pet.Scale, pet.Dir)); };
    }

    protected override CreateParams CreateParams
    {
        get
        {
            CreateParams cp = base.CreateParams;
            cp.ExStyle |= Native.WS_EX_LAYERED | Native.WS_EX_TOOLWINDOW | Native.WS_EX_NOACTIVATE | Native.WS_EX_TOPMOST;
            return cp;
        }
    }
    protected override bool ShowWithoutActivation { get { return true; } }

    // Cins, yaş ya da boy değişince kareler yeniden üretilir
    public void Configure(string coat, bool kitten, int size)
    {
        lastBmp = IntPtr.Zero;
        double dpi = Native.GetDpiForSystem() / 96.0;
        var next = new Sprites(def, coat, kitten, size / def.Logical * dpi);
        if (sprites != null) sprites.Dispose();
        sprites = next;
        pet.Scale = sprites.Scale;
    }

    public static World CurrentWorld()
    {
        Rectangle r = Screen.PrimaryScreen.WorkingArea, b = Screen.PrimaryScreen.Bounds;   // görev çubuğu dışında kalan alan: alt kenarı görev çubuğunun üstü
        var w = new World(r.Left, r.Top, r.Right, r.Bottom);
        // görev çubuğu alttaysa saat sağ uçta: masaüstünü göster şeridi ve bildirim simgesinin solunda, ortası ≈72 px içeride
        if (r.Bottom < b.Bottom && r.Right == b.Right) w.Clock = b.Right - 72 * Native.GetDpiForSystem() / 96.0;
        return w;
    }

    protected override void OnShown(EventArgs e)
    {
        base.OnShown(e);
        World w = CurrentWorld();
        pet.Call(w.Left + (w.Right - w.Left) * (Pet.Home + new Random().NextDouble() * (0.95 - Pet.Home)), w);   // sağda, tepsinin yanında belirir
        last = clock.Elapsed.TotalSeconds;
        timer.Start();
    }

    // Hatırlatma: kedi oturur, başının üstünde balon çıkar; düğmeye basılınca balon kapanır ve cevap bildirilir
    public bool Asking { get { return bubble != null; } }
    public void Ask(string text, string ok, string later, Action<bool> answer)
    {
        CloseBubble();
        bubble = new BubbleWindow(text, ok, later);
        bubble.Answer = delegate(bool yes) { CloseBubble(); answer(yes); };
        pet.Wait(true);
    }

    void CloseBubble()
    {
        if (bubble == null) return;
        bubble.Answer = null;
        bubble.Close(); bubble.Dispose(); bubble = null;
        pet.Wait(false);
    }

    public void CallTo(int x)
    {
        pet.Call(x, CurrentWorld());
        if (!Visible) Show();
    }

    void Tick()
    {
        double now = clock.Elapsed.TotalSeconds, dt = now - last;
        last = now;
        bool hide = Hidden != null && Hidden();
        for (int i = marks.Count - 1; i >= 0; i--) if (hide || !marks[i].Fade()) { marks[i].Close(); marks[i].Dispose(); marks.RemoveAt(i); }
        if (hide)
        {
            if (Visible) { CancelDrag(); Hide(); lastBmp = IntPtr.Zero; }
            if (bubble != null) { bubble.ResetFade(); if (bubble.Visible) bubble.Hide(); }
            return;
        }
        if (!Visible) Show();

        int hour = DateTime.Now.Hour;
        pet.Drowsy = hour >= 23 || hour < 7 || Native.IdleMs() > 3 * 60000;
        Point c = Cursor.Position;
        if (pressed && !dragging && (Math.Abs(c.X - downAt.X) > 4 || Math.Abs(c.Y - downAt.Y) > 4))
        {
            dragging = true;
            pet.Grab(c.X, c.Y);
        }
        if (dragging) pet.Drag(c.X, c.Y, dt);
        else pet.See(c.X, c.Y, dt);
        int interval = dragging ? 15 : 33;              // tutarken imleci ve sallanmayı akıcı izler (~60 fps), sonra ~30 fps
        if (timer.Interval != interval) timer.Interval = interval;
        World w = CurrentWorld();
        // pencere kenarları tutulmuyorken 150 ms'de bir okunur
        if (!dragging && ++ledgeTick >= 5) { ledgeTick = 0; ledges = pet.CanUseWindows ? Desktop.Ledges(Screen.PrimaryScreen.WorkingArea, 120 * pet.Scale, 110 * pet.Scale) : new List<Ledge>(); }
        w.Ledges = ledges;
        pet.Update(dt, w);
        Render();
        if (bubble != null) bubble.Place(pet.X + pet.Dir * 12 * pet.Scale, pet.Y - 66 * pet.Scale, Screen.PrimaryScreen.WorkingArea);
        // görev çubuğuna tıklanınca o öne geçer; kedi ve balon yeniden en üste alınır
        if (++topmostTick >= 60)
        {
            topmostTick = 0;
            Native.SetWindowPos(Handle, Native.HWND_TOPMOST, 0, 0, 0, 0, Native.SWP_NOMOVE | Native.SWP_NOSIZE | Native.SWP_NOACTIVATE);
            if (bubble != null) bubble.RaiseTopmost();
        }
    }

    void Render()
    {
        if (sprites == null) return;
        AnimInfo a = def.Anims[pet.Anim];
        int frame = pet.Frame, dir = pet.Dir;
        bool rotated = pet.State == PetState.Held && Math.Abs(pet.Angle) > 0.005;
        IntPtr bmp = rotated ? sprites.Rotated(a, frame, dir, pet.Angle) : sprites.Frame(a, frame, dir);
        double s = sprites.Scale, ax = dir > 0 ? a.AnchorX : def.Logical - a.AnchorX;
        int pad = rotated ? sprites.Pad : 0;
        var dst = new Native.POINT((int)Math.Round(pet.X - ax * s) - pad, (int)Math.Round(pet.Y - a.AnchorY * s) - pad);
        if (!rotated && bmp == lastBmp && dst.X == lastX && dst.Y == lastY && pad == lastPad) return;
        var size = new Native.SIZE(sprites.Size + 2 * pad, sprites.Size + 2 * pad);
        var src = new Native.POINT(0, 0);
        var blend = new Native.BLENDFUNCTION { Op = 0, Flags = 0, Alpha = 255, Format = 1 /* AC_SRC_ALPHA */ };
        IntPtr screen = Native.GetDC(IntPtr.Zero), mem = Native.CreateCompatibleDC(screen);
        IntPtr old = Native.SelectObject(mem, bmp);
        Native.UpdateLayeredWindow(Handle, screen, ref dst, ref size, mem, ref src, 0, ref blend, 2 /* ULW_ALPHA */);
        Native.SelectObject(mem, old);
        Native.DeleteDC(mem);
        Native.ReleaseDC(IntPtr.Zero, screen);
        if (rotated) { Native.DeleteObject(bmp); lastBmp = IntPtr.Zero; }
        else { lastBmp = bmp; lastX = dst.X; lastY = dst.Y; lastPad = pad; }
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (e.Button == MouseButtons.Left) { pressed = true; dragging = false; downAt = Cursor.Position; }
    }

    protected override void OnMouseUp(MouseEventArgs e)
    {
        base.OnMouseUp(e);
        if (e.Button == MouseButtons.Right && PopupMenu != null) { PopupMenu.Show(Cursor.Position); return; }
        if (e.Button != MouseButtons.Left || !pressed) return;
        pressed = false;
        if (dragging) { dragging = false; ledgeTick = 5; pet.Release(); }
        else pet.Pat();
    }

    protected override void OnMouseCaptureChanged(EventArgs e)
    {
        base.OnMouseCaptureChanged(e);
        if (pressed && !Capture) CancelDrag();             // fare yakalaması kaybolursa (ör. Alt+Tab) kedi düşer
    }

    void CancelDrag()
    {
        if (dragging) { ledgeTick = 5; pet.Release(); }
        pressed = dragging = false;
    }

    protected override void WndProc(ref Message m)
    {
        if (m.Msg == 0x0021 /* WM_MOUSEACTIVATE */) { m.Result = (IntPtr)3 /* MA_NOACTIVATE */; return; }
        base.WndProc(ref m);
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing) { timer.Dispose(); if (sprites != null) sprites.Dispose(); foreach (MarkWindow m in marks) m.Dispose(); if (bubble != null) bubble.Dispose(); }
        base.Dispose(disposing);
    }
}
