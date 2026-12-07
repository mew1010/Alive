// Aklın küçük testleri: mcs -r:System.Drawing.dll host/Brain.cs host/Desktop.cs host/Native.cs tests/BrainTest.cs -out:brain-test.exe && mono brain-test.exe
using System;
using System.Collections.Generic;

static class BrainTest
{
    static int fails;
    static void Check(bool ok, string what) { if (!ok) { fails++; Console.WriteLine("BAŞARISIZ: " + what); } }

    static Dictionary<string, AnimInfo> Anims()
    {
        var d = new Dictionary<string, AnimInfo>();
        Action<string, int, int, bool, double> a = delegate(string n, int f, int fps, bool loop, double sp)
        { d[n] = new AnimInfo { Frames = f, Fps = fps, Loop = loop, Speed = sp }; };
        a("stand", 12, 8, true, 0); a("walk", 12, 14, true, 38); a("run", 8, 16, true, 150); a("sit", 12, 6, true, 0);
        a("groom", 8, 8, true, 0); a("stretch", 12, 8, false, 0); a("sleep", 12, 4, true, 0); a("purr", 10, 8, false, 0);
        a("held", 9, 8, true, 0); a("fall", 4, 10, true, 0); a("land", 4, 14, false, 0);
        a("jump", 4, 10, true, 0);
        a("watch", 8, 6, true, 0); a("peek", 8, 6, true, 0);
        a("pounce", 18, 12, false, 0); a("knead", 8, 6, true, 0); a("yawn", 14, 8, false, 0); a("tailchase", 8, 12, true, 0);
        a("scratch", 12, 12, false, 0); a("tap", 18, 12, false, 0); a("sniff", 20, 10, false, 0); a("hiss", 14, 10, false, 0);
        d["held"].AnchorX = 41; d["held"].AnchorY = 31;
        d["scratch"].HitX = 74; d["scratch"].HitY = 62;
        d["tap"].HitX = 78; d["tap"].HitY = 56;
        d["sniff"].HitX = 81; d["sniff"].HitY = 45;
        return d;
    }

    static void Run(Pet p, World w, double secs) { for (double t = 0; t < secs; t += 1 / 30.0) p.Update(1 / 30.0, w); }

    static int Main()
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        var w = new World(0, 0, 1920, 1032);
        var p = new Pet(Anims(), 1);
        p.Call(500, w);
        Check(p.State == PetState.Fall, "çağrılınca düşer");
        Run(p, w, 2);
        Check(p.Y == w.Floor && p.State != PetState.Fall, "zemine iner");

        // uzun süre dolaşınca alandan çıkmaz, hep zeminde kalır
        double minX = 1e9, maxX = -1e9;
        for (int i = 0; i < 30 * 600; i++) { p.Update(1 / 30.0, w); minX = Math.Min(minX, p.X); maxX = Math.Max(maxX, p.X); }
        Check(minX >= w.Left && maxX <= w.Right, "alanın içinde kalır " + minX + ".." + maxX);
        Check(p.Y == w.Floor, "zeminde kalır");
        Check(maxX - minX > 200, "dolaşır " + (maxX - minX));

        // çoğunlukla görev çubuğunun sağdaki %30'unda (tepsi simgelerinin yanında), ara sıra solda
        var hp = new Pet(Anims(), 21);
        hp.Activity = 2.4;
        hp.Call(300, w);
        int inHome = 0, total = 0; double leftMost = 1e9;
        for (int i = 0; i < 30 * 3600; i++)
        {
            hp.Update(1 / 30.0, w);
            if (i < 30 * 60) continue;                 // ilk dakika: sağa varması
            total++; if (hp.X >= w.Right * Pet.Home - 40) inHome++;
            leftMost = Math.Min(leftMost, hp.X);
        }
        Check(inHome > total * 0.6, "çoğunlukla sağda " + inHome * 100 / total + "%");
        Check(leftMost < w.Right * 0.5, "ara sıra sola geçer " + leftMost);

        // tut, sürükle, fırlat
        p.Grab(800, 400);
        Check(p.State == PetState.Held, "tutulur");
        for (int i = 1; i <= 10; i++) { p.Drag(800 + i * 30, 400, 1 / 30.0); p.Update(1 / 30.0, w); }
        Check(p.Angle > 0 && p.Angle <= 0.7, "sağa çekilince geride sallanır " + p.Angle);
        Check(p.Limb < 0 && p.Frame != 4, "bacaklar ve kuyruk dikeye doğru sarkar " + p.Limb + " kare " + p.Frame);
        // el durunca gidip gelir ve yavaşça durulur
        double minA = 0, maxLate = 0;
        for (int i = 0; i < 30 * 4; i++) { p.Drag(1100, 400, 1 / 30.0); p.Update(1 / 30.0, w); minA = Math.Min(minA, p.Angle); if (i > 90) maxLate = Math.Max(maxLate, Math.Abs(p.Angle)); }
        Check(minA < -0.05, "el durunca öbür yana salınır " + minA);
        Check(maxLate < 0.02 && p.Frame == 4, "salınım söner " + maxLate);
        p.Release();
        Check(p.State == PetState.Fall && p.Vx > 0, "bırakınca fırlar");
        Run(p, w, 3);
        Check(p.Y == w.Floor, "fırlatılınca yere iner");

        // sevme
        Run(p, w, 1);
        p.Pat();
        Check(p.State == PetState.Purr, "sevilince mırlar");
        Run(p, w, 2);
        Check(p.State != PetState.Purr, "mırlama biter");

        // görev çubuğu büyüyüp zemin yükselirse kedi yukarı itilir; zemin alçalırsa düşüp yeni zemine iner
        var w2 = new World(0, 0, 1920, 1000);
        p.Update(1 / 30.0, w2);
        Check(p.Y == 1000, "zemin yükselince ona oturur");
        p.Update(1 / 30.0, w);
        Check(p.State == PetState.Fall, "zemin alçalınca düşer");
        Run(p, w, 2);
        Check(p.Y == w.Floor, "yeni zemine iner");

        // zorla uyut / uyandır
        p.SetSleep(true);
        Run(p, w, 300);
        Check(p.State == PetState.Sleep, "uyutulunca uyur");
        p.SetSleep(false);
        Check(p.State == PetState.Stretch, "uyanınca gerinir");

        // uzun gezinti: pencerelere çıkar; hep alanın içinde kalır
        var wl = new World(0, 0, 1920, 1032);
        wl.Ledges.Add(new Ledge(7, 300, 1100, 700));
        var q = new Pet(Anims(), 3);
        q.Activity = 3.2;
        q.Call(600, wl);
        var seen = new HashSet<PetState>();
        bool onLedge = false, floating = false, outside = false;
        for (int i = 0; i < 30 * 3600; i++)
        {
            q.Update(1 / 30.0, wl);
            seen.Add(q.State);
            if (q.OnGround && q.On == 7) { onLedge = true; if (q.Y != 700) floating = true; }
            if (q.OnGround && q.On == 0 && q.Y != wl.Floor) floating = true;
            if (q.X < wl.Left - 1 || q.X > wl.Right + 1 || q.Y < wl.Top - 1 || q.Y > wl.Floor + 1) outside = true;
        }
        Check(onLedge, "pencerenin üstüne çıkar");
        Check(!floating, "yerdeyken hep bir kenarın üstündedir");
        Check(!outside, "alanın dışına çıkmaz");
        Check(seen.Contains(PetState.Peek), "pencere kenarından aşağı bakar");
        Check(seen.Contains(PetState.Pounce) && seen.Contains(PetState.Knead) && seen.Contains(PetState.Yawn) && seen.Contains(PetState.TailChase), "pusu kurar, yoğurur, esner, kuyruğunu kovalar");
        Check(seen.Contains(PetState.Scratch) && seen.Contains(PetState.Tap) && seen.Contains(PetState.Sniff), "ekrana çizik atar, cama vurur, camı buğular");

        // çizik: pençe değince tek iz ve ses; kapalıysa hiç çizik atmaz
        var sc = new Pet(Anims(), 17);
        sc.Activity = 3.84;
        sc.Call(1500, w);
        var marks = new List<string>();
        sc.Mark = delegate(string kind, double mx, double my) { if (kind != "scratch") return; marks.Add(kind); Check(Math.Abs(my - (w.Floor - 26)) < 1 && Math.Abs(Math.Abs(mx - sc.X) - 26) < 1, "iz pençenin yerinde " + mx + "," + my); };
        bool scratched = false, oneMark = true;
        for (int i = 0; i < 30 * 1800 && !scratched; i++)
        {
            sc.Update(1 / 30.0, w);
            if (sc.State == PetState.Scratch)
            {
                int before0 = marks.Count;
                while (sc.State == PetState.Scratch) sc.Update(1 / 30.0, w);
                oneMark = marks.Count == before0 + 1;
                scratched = true;
            }
        }
        Check(scratched && oneMark && marks[0] == "scratch", "çizik bir kez iz bırakır");
        // cama vurma: üç pati izi; buğulama: bir buğu
        var tp = new Pet(Anims(), 19);
        tp.Activity = 3.84; tp.Call(1500, w);
        var tm = new List<string>();
        tp.Mark = delegate(string kind, double mx, double my) { tm.Add(kind); };
        bool tapped = false, sniffed = false;
        for (int i = 0; i < 30 * 3600 && !(tapped && sniffed); i++)
        {
            tp.Update(1 / 30.0, w);
            if (tp.State == PetState.Tap || tp.State == PetState.Sniff)
            {
                PetState s0 = tp.State; tm.Clear();
                while (tp.State == s0) tp.Update(1 / 30.0, w);
                if (s0 == PetState.Tap) { tapped = true; Check(tm.Count == 3 && tm.TrueForAll(k => k == "paw"), "cama üç kez vurur: " + string.Join(",", tm)); }
                else { sniffed = true; Check(tm.Count == 1 && tm[0] == "fog", "camı bir kez buğular: " + string.Join(",", tm)); }
            }
        }
        Check(tapped && sniffed, "cama vurur ve camı buğular");
        var nc = new Pet(Anims(), 17);
        nc.CanInteract = false; nc.Activity = 3.84; nc.Call(1500, w);
        bool any = false;
        for (int i = 0; i < 30 * 1800; i++) { nc.Update(1 / 30.0, w); any |= nc.State == PetState.Scratch; }
        Check(!any, "ekranla oynama kapalıyken çizmez");

        // sarsılınca inince tıslar, sonra kaçar; yalnızca kaldırılınca tıslamaz
        var h = new Pet(Anims(), 23);
        h.Call(900, w); Run(h, w, 2);
        h.Grab(900, 600);
        for (int i = 0; i < 30; i++) { h.Drag(900 + (i / 3 % 2 == 0 ? 60 : -60), 600, 1 / 30.0); h.Update(1 / 30.0, w); }
        h.Release();
        bool hissed = false;
        for (int i = 0; i < 30 * 4 && !hissed; i++) { h.Update(1 / 30.0, w); hissed = h.State == PetState.Hiss; }
        Check(hissed, "sarsılınca tıslar");
        Run(h, w, 1.5);
        Check(h.State == PetState.Run, "tıslayınca kaçar");
        h.Grab(900, 600);
        for (int i = 0; i < 30; i++) { h.Drag(900 + i * 3, 600, 1 / 30.0); h.Update(1 / 30.0, w); }
        h.Release();
        bool calm = true;
        for (int i = 0; i < 30 * 4; i++) { h.Update(1 / 30.0, w); calm &= h.State != PetState.Hiss; }
        Check(calm, "yavaşça taşınınca tıslamaz");

        // havadaki imlece pusu kurup sıçrar, patiyle imlecin yanına varır
        var hu = new Pet(Anims(), 29);
        hu.Activity = 3.84; hu.Call(900, w); Run(hu, w, 2);
        bool leapt = false; double peak = 1e9, tx = 0, ty = 0;
        for (int i = 0; i < 30 * 120 && !(leapt && hu.OnGround); i++)
        {
            if (!leapt) { tx = hu.X + 120; ty = hu.Y - 200; }
            hu.See(tx, ty, 1 / 30.0); hu.Update(1 / 30.0, w);
            if (hu.State == PetState.Fall && hu.Vy < 0) leapt = true;
            if (leapt) peak = Math.Min(peak, hu.Y);
        }
        Check(leapt && Math.Abs(peak - (ty + 34)) < 12, "havadaki imlece sıçrar " + peak + " / " + (ty + 34));

        // saat biliniyorsa ara sıra saatin üstüne gidip aşağı bakar, orada oturur
        var wc = new World(0, 0, 1920, 1032); wc.Clock = 1840;
        var ck = new Pet(Anims(), 31);
        ck.Call(1000, wc);
        bool atClock = false;
        for (int i = 0; i < 30 * 3600 && !atClock; i++) { ck.Update(1 / 30.0, wc); atClock = ck.State == PetState.Peek && Math.Abs(ck.X - (1840 - ck.Dir * 14)) < 2; }
        Check(atClock, "saatin üstüne gidip bakar");
        if (atClock) { while (ck.State == PetState.Peek) ck.Update(1 / 30.0, wc); Check(ck.State == PetState.Sit && ck.On == 0, "saatin üstünde oturur"); }

        // kendiliğinden uyurken çoğunlukla köşede kıvrılır
        var z = new Pet(Anims(), 11);
        z.Call(900, w);
        int sleeps = 0, cornerSleeps = 0; bool wasSleeping = false;
        for (int i = 0; i < 30 * 7200; i++)
        {
            z.Update(1 / 30.0, w);
            if (z.State == PetState.Sleep && !wasSleeping) { sleeps++; if (z.X < 100 || z.X > w.Right - 100) cornerSleeps++; }
            wasSleeping = z.State == PetState.Sleep;
        }
        Check(sleeps > 0 && cornerSleeps * 2 > sleeps, "köşede uyur " + cornerSleeps + "/" + sleeps);

        // imleç yakında durursa bakar; zemin hizasında hızla geçerse yaramaz kedi kovalar
        var c = new Pet(Anims(), 13);
        c.Call(800, w);
        Run(c, w, 2);
        bool watched = false;
        for (int i = 0; i < 30 * 60 && !watched; i++) { c.See(c.X + 120, c.Y - 80, 1 / 30.0); c.Update(1 / 30.0, w); watched = c.State == PetState.Watch; }
        Check(watched, "yakındaki imlece bakar");
        c.Activity = 3.2;
        bool chased = false; double cx = 300;
        for (int i = 0; i < 30 * 60 && !chased; i++)
        {
            cx = cx > 1600 ? 300 : cx + 90;             // saniyede 2700 px
            c.See(cx, c.Y - 30, 1 / 30.0); c.Update(1 / 30.0, w);
            chased = c.State == PetState.Run;
        }
        Check(chased, "hızlı geçen imleci kovalar");

        // pencere taşınınca kedi de taşınır; pencere kapanınca düşer
        var r = new Pet(Anims(), 5);
        var wr = new World(0, 0, 1920, 1032);
        wr.Ledges.Add(new Ledge(9, 400, 1000, 600));
        r.Call(700, wr);
        for (int i = 0; i < 60 && r.On != 9; i++) r.Update(1 / 30.0, wr);
        Check(r.On == 9 && r.Y == 600, "üstten düşünce pencereye konar");
        r.SetSleep(true);
        double before = r.X;
        wr.Ledges[0] = new Ledge(9, 450, 1050, 550);
        r.Update(1 / 30.0, wr);
        Check(r.Y == 550 && Math.Abs(r.X - before - 50) < 0.01, "pencereyle birlikte taşınır");
        wr.Ledges.Clear();
        r.Update(1 / 30.0, wr);
        Check(r.State == PetState.Fall, "pencere kapanınca düşer");
        Run(r, wr, 2);
        Check(r.Y == wr.Floor, "görev çubuğuna iner");

        // pencere kenarının örtülen kısmı çıkarılır
        var vis = Desktop.Visible(100, 900, 300, new List<System.Drawing.Rectangle> { System.Drawing.Rectangle.FromLTRB(400, 200, 600, 500), System.Drawing.Rectangle.FromLTRB(0, 310, 2000, 600) });
        Check(vis.Count == 2 && vis[0][1] == 400 && vis[1][0] == 600, "örtülen kenar parçalanır");

        Console.WriteLine(fails == 0 ? "Tüm testler geçti" : fails + " test başarısız");
        return fails == 0 ? 0 : 1;
    }
}
