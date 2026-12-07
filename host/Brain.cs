// Canlının aklı ve fiziği: durum makinesi, yerçekimi, zemin. Windows'a bağlı değildir (testler Mono ile de çalışır).
// Konum ayakların değdiği noktadır (fiziksel piksel); Held durumunda tutma noktasıdır (imleç).

using System;
using System.Collections.Generic;

class AnimInfo
{
    public int Row, Frames, Fps;
    public bool Loop;
    public double Speed;                                // yürürken mantıksal px/sn
    public double AnchorX = 48, AnchorY = 88;           // hücrede konumun denk geldiği nokta (varsayılan: ayaklar)
    public double Length { get { return (double)Frames / Fps; } }
}

// Kedinin yürüyebildiği alan. Şimdilik zemin görev çubuğunun üst kenarı, duvarlar çalışma alanının kenarları.
class World
{
    public double Left, Right, Top, Floor;
    public World(double left, double top, double right, double floor) { Left = left; Top = top; Right = right; Floor = floor; }
}

enum PetState { Stand, Walk, Run, Sit, Groom, Stretch, Sleep, Purr, Held, Fall, Land }

class Pet
{
    public const double Gravity = 2600;                 // mantıksal px/sn²
    public readonly Dictionary<string, AnimInfo> Anims;
    readonly Random rnd;

    public double X, Y, Vx, Vy;
    public int Dir = 1;                                 // 1 sağa, -1 sola bakar
    public PetState State = PetState.Fall;
    public double T, Dur;                               // durumdaki süre, planlanan süre (sn)
    public double Scale = 1;                            // fiziksel px / mantıksal px
    public double Activity = 1;                         // 0.6 sakin, 1 normal, 1.6 yaramaz
    public bool Drowsy;                                 // gece ya da kullanıcı uzun süredir boşta: daha çok uyur
    public double Angle, AngVel;                        // tutulurken sallanma (radyan)
    double holdVx, holdVy, lastHx, lastHy;
    bool forcedSleep;
    World world;

    public Pet(Dictionary<string, AnimInfo> anims, int seed)
    {
        Anims = anims;
        rnd = new Random(seed);
    }

    public string Anim
    {
        get
        {
            switch (State)
            {
                case PetState.Walk: return "walk";
                case PetState.Run: return "run";
                case PetState.Sit: return "sit";
                case PetState.Groom: return "groom";
                case PetState.Stretch: return "stretch";
                case PetState.Sleep: return "sleep";
                case PetState.Purr: return "purr";
                case PetState.Held: return "held";
                case PetState.Fall: return "fall";
                case PetState.Land: return "land";
                default: return "stand";
            }
        }
    }

    public int Frame
    {
        get
        {
            AnimInfo a = Anims[Anim];
            int n = (int)(T * a.Fps);
            return a.Loop ? n % a.Frames : Math.Min(n, a.Frames - 1);
        }
    }

    // Kabaca gövdenin yarı eni: duvara bu kadar yaklaşabilir
    double HalfWidth { get { return 34 * Scale; } }
    bool OnGround { get { return State != PetState.Fall && State != PetState.Held; } }

    void Enter(PetState s, double dur)
    {
        State = s; T = 0; Dur = dur;
    }

    double Range(double a, double b) { return a + rnd.NextDouble() * (b - a); }

    // Sıradaki davranış: ağırlıklı rastgele seçim
    void Next()
    {
        double sleepW = Drowsy ? 3 : 0.6, act = Activity;
        var w = new List<KeyValuePair<PetState, double>>();
        Action<PetState, double> add = delegate(PetState s, double v) { if (v > 0) w.Add(new KeyValuePair<PetState, double>(s, v)); };
        switch (State)
        {
            case PetState.Sit:
                add(PetState.Groom, 18); add(PetState.Sleep, 14 * sleepW); add(PetState.Stand, 25); add(PetState.Walk, 30 * act);
                break;
            case PetState.Sleep:
                add(PetState.Stretch, 70); add(PetState.Sit, 30);
                break;
            case PetState.Groom:
                add(PetState.Sit, 50); add(PetState.Stand, 25); add(PetState.Walk, 25 * act);
                break;
            case PetState.Walk:
            case PetState.Run:
                add(PetState.Stand, 30); add(PetState.Sit, 30); add(PetState.Walk, 18 * act); add(PetState.Run, 4 * act);
                break;
            default:
                add(PetState.Walk, 40 * act); add(PetState.Sit, 25); add(PetState.Groom, 8); add(PetState.Stretch, 6);
                add(PetState.Run, 5 * act); add(PetState.Stand, 10);
                break;
        }
        double sum = 0;
        foreach (var kv in w) sum += kv.Value;
        double r = rnd.NextDouble() * sum;
        PetState pick = w[w.Count - 1].Key;
        foreach (var kv in w) { r -= kv.Value; if (r < 0) { pick = kv.Key; break; } }
        Start(pick);
    }

    void Start(PetState s)
    {
        switch (s)
        {
            case PetState.Walk:
            case PetState.Run:
                // kenara yakınsa ortaya doğru yürür, değilse rastgele
                Dir = rnd.NextDouble() < 0.5 ? 1 : -1;
                if (world != null)
                {
                    double u = (X - world.Left) / Math.Max(1, world.Right - world.Left);
                    if (u < 0.15) Dir = 1; else if (u > 0.85) Dir = -1;
                }
                Enter(s, s == PetState.Run ? Range(1, 2.5) : Range(3, 9));
                break;
            case PetState.Sit: Enter(s, Range(5, 15)); break;
            case PetState.Groom: Enter(s, Range(3, 6)); break;
            case PetState.Sleep: Enter(s, Range(30, 120) * (Drowsy ? 2 : 1)); break;
            case PetState.Stretch: Enter(s, Anims["stretch"].Length); break;
            default: Enter(PetState.Stand, Range(2, 5)); break;
        }
    }

    public void Update(double dt, World w)
    {
        if (dt > 0.1) dt = 0.1;                         // uyku / takılma sonrası sıçrama olmasın
        T += dt;
        world = w;
        double hw = HalfWidth;
        switch (State)
        {
            case PetState.Held:
                Swing(dt);
                return;
            case PetState.Fall:
                Vy += Gravity * Scale * dt;
                X += Vx * dt; Y += Vy * dt;
                if (X < w.Left + hw) { X = w.Left + hw; Vx = Math.Abs(Vx) * 0.5; }
                if (X > w.Right - hw) { X = w.Right - hw; Vx = -Math.Abs(Vx) * 0.5; }
                if (Vx != 0) Dir = Vx > 0 ? 1 : -1;
                if (Y >= w.Floor && Vy >= 0) { Y = w.Floor; Vx = Vy = 0; Enter(PetState.Land, Anims["land"].Length); }
                return;
        }
        // yerde: zemin kaydıysa (görev çubuğu taşındı) düşer ya da yeni yüksekliğe oturur
        if (Y < w.Floor - 2) { Vx = Vy = 0; Enter(PetState.Fall, 0); return; }
        Y = w.Floor;
        if (X < w.Left + hw) X = w.Left + hw;
        if (X > w.Right - hw) X = w.Right - hw;

        if (State == PetState.Walk || State == PetState.Run)
        {
            X += Dir * Anims[Anim].Speed * Scale * dt;
            if (X <= w.Left + hw || X >= w.Right - hw) Dir = -Dir;   // duvar: geri döner (tırmanma sonraki aşamada)
        }
        if (State == PetState.Sleep && forcedSleep) return;
        bool oneShot = State == PetState.Stretch || State == PetState.Purr || State == PetState.Land;
        if (oneShot ? T >= Anims[Anim].Length : T >= Dur)
        {
            if (State == PetState.Purr) Start(PetState.Sit);
            else if (State == PetState.Land) Start(PetState.Stand);
            else Next();
        }
    }

    // Sarkaç: tutma noktası hızına göre hedef açı, yay ve sönüm
    void Swing(double dt)
    {
        double target = Math.Max(-0.7, Math.Min(0.7, holdVx / Scale * 0.0012));
        AngVel += ((target - Angle) * 60 - AngVel * 7) * dt;
        Angle += AngVel * dt;
    }

    // ---- Kullanıcı ----

    public void Grab(double x, double y)
    {
        forcedSleep = false;
        Enter(PetState.Held, 0);
        X = lastHx = x; Y = lastHy = y;
        holdVx = holdVy = 0; Angle = 0; AngVel = 0;
    }

    public void Drag(double x, double y, double dt)
    {
        if (State != PetState.Held || dt <= 0) return;
        double vx = (x - lastHx) / dt, vy = (y - lastHy) / dt;
        holdVx = holdVx * 0.6 + vx * 0.4; holdVy = holdVy * 0.6 + vy * 0.4;
        X = lastHx = x; Y = lastHy = y;
    }

    // Bırakınca fırlatma hızıyla düşer; ayak noktası tutma noktasının altındadır
    public void Release()
    {
        if (State != PetState.Held) return;
        AnimInfo h = Anims["held"];
        double max = 2500 * Scale;
        Vx = Math.Max(-max, Math.Min(max, holdVx));
        Vy = Math.Max(-max, Math.Min(max, holdVy));
        X += (48 - h.AnchorX) * Scale * Dir;
        Y += (88 - h.AnchorY) * Scale;
        Angle = AngVel = 0;
        Enter(PetState.Fall, 0);
    }

    // Sevme: yerdeyse mırlar (uyuyorsa uyanıp mırlar)
    public void Pat()
    {
        if (!OnGround) return;
        forcedSleep = false;
        Enter(PetState.Purr, 0);
    }

    // Çağırma: verilen x'in üstünden ekrana düşer
    public void Call(double x, World w)
    {
        forcedSleep = false;
        X = Math.Max(w.Left + HalfWidth, Math.Min(w.Right - HalfWidth, x));
        Y = w.Top - 10 * Scale;
        Vx = 0; Vy = 0;
        Enter(PetState.Fall, 0);
    }

    public bool Sleeping { get { return State == PetState.Sleep; } }

    public void SetSleep(bool on)
    {
        if (on) { if (OnGround) { forcedSleep = true; Enter(PetState.Sleep, double.MaxValue); } }
        else if (State == PetState.Sleep) { forcedSleep = false; Start(PetState.Stretch); }
    }
}
