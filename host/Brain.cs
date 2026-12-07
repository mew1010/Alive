// Canlının aklı ve fiziği: durum makinesi, yerçekimi, zeminler. Windows'a bağlı değildir (testler Mono ile de çalışır).
// Konum, o anki animasyonun anchor noktasıdır (fiziksel piksel): yerde ayaklar, duvarda duvara değen yan,
// tavanda patiler, tutulurken ense (imleç).

using System;
using System.Collections.Generic;

class AnimInfo
{
    public int Row, Frames, Fps;
    public bool Loop;
    public double Speed;                                // hareket ederken mantıksal px/sn
    public double AnchorX = 48, AnchorY = 88;           // hücrede konumun denk geldiği nokta (varsayılan: ayaklar)
    public double Length { get { return (double)Frames / Fps; } }
}

// Üstünde yürünebilen yatay kenar: bir pencerenin görünen üst kenarı. Id pencereyi tanır (0 = görev çubuğu)
class Ledge
{
    public double X1, X2, Y;
    public long Id;
    public Ledge(long id, double x1, double x2, double y) { Id = id; X1 = x1; X2 = x2; Y = y; }
}

// Çalışma alanı: alt kenar görev çubuğunun üstü (zemin), yanlar duvar, üst kenar tavan; Ledges pencere üstleri
class World
{
    public double Left, Right, Top, Floor;
    public List<Ledge> Ledges = new List<Ledge>();
    public World(double left, double top, double right, double floor) { Left = left; Top = top; Right = right; Floor = floor; }
}

enum PetState { Stand, Walk, Run, Sit, Groom, Stretch, Sleep, Purr, Watch, Peek, Held, Fall, Jump, Land, Climb, Cling, Hang }

class Pet
{
    public const double Gravity = 2600;                 // mantıksal px/sn²
    const double FeetX = 48, FeetY = 88;
    public readonly Dictionary<string, AnimInfo> Anims;
    readonly Random rnd;

    public double X, Y, Vx, Vy;
    public int Dir = 1;                                 // 1 sağa bakar (duvarda: sağ duvar), -1 sola
    public PetState State = PetState.Fall;
    public double T, Dur;                               // durumdaki süre, planlanan süre (sn)
    public double Scale = 1;                            // fiziksel px / mantıksal px
    public double Activity = 2;                         // 1.3 sakin, 2 normal, 3.2 yaramaz
    public bool Drowsy;                                 // gece ya da kullanıcı uzun süredir boşta: daha çok uyur
    public bool CanClimb = true, CanUseWindows = true;
    public double Angle, AngVel;                        // tutulurken sallanma (radyan)
    public long On;                                     // üstünde durduğu kenar (0 = görev çubuğu)
    double onX1;                                        // o kenarın son görülen sol ucu: pencere taşınınca kedi de taşınır
    double holdVx, holdVy, lastHx, lastHy;
    bool forcedSleep;
    World world;
    double goal = double.NaN;                           // yürüyüşün hedef x'i (NaN: serbest dolaşma)
    PetState then;                                      // hedefe varınca başlanacak durum
    bool chase;                                         // hedef imleçle birlikte kayar
    double curX, curY, curSpeed, lastCurX = double.NaN, lastCurY, cursorCool;   // imleç ve tepki bekleme süresi

    public Pet(Dictionary<string, AnimInfo> anims, int seed)
    {
        Anims = anims;
        rnd = new Random(seed);
    }

    public string Anim { get { return State == PetState.Fall && Vy < 0 ? "jump" : State.ToString().ToLowerInvariant(); } }

    public int Frame
    {
        get
        {
            AnimInfo a = Anims[Anim];
            int n = (int)(T * a.Fps);
            return a.Loop ? n % a.Frames : Math.Min(n, a.Frames - 1);
        }
    }

    double S { get { return Scale; } }
    double HalfWidth { get { return 34 * S; } }        // kabaca gövdenin yarı eni
    public bool OnGround { get { return State < PetState.Held || State == PetState.Land; } }
    bool OnWall { get { return State == PetState.Climb || State == PetState.Cling; } }

    void Enter(PetState s, double dur) { State = s; T = 0; Dur = dur; goal = double.NaN; chase = false; }
    double Range(double a, double b) { return a + rnd.NextDouble() * (b - a); }

    // Konumu bir animasyonun anchor noktasından ötekine taşır (ör. duvardaki yandan ayaklara)
    void Reanchor(string from, string to)
    {
        AnimInfo a = Anims[from], b = Anims[to];
        X += (b.AnchorX - a.AnchorX) * S * Dir;
        Y += (b.AnchorY - a.AnchorY) * S;
    }

    // Kenar listesinde x'i taşıyan, y'ye yakın kenar
    static Ledge Find(World w, long id, double x)
    {
        foreach (Ledge l in w.Ledges) if (l.Id == id && x >= l.X1 && x <= l.X2) return l;
        return null;
    }

    // Sıradaki davranış: ağırlıklı rastgele seçim
    void Next()
    {
        double sleepW = Drowsy ? 3 : 0.6, act = Activity, jumpW = CanUseWindows && JumpTarget() != null ? 12 * act : 0;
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
            case PetState.Watch:
                add(PetState.Sit, 40); add(PetState.Stand, 20); add(PetState.Groom, 10); add(PetState.Walk, 25 * act);
                break;
            case PetState.Groom:
                add(PetState.Sit, 50); add(PetState.Stand, 25); add(PetState.Walk, 25 * act);
                break;
            case PetState.Walk:
            case PetState.Run:
                add(PetState.Stand, 30); add(PetState.Sit, 30); add(PetState.Walk, 18 * act); add(PetState.Run, 4 * act * act); add(PetState.Jump, jumpW);
                break;
            default:
                add(PetState.Walk, 40 * act); add(PetState.Sit, 25); add(PetState.Groom, 8); add(PetState.Stretch, 6);
                add(PetState.Run, 5 * act * act); add(PetState.Stand, 10); add(PetState.Jump, jumpW);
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
                Dir = rnd.NextDouble() < 0.5 ? 1 : -1;
                if (world != null && On == 0)
                {
                    double u = (X - world.Left) / Math.Max(1, world.Right - world.Left);
                    if (u < 0.1) Dir = 1; else if (u > 0.9) Dir = -1;
                }
                Enter(s, s == PetState.Run ? Range(1, 2.5) : Range(3, 9));
                break;
            case PetState.Sit: Enter(s, Range(5, 15) / Activity); break;
            case PetState.Groom: Enter(s, Range(3, 6) / Math.Sqrt(Activity)); break;
            case PetState.Sleep:
                // yerdeyse çoğunlukla önce yakın köşeye yürür, orada kıvrılır
                if (world != null && On == 0)
                {
                    double corner = X - world.Left < world.Right - X ? world.Left + HalfWidth + 4 * S : world.Right - HalfWidth - 4 * S;
                    if (Math.Abs(X - corner) > 8 * S && rnd.NextDouble() < 0.6) { GoTo(corner, false, PetState.Sleep); break; }
                }
                Enter(s, Range(30, 120) * (Drowsy ? 2 : 1) / Activity);
                break;
            case PetState.Watch: Enter(s, Range(2, 5)); break;
            case PetState.Stretch: Enter(s, Anims["stretch"].Length); break;
            case PetState.Jump:
                Ledge l = JumpTarget();
                if (l == null) { Enter(PetState.Stand, 1); break; }
                Leap(Math.Max(l.X1 + HalfWidth, Math.Min(l.X2 - HalfWidth, X + Range(-150, 150) * S)), l.Y);
                break;
            default: Enter(PetState.Stand, Range(2, 5) / Activity); break;
        }
    }

    // Erişilebilen, üstünde yer olan rastgele bir pencere kenarı (yukarıda ya da aşağıda)
    Ledge JumpTarget()
    {
        if (world == null) return null;
        var near = new List<Ledge>();
        foreach (Ledge l in world.Ledges)
        {
            if (l.Id == On || l.X2 - l.X1 < HalfWidth * 3) continue;
            double dy = l.Y - Y, dx = Math.Max(0, Math.Max(l.X1 + HalfWidth - X, X - (l.X2 - HalfWidth)));
            if (dy > -420 * S && dy < -50 * S && dx < 320 * S) near.Add(l);
        }
        return near.Count == 0 ? null : near[rnd.Next(near.Count)];
    }

    // Hedefe varan atış: tepe noktası ikisinin üstünde 40 px
    void Leap(double tx, double ty)
    {
        double g = Gravity * S, apex = Math.Min(Y, ty) - 40 * S;
        Vy = -Math.Sqrt(2 * g * (Y - apex));
        double t = -Vy / g + Math.Sqrt(2 * (ty - apex) / g);
        Vx = (tx - X) / t;
        Dir = Vx >= 0 ? 1 : -1;
        On = -1;
        Enter(PetState.Fall, 0);
    }

    public void Update(double dt, World w)
    {
        if (dt > 0.1) dt = 0.1;                         // uyku / takılma sonrası sıçrama olmasın
        T += dt;
        world = w;
        double hw = HalfWidth;
        switch (State)
        {
            case PetState.Held: Swing(dt); return;
            case PetState.Fall: Fly(dt, w); return;
            case PetState.Climb:
            case PetState.Cling: Wall(dt, w); return;
            case PetState.Hang: Ceiling(dt, w); return;
        }
        // yerde: görev çubuğu ya da pencere kenarı
        double x1 = w.Left + hw, x2 = w.Right - hw, y = w.Floor;
        if (On != 0)
        {
            Ledge l = Find(w, On, X);
            if (l == null || !CanUseWindows) { Drop(); return; }   // pencere kapandı, küçüldü ya da örtüldü
            X += l.X1 - onX1; onX1 = l.X1;              // pencere sürüklenirse kedi de gider
            y = l.Y; x1 = Math.Max(x1, l.X1); x2 = Math.Min(x2, l.X2);
        }
        if (Y < y - 2 && On == 0) { Drop(); return; }   // görev çubuğu alçaldı
        Y = y;
        if (On == 0) X = Math.Max(x1, Math.Min(x2, X));

        React(dt);
        if (State == PetState.Walk || State == PetState.Run)
        {
            if (!double.IsNaN(goal))
            {
                if (chase) goal = Math.Max(x1, Math.Min(x2, curX));
                if (Math.Abs(goal - X) > 1) Dir = goal > X ? 1 : -1;
            }
            X += Dir * Anims[Anim].Speed * S * dt;
            if (!double.IsNaN(goal) && (Dir > 0 ? X >= goal : X <= goal)) { X = goal; Start(then); return; }
            if (On != 0 && (X < x1 || X > x2))
            {
                X = Math.Max(x1, Math.Min(x2, X));
                double r = rnd.NextDouble();
                if (r < 0.4) Enter(PetState.Peek, Range(2, 4));   // kenardan aşağı bakar
                else if (r < 0.75) Dir = -Dir;          // döner
                else { Drop(); return; }                // ya da aşağı atlar
            }
            else if (X <= w.Left + hw || X >= w.Right - hw)
            {
                X = Math.Max(w.Left + hw, Math.Min(w.Right - hw, X));
                if (CanClimb && On == 0 && rnd.NextDouble() < Math.Min(0.9, 0.3 * Activity)) { StartClimb(w); return; }
                Dir = -Dir;
            }
        }
        if (State == PetState.Sleep && forcedSleep) return;
        bool oneShot = State == PetState.Stretch || State == PetState.Purr || State == PetState.Land;
        if (oneShot ? T >= Anims[Anim].Length : T >= Dur)
        {
            if (State == PetState.Peek) { if (rnd.NextDouble() < 0.5) Drop(); else { Dir = -Dir; Enter(PetState.Walk, Range(3, 9)); } }
            else if (State == PetState.Purr) Start(PetState.Sit);
            else if (State == PetState.Land) Start(PetState.Stand);
            else Next();
        }
    }

    // Bir x'e yürür ya da koşar, varınca verilen duruma geçer
    void GoTo(double x, bool run, PetState next)
    {
        Enter(run ? PetState.Run : PetState.Walk, run ? 3 : 30);
        goal = x; then = next;
        Dir = x > X ? 1 : -1;
    }

    // İmlece tepki: yakında durursa döner ve bakar; zemin hizasında hızla geçerse (hareketliliğe göre) kovalar
    void React(double dt)
    {
        cursorCool -= dt;
        if (double.IsNaN(lastCurX) || cursorCool > 0 || chase || forcedSleep) return;
        if (State == PetState.Sleep || State == PetState.Stretch || State == PetState.Purr || State == PetState.Land || State == PetState.Peek) return;
        double dx = curX - X, dy = curY - (Y - 50 * S), dist = Math.Sqrt(dx * dx + dy * dy);
        bool level = curY > Y - 300 * S && curY < Y + 40 * S;
        if (curSpeed > 1500 * S && level && Math.Abs(dx) > 60 * S && Math.Abs(dx) < 700 * S && rnd.NextDouble() < 0.12 * (Activity - 1))
        {
            cursorCool = 8;
            GoTo(curX, true, PetState.Watch);
            chase = true;
            return;
        }
        if (State == PetState.Watch)
        {
            if (Math.Abs(dx) > 4 * S) Dir = dx > 0 ? 1 : -1;
            if (dist > 450 * S) Start(PetState.Sit);
        }
        else if ((State == PetState.Stand || State == PetState.Sit || State == PetState.Groom) && dist < 260 * S && curSpeed < 400 * S && rnd.NextDouble() < dt * 1.5)
        {
            Dir = dx > 0 ? 1 : -1;
            Start(PetState.Watch);
            cursorCool = Range(3, 8);
        }
    }

    void Drop()
    {
        On = -1; Vx = 0; Vy = 0;
        Enter(PetState.Fall, 0);
    }

    // Düşüş ve sıçrama: inerken geçtiği ilk kenara (ya da zemine) konar
    void Fly(double dt, World w)
    {
        double hw = HalfWidth, prevY = Y;
        Vy += Gravity * S * dt;
        X += Vx * dt; Y += Vy * dt;
        if (X < w.Left + hw) { X = w.Left + hw; Vx = Math.Abs(Vx) * 0.5; }
        if (X > w.Right - hw) { X = w.Right - hw; Vx = -Math.Abs(Vx) * 0.5; }
        if (Y < w.Top) { Y = w.Top; Vy = Math.Abs(Vy) * 0.3; }
        if (Vx != 0) Dir = Vx > 0 ? 1 : -1;
        if (Vy < 0) return;
        if (CanUseWindows)
            foreach (Ledge l in w.Ledges)
                if (prevY <= l.Y && Y >= l.Y && X >= l.X1 + hw * 0.5 && X <= l.X2 - hw * 0.5) { Settle(l.Id, l.Y, l.X1); return; }
        if (Y >= w.Floor) Settle(0, w.Floor, 0);
    }

    void Settle(long id, double y, double x1)
    {
        On = id; onX1 = x1; Y = y; Vx = Vy = 0;
        Enter(PetState.Land, Anims["land"].Length);
    }

    // ---- Duvar ve tavan ----

    void StartClimb(World w)
    {
        Dir = X > (w.Left + w.Right) / 2 ? 1 : -1;      // yüzü duvara dönük
        Reanchor("stand", "climb");
        X = Dir > 0 ? w.Right : w.Left;
        Enter(PetState.Climb, Range(3, 8));
    }

    void Wall(double dt, World w)
    {
        X = Dir > 0 ? w.Right : w.Left;
        if (State == PetState.Climb)
        {
            Y -= Anims["climb"].Speed * S * dt;
            if (Y - 46 * S <= w.Top) { ToCeiling(w); return; }   // başı tavana değdi
            if (T >= Dur) Enter(PetState.Cling, Range(1, 4));
        }
        else if (T >= Dur)
        {
            if (rnd.NextDouble() < 0.8) Enter(PetState.Climb, Range(3, 8));
            else LeapOff(320);
        }
    }

    // Duvardan ters yöne atlar
    void LeapOff(double speed)
    {
        Reanchor(Anim, "stand");
        Dir = -Dir;
        Vx = Dir * speed * S; Vy = -260 * S;
        On = -1;
        Enter(PetState.Fall, 0);
    }

    void ToCeiling(World w)
    {
        if (!CanClimb) { LeapOff(320); return; }
        X -= Dir * 34 * S;                              // duvardan biraz uzakta tutunur
        Y = w.Top;
        Dir = -Dir;
        Enter(PetState.Hang, Range(2, 8));
    }

    void Ceiling(double dt, World w)
    {
        Y = w.Top;
        X += Dir * Anims["hang"].Speed * S * dt;
        if (T >= Dur || X < w.Left + HalfWidth || X > w.Right - HalfWidth)
        {
            X = Math.Max(w.Left + HalfWidth, Math.Min(w.Right - HalfWidth, X));
            Reanchor("hang", "stand");
            Drop();
        }
    }

    // Sarkaç: tutma noktası hızına göre hedef açı, yay ve sönüm
    void Swing(double dt)
    {
        double target = Math.Max(-0.6, Math.Min(0.6, holdVx / S * 0.0012));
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

    // Bırakınca fırlatma hızıyla düşer
    public void Release()
    {
        if (State != PetState.Held) return;
        double max = 2500 * S;
        Vx = Math.Max(-max, Math.Min(max, holdVx));
        Vy = Math.Max(-max, Math.Min(max, holdVy));
        Reanchor("held", "stand");
        Angle = AngVel = 0;
        On = -1;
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
        Y = w.Top - 10 * S;
        Drop();
    }

    // İmlecin konumu (fiziksel px); her karede çağrılır
    public void See(double x, double y, double dt)
    {
        if (!double.IsNaN(lastCurX) && dt > 0)
        {
            double dx = x - lastCurX, dy = y - lastCurY;
            curSpeed = curSpeed * 0.5 + Math.Sqrt(dx * dx + dy * dy) / dt * 0.5;
        }
        lastCurX = curX = x; lastCurY = curY = y;
    }

    public bool Sleeping { get { return State == PetState.Sleep; } }

    public void SetSleep(bool on)
    {
        if (on) { if (OnGround) { forcedSleep = true; Enter(PetState.Sleep, double.MaxValue); } }
        else if (State == PetState.Sleep) { forcedSleep = false; Start(PetState.Stretch); }
    }
}
