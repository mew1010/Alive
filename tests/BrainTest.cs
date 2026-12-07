// Aklın küçük testleri: mcs host/Brain.cs tests/BrainTest.cs -out:brain-test.exe && mono brain-test.exe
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
        a("stand", 12, 8, true, 0); a("walk", 8, 10, true, 33); a("run", 6, 14, true, 120); a("sit", 12, 6, true, 0);
        a("groom", 8, 8, true, 0); a("stretch", 12, 8, false, 0); a("sleep", 12, 4, true, 0); a("purr", 10, 8, false, 0);
        a("held", 8, 8, true, 0); a("fall", 4, 10, true, 0); a("land", 4, 14, false, 0);
        d["held"].AnchorX = 41; d["held"].AnchorY = 31;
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

        // tut, sürükle, fırlat
        p.Grab(800, 400);
        Check(p.State == PetState.Held, "tutulur");
        for (int i = 1; i <= 10; i++) { p.Drag(800 + i * 30, 400, 1 / 30.0); p.Update(1 / 30.0, w); }
        Check(p.Angle > 0, "sağa çekilince geride sallanır " + p.Angle);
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

        Console.WriteLine(fails == 0 ? "Tüm testler geçti" : fails + " test başarısız");
        return fails == 0 ? 0 : 1;
    }
}
