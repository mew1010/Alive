// Canlının aklı ve fiziği: durum makinesi, yerçekimi, zeminler. Windows'a bağlı değildir (testler Mono ile de çalışır).
// Konum, o anki animasyonun anchor noktasıdır (fiziksel piksel): yerde ayaklar, tutulurken ense (imleç).

using System;
using System.Collections.Generic;

class AnimInfo
{
    public int Row, Frames, Fps;
    public bool Loop;
    public double Speed;                                // hareket ederken mantıksal px/sn
    public double AnchorX = 48, AnchorY = 88;           // hücrede konumun denk geldiği nokta (varsayılan: ayaklar)
    public double HitX = 48, HitY = 88;                 // ekrana dokunan animasyonda pençenin değdiği nokta
    public double Length { get { return (double)Frames / Fps; } }
}

// Üstünde yürünebilen yatay kenar: bir pencerenin görünen üst kenarı. Id pencereyi tanır (0 = görev çubuğu)
class Ledge
{
    public double X1, X2, Y;
    public long Id;
    public Ledge(long id, double x1, double x2, double y) { Id = id; X1 = x1; X2 = x2; Y = y; }
}

// Çalışma alanı: alt kenar görev çubuğunun üstü (zemin), yanlar ve üst kenar sınır; Ledges pencere üstleri
class World
{
    public double Left, Right, Top, Floor;
    public List<Ledge> Ledges = new List<Ledge>();
    public World(double left, double top, double right, double floor) { Left = left; Top = top; Right = right; Floor = floor; }
}

enum PetState { Stand, Walk, Run, Sit, Groom, Stretch, Sleep, Purr, Watch, Peek, Pounce, Knead, Yawn, TailChase, Scratch, Held, Fall, Jump, Land }

class Pet
{
    public const double Gravity = 2600;                 // mantıksal px/sn²
    const double FeetX = 48, FeetY = 88;
    public readonly Dictionary<string, AnimInfo> Anims;
    readonly Random rnd;

    public double X, Y, Vx, Vy;
    public int Dir = 1;                                 // 1 sağa bakar, -1 sola
    public PetState State = PetState.Fall;
    public double T, Dur;                               // durumdaki süre, planlanan süre (sn)
    public double Scale = 1;                            // fiziksel px / mantıksal px
    public double Activity = 2;                         // 1.3 sakin, 2 normal, 3.2 yaramaz
    public bool Drowsy;                                 // gece ya da kullanıcı uzun süredir boşta: daha çok uyur
    public bool CanUseWindows = true;
    public bool CanInteract = true;                     // ekranla oynar: cama çizik atar, pati izi bırakır
    public Action<string, double, double> Mark;         // ekrana iz: "scratch" ya da "paw", konum (fiziksel px)
    public string Sound;                                // çalınacak ses (meow, purr, chirp, scratch, tap); ana program okuyup boşaltır
    public const double Home = 0.7;                     // görev çubuğunda çoğunlukla sağdaki %30'da (tepsi simgelerinin yanı) dolaşır
    public double Angle, AngVel;                        // tutulurken sallanma (radyan, saat yönü +) ve açısal hız
    public double Limb;                                 // tutulurken bacak ve kuyruğun gövdeye göre sapması (radyan, saat yönü +)
    double limbW, limbV;                                // bacakların dünyaya göre açısı ve hızı (yay-sönüm)
    public long On;                                     // üstünde durduğu kenar (0 = görev çubuğu)
    double onX1;                                        // o kenarın son görülen sol ucu: pencere taşınınca kedi de taşınır
    double holdVx, holdVy, lastHx, lastHy;
    double comX, comY, comPx, comPy, handX, handY;      // sarkaç: kütle merkezinin şimdiki ve önceki konumu, son adımdaki el
    bool forcedSleep;
    World world;
    double goal = double.NaN;                           // yürüyüşün hedef x'i (NaN: serbest dolaşma)
    PetState then;                                      // hedefe varınca başlanacak durum
    bool chase;                                         // hedef imleçle birlikte kayar
    double pounceX;                                     // pusudan sonra sıçranacak x
    int spinDir;                                        // kuyruk kovalarken başlangıç yönü
    bool marked;                                        // bu çizik hareketinde iz bırakıldı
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
            if (State == PetState.Held)                 // kareler sapmaya göre dizili: ortadaki dik sarkar
            {
                int m = a.Frames / 2;
                return m + (int)Math.Round(Math.Max(-1, Math.Min(1, Limb * Dir / LimbMax)) * m);
            }
            int n = (int)(T * a.Fps);
            return a.Loop ? n % a.Frames : Math.Min(n, a.Frames - 1);
        }
    }

    double S { get { return Scale; } }
    double HalfWidth { get { return 34 * S; } }        // kabaca gövdenin yarı eni
    public bool OnGround { get { return State < PetState.Held || State == PetState.Land; } }

    void Enter(PetState s, double dur) { State = s; T = 0; Dur = dur; goal = double.NaN; chase = false; }
    double Range(double a, double b) { return a + rnd.NextDouble() * (b - a); }

    // Konumu bir animasyonun anchor noktasından ötekine taşır (ör. enseden ayaklara)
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
            case PetState.Knead:
            case PetState.Yawn:
                add(PetState.Groom, 18); add(PetState.Sleep, 14 * sleepW); add(PetState.Stand, 25); add(PetState.Walk, 30 * act);
                if (State != PetState.Knead) add(PetState.Knead, Drowsy ? 16 : 8);
                if (State != PetState.Yawn) add(PetState.Yawn, Drowsy ? 14 : 5);
                if (CanInteract) add(PetState.Scratch, 2.5 * act);
                break;
            case PetState.Sleep:
                add(PetState.Stretch, 50); add(PetState.Yawn, 35); add(PetState.Sit, 15);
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
                add(PetState.Pounce, 3 * act); add(PetState.TailChase, 2 * (act - 1) * (act - 1));   // hayali avına pusu, yaramazsa kuyruk kovalama
                if (CanInteract) add(PetState.Scratch, 1.5 * act);
                break;
        }
        if (rnd.NextDouble() < 0.03) Sound = "meow";    // ara sıra kendiliğinden miyavlar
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
                    // görev çubuğunda bir hedefe gider: çoğunlukla sağdaki %30'a, ara sıra herhangi bir yere
                    double span = world.Right - world.Left, a = world.Left + HalfWidth, b = world.Right - HalfWidth;
                    double home = world.Left + Home * span;
                    double x = rnd.NextDouble() < (X < home ? 0.85 : 0.8) ? Range(home, b) : Range(a, b);
                    x = Math.Max(a, Math.Min(b, x));
                    if (Math.Abs(x - X) > 30 * S)
                    {
                        GoTo(x, s == PetState.Run, rnd.NextDouble() < 0.5 ? PetState.Sit : PetState.Stand);
                        if (s == PetState.Run) Dur = Range(1, 2.5);
                        break;
                    }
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
            case PetState.Yawn: Enter(s, Anims["yawn"].Length); break;
            case PetState.Pounce: Enter(s, Anims["pounce"].Length); pounceX = X + Dir * Range(90, 170) * S; break;
            case PetState.TailChase: spinDir = Dir; Enter(s, Range(1.5, 3.5)); break;
            case PetState.Scratch: marked = false; Enter(s, Anims["scratch"].Length); break;
            case PetState.Knead: Enter(s, Range(3, 7)); Sound = "purr"; break;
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
                Dir = -Dir;
            }
        }
        if (State == PetState.Sleep && forcedSleep) return;
        // kuyruk kovalarken yarım turda bir yön değişir: yandan bakınca dönüyormuş gibi
        if (State == PetState.TailChase) Dir = ((int)(T / 0.33)) % 2 == 0 ? spinDir : -spinDir;
        if (State == PetState.Scratch && !marked && T >= Anims["scratch"].Length * 0.5)   // pençe ekrana değdi
        {
            marked = true;
            AnimInfo sa = Anims["scratch"];
            string kind = rnd.NextDouble() < 0.7 ? "scratch" : "paw";
            Sound = kind == "scratch" ? "scratch" : "tap";
            if (Mark != null) Mark(kind, X + Dir * (sa.HitX - FeetX) * S, Y + (sa.HitY - FeetY) * S);
        }
        bool oneShot = State == PetState.Stretch || State == PetState.Purr || State == PetState.Land || State == PetState.Yawn || State == PetState.Pounce || State == PetState.Scratch;
        if (oneShot ? T >= Anims[Anim].Length : T >= Dur)
        {
            if (State == PetState.Peek) { if (rnd.NextDouble() < 0.5) Drop(); else { Dir = -Dir; Enter(PetState.Walk, Range(3, 9)); } }
            else if (State == PetState.Pounce)              // av üstüne sıçrar (pencere kenarındaysa kenarın üstünde kalır)
            {
                double tx = Math.Max(x1 + hw * 0.5, Math.Min(x2 - hw * 0.5, pounceX));
                if (Math.Abs(tx - X) < 20 * S) Start(PetState.Stand); else Leap(tx, Y);
            }
            else if (State == PetState.TailChase) { Dir = spinDir; Start(PetState.Sit); }   // başı dönmüş, oturur
            else if (State == PetState.Purr || State == PetState.Scratch) Start(PetState.Sit);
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
        if (State == PetState.Sleep || State == PetState.Stretch || State == PetState.Purr || State == PetState.Land || State == PetState.Peek
            || State == PetState.Pounce || State == PetState.Yawn || State == PetState.TailChase || State == PetState.Scratch) return;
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
            // imleç zemin hizasında, yakında ve yavaşsa ona pusu kurar
            else if (level && Math.Abs(dx) > 70 * S && Math.Abs(dx) < 260 * S && curSpeed < 300 * S && rnd.NextDouble() < dt * 0.35 * (Activity - 1))
            {
                Dir = dx > 0 ? 1 : -1;
                Start(PetState.Pounce);
                pounceX = curX;
                cursorCool = Range(4, 9);
            }
        }
        else if ((State == PetState.Stand || State == PetState.Sit || State == PetState.Groom) && dist < 260 * S && curSpeed < 400 * S && rnd.NextDouble() < dt * 1.5)
        {
            Dir = dx > 0 ? 1 : -1;
            Start(PetState.Watch);
            if (rnd.NextDouble() < 0.3) Sound = "chirp";   // imlece cıvıldar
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

    // Sarkaç: kedi enseden asılı bir kütle. Kütle merkezi Verlet ile yerçekimine ve hava/eklem sönümüne göre ilerler,
    // sonra elden sabit uzaklığa çekilir; el hızlanınca gövde geride kalır, el durunca birkaç kez gidip gelir.
    // Kedi boyuna göre gerçek yerçekimi (≈64 mantıksal px ≈ 45 cm) ve kol boyu: salınım ≈ 1.1 sn. Kedi gövdesini
    // gergin tutar ve tutan el de salınımı yutar; bu yüzden sönüm güçlüdür, el durunca bir iki kez gidip gelir.
    // Bacaklar ve kuyruk gevşek sarkar: yerçekimine doğru dönmeye çalışırlar, gövdenin hareketini gecikmeyle izlerler.
    const double SwingG = 1400, SwingL = 42, SwingDamp = 4.5, SwingMax = 0.7;
    const double LimbHang = 0.6, LimbW = 7, LimbZeta = 0.3, LimbMax = 0.5;
    void Swing(double dt)
    {
        int n = Math.Max(1, (int)Math.Ceiling(dt / 0.004));
        double h = dt / n, g = SwingG * S, L = SwingL * S, before = Angle;
        for (int k = 1; k <= n; k++)
        {
            double hx = handX + (X - handX) * k / n, hy = handY + (Y - handY) * k / n;   // el adımlar boyunca düzgün ilerler
            double vx = (comX - comPx) * (1 - SwingDamp * h), vy = (comY - comPy) * (1 - SwingDamp * h);
            comPx = comX; comPy = comY;
            comX += vx; comY += vy + g * h * h;
            double dx = comX - hx, dy = comY - hy, d = Math.Sqrt(dx * dx + dy * dy);
            if (d < 1e-6) { dx = 0; dy = 1; d = 1; }
            double a = Math.Atan2(-dx, dy);
            if (Math.Abs(a) > SwingMax)                 // gövde ele fazla kalkmaz: sınırda hızı kesilir
            {
                a = Math.Sign(a) * SwingMax;
                comX = hx - Math.Sin(a) * L; comY = hy + Math.Cos(a) * L;
                comPx = comX; comPy = comY;
            }
            else { comX = hx + dx / d * L; comY = hy + dy / d * L; }
            Angle = a;
            double target = Angle * (1 - LimbHang);     // gövdeyle dünya dikeyi arasında
            limbV += (LimbW * LimbW * (target - limbW) - 2 * LimbZeta * LimbW * limbV) * h;
            limbW += limbV * h;
        }
        Limb = limbW - Angle;
        handX = X; handY = Y;
        AngVel = dt > 0 ? (Angle - before) / dt : 0;
    }

    // ---- Kullanıcı ----

    public void Grab(double x, double y)
    {
        forcedSleep = false;
        Enter(PetState.Held, 0);
        X = lastHx = handX = x; Y = lastHy = handY = y;
        holdVx = holdVy = 0; Angle = 0; AngVel = 0; Limb = limbW = limbV = 0;
        Sound = "meow";                                 // kaldırılınca miyavlar
        comX = comPx = x; comY = comPy = y + SwingL * S;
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
        Angle = AngVel = Limb = 0;
        On = -1;
        Enter(PetState.Fall, 0);
    }

    // Sevme: yerdeyse mırlar (uyuyorsa uyanıp mırlar)
    public void Pat()
    {
        if (!OnGround) return;
        forcedSleep = false;
        Enter(PetState.Purr, 0);
        Sound = "purr";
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
