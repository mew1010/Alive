// Tarçın: yandan görünüşlü kedi; cinsleri aşağıda. Tek bir iskelet (omurga, üç eklemli bacaklar, baş, kuyruk) her kare için
// pozlanır ve tuvale çizilir: yumuşak siluetler, gölge ve ışık, tekir çizgileri. Yüksek çözünürlüklü sayfa bu çizimin
// kendisidir; piksel sayfa aynı çizimin küçültülüp gölge tonlu bir palete oturtulmuş hâlidir.
// Koordinatlar 96×96 mantıksal hücrededir, kedi sağa bakar, zemin y=88.

// Cinsler: her biri ayrı sprite sayfası olarak üretilir (pets/cat/<ad>.png, yavrusu <ad>-kitten.png). Ayar sayfasında bu sırayla,
// Türkiye'deki yaygınlığa göre dizilir; varsayılan Maine Coon (host/Alive.cs), ayarlı cins yoksa ilki. Her cinsin vücut ölçüleri (BREED), tüy uzunluğu ve deseni vardır. point: Siyam uçlarının rengi, patch: Van lekeleri.
const SHARED = { pupil: '#1d1208', white: '#ffffff', heart: '#e8475a' };
const COATS = {
  // Tekir: Türkiye'nin en yaygın kedisi; orta yapı, kısa tüy, boz-kahve zemin üstünde koyu çizgili (uskumru) tekir,
  // alında M, açık bej karın, yeşilimsi sarı göz
  tekir: Object.assign({ fur: '#8d7d65', far: '#73654f', stripe: '#2b241b', cream: '#ddd3c1', line: '#352c20', ink: '#1d1810', shadow: '45,36,22',
    eye: '#b4bf45', eyeLight: '#e2e796', eyeEdge: '#6c7a1e', nose: '#b9776e', ear: '#cf9a8c' }, SHARED),
  // British Shorthair: tıknaz, yuvarlak yüz, küçük kulak, kalın kısa kuyruk, mavi-gri peluş tüy, bakır göz
  british: Object.assign({ fur: '#8c96a4', far: '#747e8c', stripe: '#6c7684', cream: '#a3acb8', line: '#3c434d', ink: '#262b32', shadow: '30,36,50',
    eye: '#e8902a', eyeLight: '#f8c878', eyeEdge: '#a85a14', nose: '#6a7280', ear: '#a38f98' }, SHARED),
  // Scottish Fold: öne ve aşağı katlanmış küçük kulaklar (yuvarlak kafatası açıkta kalır), yuvarlak baş, iri yuvarlak göz,
  // tombul gövde, kalın kuyruk; gümüş tekir, ela göz
  scottish: Object.assign({ fur: '#b7bcc2', far: '#999fa6', stripe: '#3c4148', cream: '#e6e8ea', line: '#3a3e44', ink: '#22252a', shadow: '30,34,44',
    eye: '#b3b444', eyeLight: '#e2e294', eyeEdge: '#6f721c', nose: '#c98a8f', ear: '#d9a3a3' }, SHARED),
  // İran (Persian): basık yüz (alın, burun ve çene dikey hatta; burun gözlerin arasında), iri yuvarlak göz, küçük yuvarlak
  // uçlu alçak kulak, çok uzun gür tüy ve yaka, kısa kalın bacak, kısa gür kuyruk; krem, bakır göz
  persian: Object.assign({ fur: '#f1dcb6', far: '#d9c29c', stripe: '#d2b183', cream: '#fbf1e0', line: '#8a6d4a', ink: '#4a3826', shadow: '120,85,45',
    eye: '#d9822b', eyeLight: '#f3bf78', eyeEdge: '#9a5214', nose: '#e0a39a', ear: '#efb3a8' }, SHARED),
  // Maine Coon: iri, uzun gür tüy, yaka, kulak ucunda püskül, gür kuyruk; kahverengi tekir
  mainecoon: Object.assign({ fur: '#9b7b58', far: '#7f6346', stripe: '#3f2c1d', cream: '#eee2cf', line: '#3a2818', ink: '#22160c', shadow: '55,32,14',
    eye: '#d6b442', eyeLight: '#f1e294', eyeEdge: '#8a7020', nose: '#c47c72', ear: '#d9a092' }, SHARED),
  // Ragdoll: iri, yarı uzun tüy; koyu uçlar ama beyaz çene, ön patilerde beyaz eldiven, arka bacakta topuğun üstüne
  // kadar beyaz çizme, beyaz karın (mitted); mavi göz
  ragdoll: Object.assign({ fur: '#efe5d3', far: '#d6c8b0', stripe: '#5a4234', cream: '#fdfbf6', point: '#5b4536', line: '#5a4234', ink: '#2a1c14', shadow: '95,70,45',
    eye: '#4f8fdc', eyeLight: '#bcdaf8', eyeEdge: '#2a5aa0', nose: '#6e5248', ear: '#8a6a5c' }, SHARED),
  // Van: beyaz, yarı uzun tüy; başta kızıl lekeler, halkalı kızıl kuyruk, kehribar göz
  van: Object.assign({ fur: '#f6f3ee', far: '#ddd6cb', stripe: '#8f4119', cream: '#ffffff', patch: '#c9662b', line: '#8f8678', ink: '#4a3020', shadow: '95,80,65',
    eye: '#e2b341', eyeLight: '#f7e29b', eyeEdge: '#a0701a', nose: '#eba0a6', ear: '#f1b6b0' }, SHARED),
  // Ankara: bembeyaz, uzun ipeksi tüy, ince yapı, sorguç gibi kuyruk, mavi göz
  angora: Object.assign({ fur: '#f5f2ec', far: '#dcd5ca', stripe: '#cfc5b6', cream: '#ffffff', line: '#8f8678', ink: '#4a443c', shadow: '95,85,75',
    eye: '#7db7ea', eyeLight: '#d0e7fb', eyeEdge: '#3a70a8', nose: '#eba0a6', ear: '#f1b6b0' }, SHARED),
  // Siyam: ince uzun yapı, krem gövde, koyu yüz-kulak-bacak-kuyruk, mavi badem göz
  siamese: Object.assign({ fur: '#eee2cd', far: '#d5c4aa', stripe: '#5a3a28', cream: '#f8f1e4', point: '#4a2d21', line: '#5a3a28', ink: '#2a1810', shadow: '95,65,40',
    eye: '#5ca2e8', eyeLight: '#c6e2fb', eyeEdge: '#2a5ea0', nose: '#4e3128', ear: '#6b4a3e' }, SHARED),
  // Tuxedo (smokin): siyah sırt, beyaz göğüs-karın-ağız-pati
  tuxedo: Object.assign({ fur: '#2d2a2b', far: '#1f1d1e', stripe: '#262324', cream: '#f5f3ef', line: '#121011', ink: '#0a0909', shadow: '0,0,0',
    eye: '#bcd244', eyeLight: '#e8f2a2', eyeEdge: '#6a8a20', nose: '#e29ca2', ear: '#7a6466' }, SHARED),
  // Bengal: yatay akışlı iki tonlu rozetler (koyu kenar, kızıl iç), yüzde sürme çizgileri, küçük yuvarlak uçlu kulak,
  // kaslı gövde, açık karın, halkalı kalın kuyruk ve siyah uç; altın turuncu, yeşil göz
  bengal: Object.assign({ fur: '#d9a04e', far: '#bb8540', stripe: '#2b1a10', cream: '#f4e2c2', patch: '#a4561f', line: '#3a2414', ink: '#1e120a', shadow: '90,45,10',
    eye: '#a9c24a', eyeLight: '#dbe79a', eyeEdge: '#5f7a1e', nose: '#c0705e', ear: '#d49580' }, SHARED),
  // Sfenks: tüysüz, pembe-bej deri, belirgin kırışıklar, çok iri yarasa kulak, ince uzun bacak, kamçı kuyruk, tombul karın
  sphynx: Object.assign({ fur: '#e8baa4', far: '#cd9982', stripe: '#a6624d', cream: '#f4d6c6', line: '#784434', ink: '#46261c', shadow: '120,55,40',
    eye: '#a3d27f', eyeLight: '#dcf2c4', eyeEdge: '#4f8a3a', nose: '#d88a88', ear: '#eb978b' }, SHARED),
  // Rus mavisi: gümüş uçlu (parlak) mavi-gri peluş kısa tüy, ince uzun yapı, iri kulak, düz profil, canlı zümrüt göz
  russian: Object.assign({ fur: '#7d8fa4', far: '#66778b', stripe: '#58697c', cream: '#c6d5e3', line: '#323d4a', ink: '#1d252e', shadow: '25,32,45',
    eye: '#4ec848', eyeLight: '#b9f2a8', eyeEdge: '#277a25', nose: '#5c6876', ear: '#9b8d9c' }, SHARED),
  // Habeş (Abyssinian): çizgisiz ticked tüy (kıllar bantlı, sırtta koyulaşır), kızıl kahve; iri çanak kulak, gözde koyu
  // sürme ve çevresinde açık halka, alında silik M, siyah kuyruk ucu, ince uzun yapı; altın göz
  abyssinian: Object.assign({ fur: '#bf7a3f', far: '#a26433', stripe: '#3a2112', cream: '#e8c08c', line: '#4a2a14', ink: '#24140a', shadow: '90,42,12',
    eye: '#d2a438', eyeLight: '#eed58a', eyeEdge: '#8c6416', nose: '#c46e5c', ear: '#d99a86' }, SHARED),
};
// Cins ölçüleri: gövde/bacak kalınlığı, karın, boyun, kulak (boy, taban genişliği), kuyruk kalınlığı ve uzunluğu, baş eni/boyu,
// yanak dolgunluğu, ağız uzunluğu, tüy (short, long, none) ve gürlüğü, desen (tabby, solid, skin, point, van, tuxedo, rosette,
// ticked), yuvarlak göz, kulak püskülü, koyu kulak ucu, katlı kulak, düz profil, basık yüz, kare ağız, kamçı kuyruk, gümüş
// parlaklık, eldivenli uçlar, göz sürmesi
const BREED_BASE = { body: 1, leg: 1, belly: 1, neck: 1, ear: 1, earWide: 0, tail: 1, tailLen: 1, headW: 1, headH: 1, cheek: 1, muzzle: 0,
  fur: 'short', fluff: 0, pattern: 'tabby', roundEye: false, tufts: false, earTip: false, fold: false, straight: false, flat: false,
  squareMuzzle: false, whipTail: false, sheen: false, mitted: false, eyeliner: false };
const BREED = {
  tekir: { tail: .95 },
  sphynx: { body: .70, leg: .66, belly: 1.24, neck: .74, ear: 1.50, earWide: .28, tail: .42, tailLen: 1.05, whipTail: true, headW: .88, headH: .94, cheek: .66, muzzle: .55, fur: 'none', pattern: 'skin', roundEye: true },
  angora: { body: .84, leg: .78, belly: .92, neck: .82, ear: 1.32, tail: 1.14, tailLen: 1.12, headW: .92, cheek: .84, muzzle: .35, fur: 'long', fluff: 1.0, pattern: 'solid' },
  van: { body: 1.12, leg: 1.10, belly: 1.02, neck: 1.10, ear: 1.04, tail: 1.18, headW: 1.04, cheek: 1.06, fur: 'long', fluff: 1.1, pattern: 'van' },
  siamese: { body: .76, leg: .74, belly: .90, neck: .78, ear: 1.42, tail: .56, tailLen: 1.18, whipTail: true, headW: .88, headH: .94, cheek: .74, muzzle: 1.7, pattern: 'point', straight: true },
  british: { body: 1.22, leg: 1.18, belly: 1.06, neck: 1.18, ear: .64, tail: 1.38, tailLen: .86, headW: 1.12, headH: 1.08, cheek: 1.24, muzzle: -.9, pattern: 'solid', roundEye: true },
  mainecoon: { body: 1.14, leg: 1.14, belly: 1.0, neck: 1.14, ear: 1.32, tail: 1.24, tailLen: 1.14, headW: 1.04, cheek: 1.08, muzzle: .7, fur: 'long', fluff: 1.6, tufts: true, squareMuzzle: true },
  tuxedo: { body: .98, leg: .96, pattern: 'tuxedo' },
  scottish: { body: 1.14, leg: 1.08, belly: 1.04, neck: 1.12, tail: 1.20, headW: 1.10, headH: 1.08, cheek: 1.18, muzzle: -.8, roundEye: true, fold: true },
  persian: { body: 1.16, leg: 1.22, belly: 1.08, neck: 1.20, ear: .54, tail: 1.42, tailLen: .78, headW: 1.14, headH: 1.08, cheek: 1.30, muzzle: -2, fur: 'long', fluff: 2.2, pattern: 'solid', roundEye: true, flat: true },
  bengal: { body: .98, leg: .98, belly: .88, ear: .82, tail: 1.20, tailLen: 1.06, headW: .98, cheek: .94, muzzle: .45, pattern: 'rosette', eyeliner: true },
  ragdoll: { body: 1.18, leg: 1.14, belly: 1.05, neck: 1.14, ear: .94, tail: 1.24, tailLen: 1.04, headW: 1.08, headH: 1.04, cheek: 1.18, fur: 'long', fluff: 1.5, pattern: 'point', roundEye: true, mitted: true },
  russian: { body: .84, leg: .82, belly: .92, neck: .88, ear: 1.24, tail: .78, tailLen: 1.12, headW: .94, cheek: .86, muzzle: .5, straight: true, pattern: 'solid', sheen: true },
  abyssinian: { body: .84, leg: .80, belly: .90, neck: .84, ear: 1.36, tail: .76, tailLen: 1.12, headW: .92, cheek: .82, muzzle: .4, pattern: 'ticked', eyeliner: true, earTip: true },
};
let BR = BREED_BASE;   // drawCat o anki cinse göre ayarlar
// Yavru (1-2 aylık): aynı pozlardan türer. Gövde kısa ve tombul, bacaklar kısa, baş iri, ağız kısa, kuyruk kısa ve ince,
// tüy kabarık; gözler bebek mavisinden yetişkin rengine dönmekte (gözbebeği çevresinde yetişkin rengi). Programda
// yetişkinin KITTEN_SCALE katı boyda gösterilir; hız ve sıçrayışlar da bu ölçekle küçülür.
let KITTEN = false;
const KITTEN_SCALE = .7;
const KIT = { head: 1.28, muzzle: -1.1, tail: .72, tailLen: .62, leg: 1.1, body: 1.06, fluff: .9, sx: .84, sy: .92, lift: 1.8, eye: '#86acd2', eyeEdge: '#46699a' };
const mixHex = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('');
function kitColors(c) {
  c = Object.assign({}, c, { eyeLight: c.eye, eye: KIT.eye, eyeEdge: KIT.eyeEdge });
  if (c.point) c.point = mixHex(c.point, c.fur, .35);   // Siyam yavrusunda uçlar henüz açık
  return c;
}
// Pozu yavru oranlarına getirir: sabit nokta (ayaklar ya da animasyonun tutma noktası) çevresinde gövde kısalır ve alçalır.
// Tombul gövde zemine gömülmesin diye gövde ve baş biraz kalkar; tutulurken iri baş öne sarkar (hücreden taşmaz).
function kittenPose(f, cx, cy, held) {
  const map = v => {
    if (Array.isArray(v)) return v.map(map);
    if (!v || typeof v !== 'object') return v;
    const o = {};
    for (const k in v) o[k] = map(v[k]);
    if (typeof v.x === 'number' && typeof v.y === 'number') { o.x = cx + (v.x - cx) * KIT.sx; o.y = cy + (v.y - cy) * KIT.sy; }
    return o;
  };
  const g = map(f);
  const up = held ? 0 : KIT.lift;
  for (const k of ['hip', 'sho', 'shoJoint', 'hipJoint']) if (g[k]) g[k].y -= up;
  if (g.tail) g.tail.base.y -= up;
  if (g.head) { g.head.y += held ? 6.5 : -up; if (held) g.head.x += 1.5; }
  if (g.tail) g.tail.seg *= KIT.tailLen;
  if (g.haunch) { g.haunch.rx *= KIT.sx; g.haunch.ry *= KIT.sy; }
  if (g.arch) g.arch *= KIT.sy;
  if (held && g.paws) { g.paws.fn.x += 5; g.paws.ff.x += 5.5; g.paws.fn.y -= 1; g.paws.ff.y -= 1; }
  return g;
}
const CAT_COLORS = Object.assign({ fur: '#e8913f', far: '#c97633', stripe: '#a9531a', cream: '#f7e0bb', line: '#6e3512', ink: '#4a2812', shadow: '110,45,8',
    eye: '#c9d649', eyeLight: '#e9e98a', eyeEdge: '#7f9a24', nose: '#d98585', ear: '#e9a493' }, SHARED);   // tepsi simgesi ve varsayılan: turuncu
const LONG = () => BR.fur === 'long', TABBY = () => BR.pattern === 'tabby', SPOTS = () => BR.pattern === 'rosette';
// Bengal rozeti: koyu kenarlı, kızıl içli, gövde yönünde yatık leke; inner false ise düz koyu benek
function rosette(ctx, p, ang, c, s = 1, inner = true) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 0, 3, 2.1, 0, 0, 2 * Math.PI); ctx.fillStyle = c.stripe; ctx.globalAlpha = .85; ctx.fill(); ctx.globalAlpha = 1;
  if (inner) { ctx.beginPath(); ctx.ellipse(.2, 0, 1.7, 1.1, 0, 0, 2 * Math.PI); ctx.fillStyle = c.patch; ctx.fill(); }
  ctx.restore();
}
const fade = hex => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},0)`;
let SHADOW = CAT_COLORS.shadow;   // gölge tonu: drawCat o anki renge göre ayarlar
const GROUND = 88;

const lerp = (a, b, t) => a + (b - a) * t;
const P = (x, y) => ({ x, y });
const add = (a, b) => P(a.x + b.x, a.y + b.y), sub = (a, b) => P(a.x - b.x, a.y - b.y), mul = (a, k) => P(a.x * k, a.y * k);
const len = a => Math.hypot(a.x, a.y), norm = a => mul(a, 1 / (len(a) || 1));
const rot = (a, r) => P(a.x * Math.cos(r) - a.y * Math.sin(r), a.x * Math.sin(r) + a.y * Math.cos(r));
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

// ---- Yol yardımcıları ----

// Catmull-Rom eğrisi: noktalardan geçen yumuşak yol
function spline(ctx, pts, closed) {
  const n = pts.length, get = i => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    ctx.bezierCurveTo(p1.x + (p2.x - p0.x) / 6, p1.y + (p2.y - p0.y) / 6, p2.x - (p3.x - p1.x) / 6, p2.y - (p3.y - p1.y) / 6, p2.x, p2.y);
  }
  if (closed) ctx.closePath();
}

// İki daireyi saran, uçlara doğru incelen kapsül (hepsi aynı yönde: birleşimler nonzero kuralıyla dolar)
function capsule(ctx, a, ra, b, rb) {
  const d = len(sub(b, a)), th = Math.atan2(b.y - a.y, b.x - a.x);
  if (d < Math.abs(ra - rb) + .01) { const c = ra > rb ? a : b, r = Math.max(ra, rb); ctx.moveTo(c.x + r, c.y); ctx.arc(c.x, c.y, r, 0, 2 * Math.PI); return; }
  const al = Math.acos((ra - rb) / d);
  ctx.moveTo(a.x + Math.cos(th + al) * ra, a.y + Math.sin(th + al) * ra);
  ctx.arc(a.x, a.y, ra, th + al, th - al + 2 * Math.PI);
  ctx.arc(b.x, b.y, rb, th - al, th + al);
  ctx.closePath();
}

// Bir parçayı kenar çizgisiyle doldurur: önce biraz büyütülmüş hâli çizgi renginde, sonra kendisi (iç birleşim çizgisi kalmaz)
function solid(ctx, build, fill, c, outline = .9, except = null) {
  ctx.save();
  if (except) { ctx.beginPath(); ctx.rect(-200, -200, 500, 500); except(); ctx.clip('evenodd'); }   // bu bölgede kontur çizilmez
  // çizgi yerine altındaki parçaya düşen yumuşak temas gölgesi
  if (outline > 0) { ctx.save(); ctx.filter = 'blur(1.2px)'; ctx.beginPath(); build(1.1); ctx.fillStyle = `rgba(${SHADOW},.45)`; ctx.fill(); ctx.restore(); }
  ctx.restore();
  ctx.beginPath(); build(0); ctx.fillStyle = fill; ctx.fill();
}

// Uçlara doğru incelen tekir çizgisi (mercek biçimi)
function stripe(ctx, from, to, w, bulge, c, alpha = .62) {
  const d = sub(to, from), n = norm(P(-d.y, d.x)), m = add(mul(add(from, to), .5), mul(n, bulge));
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(m.x + n.x * w, m.y + n.y * w, to.x, to.y);
  ctx.quadraticCurveTo(m.x - n.x * w, m.y - n.y * w, from.x, from.y);
  ctx.fillStyle = c.stripe; ctx.globalAlpha = Math.min(1, alpha * 1.35); ctx.fill(); ctx.globalAlpha = 1;
}

// ---- Bacaklar: kediler parmak ucunda basar; ön bacakta dirsek geriye, arka bacakta diz ileri, topuk (hock) geriye bakar ----

// İki parçalı ters kinematik: a'dan c'ye, l1 + l2; bend +1 eklemi geriye (sola), -1 ileriye büker
function ik(a, c, l1, l2, bend) {
  let d = sub(c, a), L = len(d);
  const max = l1 + l2 - .05;
  if (L > max) { c = add(a, mul(norm(d), max)); L = max; }
  const ang = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L))));
  const base = Math.atan2(c.y - a.y, c.x - a.x) + bend * ang;
  return P(a.x + Math.cos(base) * l1, a.y + Math.sin(base) * l1);
}

// pati: {x, y, f, up}; f = 0 basıyor, 1 bükülü (adım atarken); up: patinin dönüşü
function frontLeg(sh, paw) {
  const f = paw.f || 0, up = paw.up || 0;
  const wrist = add(paw, rot(P(-1 - f * 3.8, -5.2 + f * 1.8), up));
  const elbow = ik(sh, wrist, 10.5, 10.5, 1);
  // profil: [nokta, yarı kalınlık]; kol üstü kaslı, ön kol incelir, bilek ince
  const at = (a, b, k) => add(a, mul(sub(b, a), k));
  const prof = [[sh, 7.8], [at(sh, elbow, .5), 6.2], [elbow, 4.7], [at(elbow, wrist, .4), 4.1], [wrist, 3.3], [paw, 3.2]];
  return { pts: [sh, elbow, wrist, paw], prof, toeRot: up + f * .9 };
}
function hindLeg(hip, paw) {
  const f = paw.f || 0, up = paw.up || 0;
  const hock = add(paw, rot(P(-4.2 - f * 3, -8.6 + f * 3.2), up));
  const kn = ik(hip, hock, 10.5, 9.8, -1);
  // profil: iri uyluk, dizden sonra baldır, ince topuk
  const at = (a, b, k) => add(a, mul(sub(b, a), k));
  const prof = [[hip, 10.6], [at(hip, kn, .5), 8], [kn, 5.5], [at(kn, hock, .3), 4.5], [hock, 3.1], [paw, 3.2]];
  return { pts: [hip, kn, hock, paw], prof, toeRot: up + f * .7, hind: true };
}

function drawLeg(ctx, L, near, c, except = null) {
  const toe = L.pts[3];
  const build = o => {
    // eklem yumruları olmadan, baştan uca incelen tek parça hat
    const pr = L.prof, n = pr.length, left = [], right = [];
    pr.forEach(([p, w], i) => {
      const d = norm(sub(pr[Math.min(n - 1, i + 1)][0], pr[Math.max(0, i - 1)][0])), nn = P(-d.y, d.x);
      left.push(add(p, mul(nn, w * BR.leg + o))); right.push(add(p, mul(nn, -(w * BR.leg + o))));
    });
    let loop = [...left, ...right.reverse()], area = 0;
    loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; area += p.x * q.y - q.x * p.y; });
    if (area < 0) loop = loop.reverse();             // pati elipsiyle aynı yön: birleşim delik bırakmasın
    spline(ctx, loop, true);
    if (BR.fluff >= 2) {                             // İran: üst bacak arkasında uzun tüy kümeleri
      const d0 = norm(sub(L.pts[1], L.pts[0])), back = P(-d0.y, d0.x);
      for (const k of [.35, .7]) {
        const p = add(add(mul(L.pts[0], 1 - k), mul(L.pts[1], k)), mul(back, -4.2 * BR.leg));
        ctx.moveTo(p.x + 3.2 + o, p.y); ctx.arc(p.x, p.y, 3.2 + o, 0, 2 * Math.PI);
      }
    }
    // pati: ayakkabı gibi öne uzamaz; bilekten biraz geniş, yuvarlak, parmak ucu hafif önde
    const e = add(toe, rot(P(.9, -1.5), L.toeRot));
    const pw = .5 + .5 * BR.leg;
    ctx.moveTo(e.x + 3.4 * pw + o, e.y); ctx.ellipse(e.x, e.y, 3.4 * pw + o, 2.4 * pw + o, L.toeRot, 0, 2 * Math.PI);
  };
  solid(ctx, build, near ? c.fur : c.far, c, .9, except);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  // üst bacakta ve incikte tekir halkaları
  const ring = (a, b, k, w, half) => {
    const p = add(mul(b, k), mul(a, 1 - k)), d = norm(sub(b, a)), n = P(-d.y, d.x);
    stripe(ctx, add(p, mul(n, half)), add(p, mul(n, -half)), w, 1.2, c, near ? .5 : .35);
  };
  if (TABBY()) { ring(L.pts[0], L.pts[1], .45, 1.3, 10); ring(L.pts[0], L.pts[1], .75, 1.1, 8); }
  // Siyam: dirsekten/dizden aşağısı koyulaşır; smokin: bilekten/topuktan aşağısı beyaz çorap
  const fromTo = (a, b, col, s0, s1) => { const g = ctx.createLinearGradient(a.x, a.y, b.x, b.y); g.addColorStop(s0, fade(col)); g.addColorStop(s1, col); g.addColorStop(1, col); ctx.fillStyle = g; ctx.fillRect(-50, -50, 200, 200); };
  if (SPOTS()) { const a = Math.atan2(L.pts[1].y - L.pts[0].y, L.pts[1].x - L.pts[0].x); rosette(ctx, add(mul(L.pts[0], .45), mul(L.pts[1], .55)), a, c, .75, false); rosette(ctx, add(mul(L.pts[1], .5), mul(L.pts[2], .5)), a, c, .55, false); }
  if (BR.pattern === 'point') fromTo(L.pts[0], toe, c.point, .15, .6);
  if (BR.pattern === 'tuxedo') fromTo(L.pts[1], toe, c.cream, .45, .62);
  if (BR.mitted) fromTo(L.pts[1], toe, c.cream, L.hind ? .3 : .6, L.hind ? .42 : .72);   // Ragdoll: önde eldiven, arkada topuğu aşan çizme
  if (BR.sheen && near) {
    const g = ctx.createLinearGradient(L.pts[0].x + 6, L.pts[0].y, L.pts[0].x - 6, L.pts[0].y);
    g.addColorStop(0, c.cream); g.addColorStop(1, fade(c.cream));
    ctx.globalAlpha = .28; ctx.fillStyle = g; ctx.fillRect(-50, -50, 200, 200); ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---- Gövde: omurga boyunca sırt ve karın kalınlığı değişen siluet ----

function bodyShape(f) {
  const d = norm(sub(f.sho, f.hip)), up = P(d.y, -d.x), L = len(sub(f.sho, f.hip)), arch = f.arch || 0;
  const at = (t, extra = 0) => add(add(f.hip, mul(d, L * t)), mul(up, extra + Math.sin(Math.max(0, Math.min(1, (t + .1) / 1.2)) * Math.PI) * arch));
  // [omurgadaki konum, sırt kalınlığı, karın kalınlığı]: sağrı, arka bacak önünde sarkan karın derisi, göğüs, omuz, boyun
  const spine = [[-.1, 12.4, 11.5], [.3, 11, 12.8], [.72, 11.6, 14.2], [1.06, 10, 12], [1.3, 7.8, 7.6]];
  const k = f.bodyScale ? lerp(1, BR.body, .78) * f.bodyScale : BR.body;   // cinse ve poza göre gövde kalınlığı
  const fl = BR.fluff || (BR.fur === 'long' ? 1.2 : 0);
  const fluff = fl + (BR.kitten && BR.fur !== 'none' ? (fl > 1.5 ? .45 : KIT.fluff) : 0);   // uzun ve yavru tüyü siluete kalınlık katar
  spine.forEach((r, i) => { const nk = i >= 3 ? BR.neck : 1; r[1] = r[1] * k * nk + fluff; r[2] = r[2] * k * nk * BR.belly + fluff; });
  // tombul karın yere değerse yassılır (zeminin altına taşmaz)
  const floor = p => p.y > GROUND + 1 ? P(p.x, GROUND + 1) : p;
  const top = spine.map(([t, rt]) => at(t, rt)), bot = spine.map(([t, , rb]) => floor(at(t, -rb)));
  const rump = add(at(-.36), mul(d, -2)), front = add(at(1.32), mul(d, 4));
  // karın kalınlığı omurga boyunca doğrusal ara değer
  const belly = t => { for (let i = 1; i < spine.length; i++) if (t <= spine[i][0]) { const [t0, , b0] = spine[i - 1], [t1, , b1] = spine[i]; return lerp(b0, b1, (t - t0) / (t1 - t0)); } return spine[spine.length - 1][2]; };
  return { pts: [rump, ...top, front, ...bot.reverse()], d, up, at, top, belly, back: spine[0][1] };
}

function drawBody(ctx, f, c) {
  const B = bodyShape(f), m = B.at(.5);
  // karın altında ve göğüste yuvarlak tüy kümeleri (sivri uç yok): kenardan hafifçe taşan küçük daireler. Uzun tüylü
  // cinslerde kümeler gürlüğe göre büyür, göğüste yaka; tüysüzde hiç yok
  const clumps = [], long = LONG(), fl = BR.fluff || (long ? 1.2 : 0);
  if (BR.fur !== 'none') for (let t = .12; t < 1.2; t += long ? .1 : .085) clumps.push([B.at(t, -(B.belly(t) - (long ? .9 : 1.3))), (long ? 2.4 + fl * 1.15 : 2.1) + (t > .85 ? .4 : 0)]);
  if (long) {
    for (let t = .98; t < 1.34; t += .08) clumps.push([B.at(t, -(B.belly(Math.min(t, 1.29)) - 1.4) + (t - .98) * 10), 3.2 + fl * 1.05]);   // göğüs yakası
  }
  for (const cl of clumps) cl[0] = P(cl[0].x, Math.min(cl[0].y, GROUND + 1.5 - cl[1]));
  const build = o => {
    spline(ctx, o ? B.pts.map(p => add(p, mul(norm(sub(p, m)), o))) : B.pts, true);
    for (const [p, r] of clumps) { ctx.moveTo(p.x + r + o, p.y); ctx.arc(p.x, p.y, r + o, 0, 2 * Math.PI); }
  };
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  // karın ve göğüs açık renk, yumuşak geçişli (tüysüz deride kırışıkları örtmesin diye hafif)
  const tux = BR.pattern === 'tuxedo', skin = BR.pattern === 'skin', belly = B.at(.6, -(tux ? 13 : 14.5) * BR.body);
  ctx.save(); ctx.translate(belly.x, belly.y); ctx.rotate(Math.atan2(B.d.y, B.d.x)); ctx.scale(tux ? 2.2 : 1.9, tux ? .9 : .6);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
  g.addColorStop(0, c.cream); g.addColorStop(tux ? .55 : .3, c.cream); g.addColorStop(1, fade(c.cream));   // kenarı yumuşak: bacak aralarında köşeli leke kalmaz
  if (skin) ctx.globalAlpha = .42;
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
  if (tux) {
    const mid = B.at(.9, -11 * BR.body), gm = ctx.createRadialGradient(mid.x, mid.y, 1, mid.x, mid.y, 11);
    gm.addColorStop(0, c.cream); gm.addColorStop(.5, c.cream); gm.addColorStop(1, fade(c.cream));
    ctx.fillStyle = gm; ctx.fillRect(mid.x - 12, mid.y - 12, 24, 24);
  }
  if (!skin) {
    const chest = B.at(1.15, -7), g2 = ctx.createRadialGradient(chest.x, chest.y, 1, chest.x, chest.y, tux ? 13 : 9);
    g2.addColorStop(0, c.cream); g2.addColorStop(.4, c.cream); g2.addColorStop(1, fade(c.cream)); ctx.fillStyle = g2; ctx.fillRect(chest.x - 14, chest.y - 14, 28, 28);
  }
  if (TABBY()) {
    // sırttan böğre inen tekir çizgileri
    const n = 6;
    for (let i = 0; i < n; i++) {
      const t = -.15 + i * (1.15 / (n - 1));
      stripe(ctx, B.at(t, 14), B.at(t - .07, -2 - (i % 3) * 2.5), 1.8, -2.5 + (i % 2) * 1.6, c, .42);
    }
    // sırt boyunca koyu şerit
    ctx.beginPath(); spline(ctx, B.top.slice(0, 4).map(p => add(p, mul(B.up, -1.3))), false);
    ctx.strokeStyle = c.stripe; ctx.globalAlpha = .45; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
  }
  // Bengal: yatay akan rozetler; Habeş: ticked tüy sırtta koyulaşır
  if (SPOTS()) {
    const ang = Math.atan2(B.d.y, B.d.x);
    for (const [t, h] of [[-.14, 6], [.02, 0], [.1, 9], [.22, -4], [.3, 4.5], [.44, 9.5], [.5, -.5], [.62, 5], [.7, -5], [.8, 9.5], [.88, 1.5], [.98, 6.5], [1.08, -2]]) rosette(ctx, B.at(t, h * BR.body), ang, c);
  }
  if (BR.pattern === 'ticked') { const g3 = ctx.createLinearGradient(B.at(.5, 16).x, B.at(.5, 16).y, B.at(.5, -2).x, B.at(.5, -2).y); g3.addColorStop(0, c.stripe); g3.addColorStop(1, fade(c.stripe)); ctx.globalAlpha = .3; ctx.fillStyle = g3; ctx.fillRect(-50, -50, 200, 200); ctx.globalAlpha = 1; }
  // Sfenks: boyun yakasında, omuzda ve böğürde 128px'te okunan deri kırışıkları
  if (skin) {
    for (const t of [1.02, 1.13, 1.24]) stripe(ctx, B.at(t, 7.5), B.at(t - .06, -4.5), 1.15, -1.8, c, .78);
    for (const t of [.72, .86]) stripe(ctx, B.at(t, 8), B.at(t - .05, -2.5), 1.1, -1.6, c, .62);
    stripe(ctx, B.at(.22, 6.5), B.at(.18, -3), 1.05, -1.4, c, .58);
  }
  // Rus mavisi: sırt boyunca gümüş uçlu tüy parlaklığı
  if (BR.sheen) { const gs = ctx.createLinearGradient(B.at(.5, 14).x, B.at(.5, 14).y, B.at(.5, 0).x, B.at(.5, 0).y); gs.addColorStop(0, c.cream); gs.addColorStop(1, fade(c.cream)); ctx.globalAlpha = .34; ctx.fillStyle = gs; ctx.fillRect(-50, -50, 200, 200); ctx.globalAlpha = 1; }
  // Siyam: sırt hafifçe koyulaşır
  if (BR.pattern === 'point') { const g3 = ctx.createLinearGradient(B.at(.5, 16).x, B.at(.5, 16).y, B.at(.5, -4).x, B.at(.5, -4).y); g3.addColorStop(0, c.point); g3.addColorStop(1, fade(c.point)); ctx.globalAlpha = .22; ctx.fillStyle = g3; ctx.fillRect(-50, -50, 200, 200); ctx.globalAlpha = 1; }
  ctx.restore();
}

// ---- Baş: yuvarlak kafatası, öne çıkık ağız, yanak tüyleri; sağa bakar ----

// Yüz profili (sağa bakar): alın, burun kökü, burun ucu, geri çekilen üst dudak, daha geride küçük çene, boğaza
// yumuşakça inen çene hattı. Siyam'da ağız uzar, British'te kısalır; esnerken alt çene menteşesinden açılır.
function faceProfile(h) {
  const mz = BR.muzzle, mo = h.mouth || 0, hinge = P(1, 4), jaw = p => add(hinge, rot(sub(p, hinge), mo * .5));
  // İran: basık yüz; alın, burun ve çene neredeyse dikey bir hatta
  if (BR.flat) return [P(-1, -9.6), P(4, -9.6), P(8.2, -7.4), P(9.9, -4.8), P(10.6, -2.8), P(10.9, -.8), P(10.6, .8), P(10.5, 2.4), P(10.2, 3.8),
    jaw(P(9.9, 5.2)), jaw(P(9.1, 6.6)), jaw(P(7.4, 7.8)), jaw(P(4.8, 8.7)), jaw(P(1.5, 9.3)), P(-2, 9), P(-3, 0)];
  const sq = BR.squareMuzzle ? 1 : 0;   // Maine Coon: güçlü kare çene/ağız
  const f = [P(-1, -9.6), P(4, -9.3), P(8, -7.2), P(9.9 + mz * .2, -4.4), P(10.4 + mz * .4, -2.6), P(11.4 + mz * .8, -.6), P(12.2 + mz, 1.2), P(12 + mz + sq * .9, 2.6), P(11.6 + mz + sq * 1.0, 3.8),
    jaw(P(11.1 + mz * .9 + sq * .9, 5)), jaw(P(10.1 + mz * .8 + sq * .5, 6.2)), jaw(P(8.5 + mz * .6, 7.3)), jaw(P(5.5 + mz * .3, 8.4)), jaw(P(2, 9.2)), P(-2, 9), P(-3, 0)];
  // Siyam ve Rus mavisi: kafatasından burun ucuna duraksız düz hat (burun ucundan kafatasına teğet)
  if (BR.straight) {
    const tip = f[6], C = P(0, -.5), r = 9.6, v = sub(C, tip), d = len(v), a = Math.atan2(v.y, v.x) + Math.asin(r / d);
    const T = add(tip, mul(P(Math.cos(a), Math.sin(a)), Math.sqrt(d * d - r * r)));
    [0, .35, .65, .85].forEach((u, i) => { f[2 + i] = add(mul(T, 1 - u), mul(tip, u)); });
  }
  return f;
}

function headBuild(ctx, o, h) {
  const el = (x, y, rx, ry, r = 0) => { ctx.moveTo(x + rx + o, y); ctx.ellipse(x, y, rx + o, ry + o, r, 0, 2 * Math.PI); };
  el(0, -.5, 9.8, 9.4);      // yuvarlak kafatası
  el(-2.5, 2.6 + (BR.cheek - 1) * 1.5, 9.6 * (.45 + .55 * BR.cheek), 6.4 * (.4 + .6 * BR.cheek));   // yanaklar: Sfenks/Siyam'da dar, British/İran'da dolgun
  if (LONG()) { const fl = BR.fluff || 1.2; el(-5, 3.6, 5.4 + fl * 1.6, 4.6 + fl * 1.3); }   // uzun tüylüde gürlüğe göre yanak tüyü
  const c = P(1, 1), pts = faceProfile(h);
  spline(ctx, o ? pts.map(p => add(p, mul(norm(sub(p, c)), o))) : pts, true);
}

function ear(ctx, x, y, tilt, col, c, inner) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt); ctx.scale(BR.ear, BR.ear);
  if (BR.ear < .9) ctx.scale(1.15, .9);   // küçük kulak: yuvarlakça, alçak
  const wide = BR.earWide || 0;
  const build = BR.fold
    // Scottish Fold: ucu öne ve aşağı katlanmış küçük kulak, başa kep gibi oturur
    ? o => { ctx.moveTo(-5.6 - o, 2); ctx.quadraticCurveTo(-5.4 - o, -3.6 - o, -1.2, -4.8 - o); ctx.quadraticCurveTo(3.6 + o, -5 - o, 5 + o, -1.4); ctx.quadraticCurveTo(5.4 + o, .4, 5.6 + o, 2); ctx.closePath(); }
    : wide
      // Sfenks: çok geniş tabanlı, hafif yuvarlak uçlu büyük çıplak yarasa kulak
      ? o => { ctx.moveTo(-7.2 - o, 2); ctx.quadraticCurveTo(-6.4 - o, -5.8, -.8, -9.8 - o); ctx.quadraticCurveTo(4.6 + o, -5.2, 7.2 + o, 2); ctx.closePath(); }
      : o => { ctx.moveTo(-6.2 - o, 2); ctx.quadraticCurveTo(-5, -5.4, -.8, -9.8 - o); ctx.quadraticCurveTo(3.6, -4.6, 6.2 + o, 2); ctx.closePath(); };   // geniş tabanlı, kısa
  solid(ctx, build, col, c);
  if (BR.fold) { ctx.beginPath(); ctx.moveTo(-3.8, -2.4); ctx.quadraticCurveTo(.5, -3.6, 4.2, -.6); ctx.strokeStyle = c.line; ctx.globalAlpha = .55; ctx.lineWidth = 1.1; ctx.stroke(); ctx.globalAlpha = 1; }   // katlanma çizgisi
  else if (inner) {
    if (wide) { ctx.beginPath(); ctx.moveTo(-4.8, 1.2); ctx.quadraticCurveTo(-4.2, -4.4, -.8, -8.0); ctx.quadraticCurveTo(2.8, -3.8, 4.8, 1.2); ctx.closePath(); }
    else { ctx.beginPath(); ctx.moveTo(-3.6, 1); ctx.quadraticCurveTo(-3, -4, -.8, -7.2); ctx.quadraticCurveTo(2, -3.4, 3.6, 1); ctx.closePath(); }
    ctx.fillStyle = c.ear; ctx.fill();
  }
  // Habeş: koyu kulak ucu
  if (BR.earTip) {
    ctx.save(); ctx.beginPath(); build(0); ctx.clip();
    ctx.beginPath(); ctx.arc(-.8, -9.4, 2.8, 0, 2 * Math.PI); ctx.fillStyle = c.stripe; ctx.fill();
    ctx.restore();
  }
  // Maine Coon: kulak ucunda belirgin vaşak püskülü
  if (BR.tufts) { ctx.beginPath(); ctx.moveTo(-1.8, -8.5); ctx.quadraticCurveTo(-1.0, -11.9, .3, -13.6); ctx.quadraticCurveTo(-.1, -11.3, .4, -8.7); ctx.closePath(); ctx.fillStyle = c.stripe; ctx.fill(); }
  ctx.restore();
}

function drawHead(ctx, h, c, neck = null) {
  ctx.save();
  const seam = neck && (() => { ctx.save(); ctx.setTransform(base); neck(); ctx.restore(); }), base = ctx.getTransform();
  ctx.translate(h.x, h.y); ctx.rotate(h.rot || 0); ctx.scale(1.12 * BR.headW, 1.12 * BR.headH);   // kedi başı gövdeye göre iri
  if (h.flip) ctx.scale(-1, 1);   // geriye (kuyruğuna) bakar
  const pt = BR.pattern === 'point', mz = BR.muzzle, mo = h.mouth || 0, wide = BR.earWide || 0;
  const fold = BR.fold ? .35 : 0, flat = h.ears === 'flat' ? 1 : 0, heldEar = h.ears === 'held' ? 1 : 0, tw = h.earTwitch || 0;   // katlı kulak öne eğik; korkunca geriye yatar; tutulurken yana yatar
  ear(ctx, -5.5 + flat, -6 - flat * 1.5, -.45 + fold - flat * .6 - heldEar * .2 - wide * .45, pt ? c.point : BR.pattern === 'van' ? c.patch : c.far, c, false);
  const build = o => headBuild(ctx, o, h);
  solid(ctx, build, c.fur, c, .9, seam);
  ear(ctx, 2 - flat * 2.4, (BR.fold ? -6.6 : -7.2) - flat * .3, .3 + fold - flat * 1.1 - tw - heldEar * .38 + wide * .55, pt ? c.point : c.fur, c, true);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  ctx.fillStyle = c.fur; ctx.fillRect(-4, -9.5, 10, 4);   // kulak tabanı kafanın içinde kalsın
  const grad = (x, y, r0, r, col, hold = .55) => { const g = ctx.createRadialGradient(x, y, r0, x, y, r); g.addColorStop(0, col); g.addColorStop(hold, col); g.addColorStop(1, fade(col)); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); };
  if (BR.pattern === 'van') { grad(-3.5, -8.5, 1, 7.5, c.patch, .6); grad(-9, -2, 1, 5, c.patch, .4); }   // Van: kulak arasında ve başın arkasında kızıl leke
  if (BR.pattern !== 'skin') grad(8.6 + mz, 4.6, 1, 6.8, c.cream);   // açık renk ağız ve çene
  if (BR.pattern === 'tuxedo') { grad(6 + mz, 6, 1, 9, c.cream, .6); ctx.fillStyle = c.cream; ctx.beginPath(); ctx.ellipse(8.6 + mz, -1, 1.8, 5.5, .35, 0, 2 * Math.PI); ctx.fill(); }   // beyaz ağız ve burun sırtı
  if (pt) grad(8 + mz, 1.5, 1, 12, c.point, .35);   // Siyam: koyu yüz maskesi
  if (BR.mitted) grad(7.5 + mz, 8, .5, 4.5, c.cream, .5);   // Ragdoll: beyaz çene
  if (BR.eyeliner) grad(4.2, -1.8, 1, 5.6, c.cream, .45);   // Habeş: göz çevresinde açık halka
  if (BR.sheen) { ctx.globalAlpha = .35; grad(-1, -7.5, 1, 8, c.cream, .3); ctx.globalAlpha = 1; }   // Rus mavisi: gümüş tepe parlaklığı
  if (BR.pattern === 'ticked') { stripe(ctx, P(.8, -9.1), P(1.2, -4.6), .8, 0, c, .35); stripe(ctx, P(-2.5, -8.6), P(-1.6, -3.8), .8, .3, c, .3); }   // silik M
  if (TABBY() || SPOTS()) {
    // alında M çizgileri, yanakta çizgiler
    stripe(ctx, P(-2.5, -8.6), P(-1.6, -3.8), .9, .3, c, .7);
    stripe(ctx, P(.8, -9.1), P(1.2, -4.6), .9, 0, c, .7);
    stripe(ctx, P(3.8, -8.4), P(3.4, -4.6), .8, -.3, c, .65);
    stripe(ctx, P(-11, 1.5), P(-3.5, 2.8), 1, -.6, c, .55);
    stripe(ctx, P(-11, 5.5), P(-4.5, 6.2), .9, -.4, c, .5);
    stripe(ctx, P(-7.5, -4), P(-2.2, -1.2), .9, .8, c, .45);
  }
  // Sfenks: belirgin alın kırışıkları ve yanak/boyun katı
  if (BR.pattern === 'skin') {
    for (let i = 0; i < 3; i++) stripe(ctx, P(-3.2 + i * 2.8, -8.8 + i * .35), P(-2.2 + i * 2.5, -4.6 + i * .25), 1.0, .45, c, .76);
    stripe(ctx, P(-7, 2), P(-2.5, 7.5), 1.0, -.8, c, .65);
  }
  ctx.restore();
  // göz
  const ex = 4.2, ey = -1.8;
  if (h.eye === 'closed' || h.eye === 'happy') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (h.eye === 'closed') { ctx.moveTo(ex - 3, ey + .2); ctx.quadraticCurveTo(ex, ey + 1.9, ex + 3, ey - .4); }
    else { ctx.moveTo(ex - 2.8, ey + 1); ctx.quadraticCurveTo(ex, ey - 2.2, ex + 2.8, ey + .8); }
    ctx.stroke();
  } else {
    // sevimlilik: göz iri ve yuvarlakça, gözbebeği geniş; yavruda daha da iri (tıslarken dikey çizgi)
    const slit = h.eye === 'slit';
    const open = (h.eye === 'wide' || slit ? 1.25 : 1) * (BR.roundEye ? 1.3 : 1) * (BR.kitten ? 1.22 : 1.1), sz = BR.kitten ? 1.2 : 1.1;
    ctx.save(); ctx.translate(ex, ey); ctx.scale(sz, sz); ctx.translate(-ex, -ey);
    const almond = () => { ctx.beginPath(); ctx.moveTo(ex - 3.6, ey + .4); ctx.quadraticCurveTo(ex - .4, ey - 4 * open, ex + 3.5, ey - .5); ctx.quadraticCurveTo(ex + .4, ey + 3 * open, ex - 3.6, ey + .4); ctx.closePath(); };   // iri, badem
    almond();
    ctx.fillStyle = c.eye; ctx.fill();
    if (BR.kitten) { ctx.save(); almond(); ctx.clip(); ctx.beginPath(); ctx.ellipse(ex + .7, ey - .3, 2.2, 3, 0, 0, 2 * Math.PI); ctx.fillStyle = c.eyeLight; ctx.fill(); ctx.restore(); }   // yavru: gözbebeği çevresinde yetişkin rengi
    const prx = slit ? (BR.kitten ? .65 : .55) : (BR.kitten ? 1.6 : 1.35);
    const pry = slit ? (BR.kitten ? 2.5 : 2.4) : (BR.kitten ? 2.4 : 2.3);
    ctx.beginPath(); ctx.ellipse(ex + .7, ey - .3, prx, pry, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill();
    if (BR.eyeliner) { almond(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1; ctx.stroke(); }   // koyu sürme
    // göz parıltısı: piksel hâline getirildikten sonra beyaz piksel olarak konur (ışıkla gölgelenmesin)
    const g = ctx.getTransform().transformPoint(new DOMPoint(ex + 1.5, ey - 1.6));
    GLINTS.push([g.x, g.y]);
    ctx.restore();
  }
  // burun, ağız, bıyık (ağız uzunluğuna göre öne kayar)
  if (mo) {
    // esneme / tıslama: üst dudakla açılan alt çene arasında ağız içi, dil ve köpek dişleri
    const f = faceProfile(h), up = f[8], j1 = f[9], j2 = f[10], j3 = f[11], back = P(3.5, 5.2);
    ctx.beginPath(); ctx.moveTo(back.x, back.y); ctx.quadraticCurveTo(up.x - 3, up.y + .4, up.x - .5, up.y + .2);
    ctx.lineTo(j1.x - .6, j1.y - .4); ctx.quadraticCurveTo(j2.x - .5, j2.y - .8, j3.x - 1, j3.y - 1); ctx.closePath();
    ctx.fillStyle = '#5a1e26'; ctx.fill();
    ctx.beginPath(); ctx.ellipse((j2.x + j3.x) / 2 - .6, (j2.y + j3.y) / 2 - 1.3, 2.6, h.fangs ? .65 : 1.1 + mo * .4, Math.atan2(j1.y - j3.y, j1.x - j3.x), 0, 2 * Math.PI); ctx.fillStyle = '#e07e8a'; ctx.fill();
    ctx.fillStyle = c.white; ctx.beginPath(); ctx.moveTo(up.x - 1.6, up.y + .1); ctx.lineTo(up.x - .9, up.y); ctx.lineTo(up.x - 1.3, up.y + 1.5); ctx.closePath(); ctx.fill();
    if (h.fangs) { ctx.beginPath(); ctx.moveTo(j1.x - 1.8, j1.y - .3); ctx.lineTo(j1.x - 1.0, j1.y - .4); ctx.lineTo(j1.x - 1.5, j1.y - 1.8); ctx.closePath(); ctx.fill(); }
  }
  ctx.save(); if (BR.flat) ctx.translate(-1.6, -2.3); else ctx.translate(mz, 0);   // İran: burun gözlerin hizasında
  ctx.beginPath(); ctx.moveTo(10.6, 1); ctx.quadraticCurveTo(12.6, .9, 12.1, 2.4); ctx.quadraticCurveTo(11.4, 3.5, 10.4, 2.8); ctx.closePath();
  ctx.fillStyle = c.nose; ctx.fill();
  if (h.tongue) { ctx.beginPath(); ctx.ellipse(10.9, 5.2, 1.1, 1.4, .5, 0, 2 * Math.PI); ctx.fillStyle = '#e07e8a'; ctx.fill(); }
  ctx.restore();
  ctx.restore();
}

// ---- Kuyruk: tabanda kalın, uca doğru incelir; halkalı, ucu koyu ----

function drawTail(ctx, t, c, except = null) {
  const pts = [t.base];
  const seg = t.seg * BR.tailLen;
  for (const a of t.angles) { const p = pts[pts.length - 1]; pts.push(P(p.x + Math.cos(a) * seg, p.y + Math.sin(a) * seg)); }
  // Catmull-Rom ile sık örneklenmiş orta çizgi
  const n = pts.length, sm = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
    const u = k / 4, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const cr = (a, b, cc, d) => .5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
    sm.push(P(cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y)));
  }
  sm.push(pts[n - 1]);
  // kalın, uca doğru düzgün incelen kuyruk; uzun tüylüde gürlüğe göre sorguç, Sfenks/Siyam'da kamçı gibi incelen uç
  const edge = p => Math.max(1.5, Math.min(p.x, p.y, 95.5 - p.x, 95.5 - p.y) - 1.6);   // kalın kuyruk hücreden taşmasın
  const fl = BR.fluff || 1.2, m = sm.length;
  const rad = i => {
    const u = i / (m - 1);
    const r = BR.whipTail ? lerp(4.6, 1.3, u) * BR.tail
      : (lerp(4.8, 3.2, u) + (LONG() ? (2.2 + fl * 1.1) * Math.sin(Math.PI * Math.min(1, u * 1.2)) : 0)) * BR.tail;
    return Math.min(edge(sm[i]), r);
  };
  const build = o => { for (let i = 0; i < m - 1; i++) capsule(ctx, sm[i], rad(i) + o, sm[i + 1], rad(i + 1) + o); };
  const van = BR.pattern === 'van';
  solid(ctx, build, van ? c.patch : c.fur, c, .9, except);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  if (TABBY() || SPOTS() || van) for (let i = 3; i < m - 2; i += 5) {
    const d = norm(sub(sm[i + 1], sm[i - 1])), nn = P(-d.y, d.x), w = rad(i) + 1;
    stripe(ctx, add(sm[i], mul(nn, w)), add(sm[i], mul(nn, -w)), 1.3, 0, c, van ? .4 : .55);
  }
  if (BR.sheen) {
    ctx.beginPath(); spline(ctx, sm.map((p, i) => P(p.x - 1, p.y - rad(i) * .45)), false);
    ctx.strokeStyle = c.cream; ctx.globalAlpha = .28; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
  }
  const tip = sm[m - 1];
  if (TABBY() || SPOTS() || BR.pattern === 'ticked') { ctx.beginPath(); ctx.arc(tip.x, tip.y, 4, 0, 2 * Math.PI); ctx.fillStyle = c.stripe; ctx.globalAlpha = .8; ctx.fill(); ctx.globalAlpha = 1; }
  // Siyam/Ragdoll: kökten uca doğru, kuyruk boyunca koyulaşır (kıvrık kuyrukta da)
  if (BR.pattern === 'point') { ctx.fillStyle = c.point; for (let i = 1; i < m - 1; i++) { ctx.globalAlpha = Math.min(1, i / 6); ctx.beginPath(); capsule(ctx, sm[i], rad(i) + 1, sm[i + 1], rad(i + 1) + 1); ctx.fill(); } ctx.globalAlpha = 1; }
  ctx.restore();
}

// ---- Efektler ----

function heart(ctx, x, y, s, a, c) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-7, -2, -3, -7, 0, -3); ctx.bezierCurveTo(3, -7, 7, -2, 0, 3); ctx.closePath();
  const g = ctx.createLinearGradient(0, -6, 0, 3); g.addColorStop(0, '#ff7d8c'); g.addColorStop(1, c.heart);
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#8d1f2c'; ctx.lineWidth = .8; ctx.stroke();
  ctx.restore();
}
function zee(ctx, x, y, s, a, c) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const z = () => { ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(3, -3); ctx.lineTo(-3, 3); ctx.lineTo(3, 3); };
  z(); ctx.strokeStyle = 'rgba(40,60,90,.7)'; ctx.lineWidth = 3.6; ctx.stroke();
  z(); ctx.strokeStyle = c.white; ctx.lineWidth = 2; ctx.stroke();
  ctx.restore();
}

// ---- Bütün kedi ----

function drawCat(ctx, f, c = CAT_COLORS) {
  SHADOW = c.shadow;
  BR = Object.assign({}, BREED_BASE, BREED[Object.keys(COATS).find(k => COATS[k] === c)] || {});
  if (f.puff) { BR.tail *= LONG() ? 1.25 : 1.6; BR.body *= 1.05; }   // korkunca tüyleri kabarır, en çok kuyrukta
  if (KITTEN) {
    BR.headW *= KIT.head; BR.headH *= KIT.head; BR.muzzle += KIT.muzzle; BR.tail *= KIT.tail; BR.leg *= KIT.leg; BR.body *= KIT.body; BR.kitten = true;
    c = kitColors(c);
  }
  ctx.save();
  if (f.curl) drawCurl(ctx, f, c);
  else {
    const B = bodyShape(f);
    const sh = f.shoJoint || B.at(1, -1), hp = f.hipJoint || B.at(.04, 1);
    const shF = add(sh, mul(B.d, -2.2)), hpF = add(hp, mul(B.d, -2.4)), legs = f.paws;
    // uyluğun arka kenarı sağrıdan dizin arkasına iner: uyluk sağrının arkasından taşıp çıkıntı yapmaz
    const thigh = (L, near) => {
      // sağrının arkası (gövde konturunun biraz içinden, sonra dizin ve topuğun arka kenarı) kesilir; baldır ve topuk olduğu gibi kalır
      const [, kn, hock] = L.pts, sd = norm(sub(hock, kn)), nb = sd.y > 0 ? P(-sd.y, sd.x) : P(sd.y, -sd.x);
      const kB = add(kn, mul(nb, 5.5 * BR.leg + 1.5)), hB = add(hock, mul(nb, 3.1 * BR.leg + 1.5)), m = B.at(.5), inset = p => add(p, mul(norm(sub(m, p)), 2.5)), r = inset(B.pts[0]), tb = inset(B.top[0]);
      ctx.save(); ctx.beginPath(); ctx.rect(-50, -50, 200, 200);
      ctx.moveTo(tb.x, -40); ctx.lineTo(tb.x, tb.y); ctx.lineTo(r.x, r.y); ctx.lineTo(kB.x, kB.y); ctx.lineTo(hB.x, hB.y); ctx.lineTo(-45, hB.y); ctx.lineTo(-45, -40); ctx.closePath();
      ctx.clip('evenodd');
      drawLeg(ctx, L, near, c, near ? inBody : null);
      ctx.restore();
    };
    const m = B.at(.5), neck = B.pts.map(p => add(p, mul(norm(sub(m, p)), 1.6))), inBody = () => spline(ctx, neck, true);
    if (legs.hf) thigh(hindLeg(hpF, legs.hf), false);
    if (legs.ff) drawLeg(ctx, frontLeg(shF, legs.ff), false, c);
    // kuyruk omurganın devamı: sağrının üstünden çıkar, sırt çizgisi kuyruğun üst kenarına akar (üstünde çıkıntı kalmaz)
    const tail = f.tail && !f.tailFront ? Object.assign({}, f.tail, { base: B.at(-.22, B.back * .66) }) : f.tail;
    drawBody(ctx, f, c);
    // yakın bacaklar ve baş gövdeye dikişsiz bağlanır: gövdenin içine düşen yerde temas gölgesi çizilmez
    if (tail && !f.tailFront) drawTail(ctx, tail, c, inBody);
    if (f.haunch) drawHaunch(ctx, f.haunch, c, inBody);
    else if (legs.hn) thigh(hindLeg(hp, legs.hn), true);
    if (legs.fn && !f.frontOverHead) drawLeg(ctx, frontLeg(sh, legs.fn), true, c, inBody);
    drawHead(ctx, f.head, c, inBody);
    if (legs.fn && f.frontOverHead) drawLeg(ctx, frontLeg(sh, legs.fn), true, c);
    if (f.tail && f.tailFront) drawTail(ctx, f.tail, c);
  }
  ctx.restore();
  if (f.heart) heart(ctx, f.heart.x, f.heart.y, f.heart.s, f.heart.a, c);
  if (f.zees) f.zees.forEach(z => zee(ctx, z.x, z.y, z.s, z.a, c));
}

// Otururken yakın arka bacak: iri uyluk ve yerde yatan ayak
function drawHaunch(ctx, h, c, except = null) {
  const ls = .35 + .65 * BR.leg;
  const build = o => {
    ctx.moveTo(h.x + h.rx * BR.body + o, h.y); ctx.ellipse(h.x, h.y, h.rx * BR.body + o, h.ry * BR.body + o, h.rot || 0, 0, 2 * Math.PI);
    capsule(ctx, P(h.x + 3, h.y + h.ry * BR.body - 4), 3.8 * ls + o, h.foot, 3 * ls + o);
    ctx.moveTo(h.foot.x + 1.6 + 3.9 * ls + o, h.foot.y - 1.6); ctx.ellipse(h.foot.x + 1.6, h.foot.y - 1.6, 3.9 * ls + o, 2.4 * ls + o, 0, 0, 2 * Math.PI);
  };
  // uyluk gövdeyle tek parça: kontur yok, biçimini yalnız siluet ve ışık verir (oturan kedide kalça belirgin çizgiyle ayrılmaz)
  solid(ctx, build, c.fur, c, 0);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  if (TABBY()) for (let i = 0; i < 2; i++) {
    const a = -2.1 + i * .6;
    stripe(ctx, P(h.x + Math.cos(a) * (h.rx + 2), h.y + Math.sin(a) * (h.ry + 2)), P(h.x + Math.cos(a) * 5, h.y + Math.sin(a) * 5 + 2), 1.1, 1.5, c, .3);
  }
  if (SPOTS()) for (const [dx, dy] of [[-4, -3], [2, 2]]) rosette(ctx, P(h.x + dx, h.y + dy), -.3, c, .85);
  if (BR.pattern === 'skin') {
    stripe(ctx, P(h.x - 4, h.y - 3), P(h.x + 3, h.y + 4), .95, -1.2, c, .55);
    stripe(ctx, P(h.x - 1, h.y - 6), P(h.x + 5, h.y + 1), .9, -1.1, c, .5);
  }
  // ayak: Siyam'da koyu, smokinde ve Ragdoll'da beyaz
  const foot = BR.mitted || BR.pattern === 'tuxedo' ? c.cream : BR.pattern === 'point' ? c.point : null;
  if (foot) { const g = ctx.createLinearGradient(h.x + 3, h.y, h.foot.x, h.foot.y); g.addColorStop(0, fade(foot)); g.addColorStop(.55, foot); g.addColorStop(1, foot); ctx.fillStyle = g; ctx.fillRect(-50, -50, 200, 200); }
  ctx.restore();
}

// Kıvrılıp uyuyan kedi: somun gövde, patilere dayanmış baş, önden dolanan kuyruk
function drawCurl(ctx, f, c) {
  const fl = BR.fluff || (LONG() ? 1.2 : 0);
  const b = Object.assign({}, f.curl, { ry: f.curl.ry * BR.body + fl * 1.1 }), m = P(b.x, b.y + 2);
  const bx = lerp(1, BR.body, .42), sx = dx => b.x + dx * bx;
  const pts = [P(sx(-29.5), b.y + 4), P(sx(-27), b.y - b.ry * .45), P(sx(-19), b.y - b.ry + .5), P(sx(-6), b.y - b.ry - 1.5), P(sx(10), b.y - b.ry), P(sx(24), b.y - 4.5), P(sx(26), b.y + 8), P(b.x, b.y + 11.8), P(sx(-21), b.y + 11.5)];
  const build = o => spline(ctx, o ? pts.map(p => add(p, mul(norm(sub(p, m)), o))) : pts, true);
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  if (TABBY()) for (let i = 0; i < 7; i++) { const x = b.x - 22 + i * 7.5, k = (i - 3) * .16; stripe(ctx, P(x - 2 + k * 6, b.y - b.ry - 2), P(x + 3 - k * 10, b.y + 3 + (i % 2) * 2), 1.5, -2 + (i % 2), c, .45); }
  if (SPOTS()) for (let i = 0; i < 6; i++) rosette(ctx, P(b.x - 20 + i * 8, b.y - b.ry * .45 + (i % 2) * 5), (i % 3 - 1) * .3, c);
  if (BR.pattern === 'ticked') { const g = ctx.createLinearGradient(0, b.y - b.ry, 0, b.y + 6); g.addColorStop(0, c.stripe); g.addColorStop(1, fade(c.stripe)); ctx.globalAlpha = .3; ctx.fillStyle = g; ctx.fillRect(b.x - 40, b.y - 30, 80, 40); ctx.globalAlpha = 1; }
  if (BR.pattern === 'point') { const g = ctx.createLinearGradient(0, b.y - b.ry, 0, b.y + 6); g.addColorStop(0, c.point); g.addColorStop(1, fade(c.point)); ctx.globalAlpha = .22; ctx.fillStyle = g; ctx.fillRect(b.x - 40, b.y - 30, 80, 40); ctx.globalAlpha = 1; }
  if (BR.pattern === 'skin') for (let i = 0; i < 4; i++) { const x = sx(-12 + i * 9); stripe(ctx, P(x, b.y - b.ry + 1), P(x + 2, b.y + 4), 1.15, -1.6, c, .72); }
  if (BR.sheen) { const g = ctx.createLinearGradient(0, b.y - b.ry - 2, 0, b.y + 2); g.addColorStop(0, c.cream); g.addColorStop(1, fade(c.cream)); ctx.globalAlpha = .32; ctx.fillStyle = g; ctx.fillRect(b.x - 40, b.y - 30, 80, 40); ctx.globalAlpha = 1; }
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 11, 22 * bx, 4, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.globalAlpha = BR.pattern === 'skin' ? .35 : .7; ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  // kuyruk gövdenin önünden dolanır
  drawTail(ctx, { base: P(sx(-24), b.y + 7), seg: 6.5, angles: [.25, .05, 0, -.02, -.05, -.15, -.35] }, c);
  // çenenin altında ön patiler
  const paw = BR.mitted || BR.pattern === 'tuxedo' ? c.cream : BR.pattern === 'point' ? c.point : null, ps = .55 + .45 * BR.leg;
  for (const dx of [5, 0]) solid(ctx, o => { ctx.moveTo(b.x + 22 + dx + 4.5 * ps + o, b.y + 9); ctx.ellipse(b.x + 22 + dx, b.y + 9, 4.5 * ps + o, 2.7 * ps + o, 0, 0, 2 * Math.PI); }, paw || (dx ? c.far : c.fur), c);
  drawHead(ctx, f.head, c);
}

// ---- Pozlar: her animasyon t∈[0,1) için iskelet döndürür ----

const fp = (x, y, f = 0, up = 0) => Object.assign(P(x, y), { f, up });
const TAIL = [-2.6, -2.2, -1.85, -1.6, -1.35, -.95, -.6];
const tailWave = (t, amp, base = TAIL) => base.map((v, i) => v + Math.sin(t * 2 * Math.PI - i * .6) * amp * (i + 1) / base.length);

function standBase(o) {
  return Object.assign({
    hip: P(33, 63), sho: P(58, 62),
    head: { x: 70, y: 49, rot: 0, eye: 'open' },
    paws: { hn: fp(37, GROUND), hf: fp(31, GROUND), fn: fp(61, GROUND), ff: fp(56, GROUND) },
    tail: { base: P(23, 60), seg: 6.5, angles: TAIL },
  }, o);
}

// Yürüme: dört bacak çeyrek faz arayla; basış süresi adımın %62'si, havadaki pati bükülür
const WALK_STRIDE = 20, DUTY = .62;
function gait(t, phase, x, stride = WALK_STRIDE, lift = 5.5) {
  const u = (t + phase) % 1;
  if (u < DUTY) return fp(x + stride / 2 - stride * (u / DUTY), GROUND);
  const s = (u - DUTY) / (1 - DUTY);
  return fp(x - stride / 2 + stride * ease(s), GROUND - Math.sin(s * Math.PI) * lift, Math.sin(s * Math.PI));
}

const POSES = {
  stand(t) {
    const blink = t > .82 && t < .9, br = Math.sin(t * 2 * Math.PI), tw = t > .35 && t < .48 ? Math.sin((t - .35) / .13 * Math.PI) * .28 : 0;
    return standBase({ hip: P(33, 63 + br * .25), sho: P(58, 62 - br * .45), arch: br * .5,
      head: { x: 70, y: 49 - br * .25, rot: Math.sin(t * 2 * Math.PI) * .03, eye: blink ? 'closed' : 'open', earTwitch: tw },
      tail: { base: P(23, 60 + br * .25), seg: 6.5, angles: tailWave(t, .22) } });
  },
  walk(t) {
    const w = t * 4 * Math.PI, bob = Math.sin(w) * .7;
    return standBase({
      hip: P(33, 63 + bob), sho: P(58, 62 - bob * .6), arch: .6,
      head: { x: 70.5, y: 49.3 - bob * .3, rot: Math.sin(w) * .025, eye: 'open' },
      paws: { hn: gait(t, 0, 37), fn: gait(t, .73, 61), hf: gait(t, .5, 31), ff: gait(t, .23, 56) },
      tail: { base: P(23, 60 + bob), seg: 6.5, angles: tailWave(t, .32) },
    });
  },
  run(t) {
    // dörtnal (kedilerin döner dörtnalı): uzanmış uçuş → ön patiler sırayla basar → sırt kamburlaşır, arka bacaklar ön
    // bacakların yanına gelir (toplanmış uçuş) → arka patiler sırayla basıp iter → yeniden uzanır
    // [kalça, omuz, kambur, yakın arka, uzak arka, yakın ön, uzak ön]; pati: [x, y, bükülme, dönüş]
    const K = [
      [P(30, 59), P(62, 58), -2.2, [13, 80, .2, .9], [17, 82, .3, .8], [84, 77, .2, -.9], [80, 79, .3, -.8]],
      [P(31, 61), P(62, 61), -1, [18, 81, .5, .5], [22, 83, .6, .4], [79, 88, 0, 0], [75, 84, .4, -.4]],
      [P(33, 62), P(61, 62), 1.2, [29, 78, 1, 0], [33, 80, 1, 0], [67, 88, 0, 0], [72, 88, 0, 0]],
      [P(36, 61), P(59, 62), 3.2, [45, 82, .5, -.3], [41, 80, .6, -.2], [53, 86, .4, .5], [59, 88, 0, 0]],
      [P(37, 59), P(59, 60), 3.4, [49, 88, 0, 0], [45, 85, .4, 0], [51, 79, .9, .7], [55, 81, .9, .6]],
      [P(35, 61), P(60, 59), 1.2, [41, 88, 0, 0], [46, 88, 0, 0], [68, 79, .7, -.4], [64, 81, .8, -.3]],
      [P(32, 62), P(61, 58), -1.2, [28, 88, 0, 0], [33, 87, .2, .2], [79, 77, .4, -.8], [75, 80, .5, -.7]],
      [P(30, 60), P(62, 57), -2.2, [18, 84, .3, .7], [22, 86, .3, .6], [84, 76, .2, -.9], [80, 78, .3, -.8]],
    ];
    const k = K[Math.round(t * 8) % 8], hip = add(k[0], P(1.5, 0)), sho = add(k[1], P(1.5, 0)), arch = k[2];
    const q = a => fp(a[0] + 1.5, a[1], a[2], a[3]), [hn, hf, fn, ff] = k.slice(3);
    const w = Math.sin(t * 2 * Math.PI) * .12;
    return {
      hip, sho, arch,
      head: { x: sho.x + 12, y: sho.y - 9.5, rot: .14, eye: 'open' },   // koşarken baş öne uzanır, alçakta
      paws: { hn: q(hn), hf: q(hf), fn: q(fn), ff: q(ff) },
      // kuyruk arkaya uzanır, ucu hafif yukarı kıvrılır
      tail: { base: add(hip, P(-6, -3)), seg: 4, angles: [2.95 + w, 3.15 + w, 3.4, 3.7 - w, 4.0 - w] },
    };
  },
  sit(t) {
    const blink = t > .7 && t < .78, flick = Math.sin(t * 2 * Math.PI) * .4, br = Math.sin(t * 2 * Math.PI), tw = t > .22 && t < .34 ? Math.sin((t - .22) / .12 * Math.PI) * .26 : 0;
    return {
      hip: P(39, 75), sho: P(53, 56 - br * .45),
      shoJoint: P(54, 62 - br * .2), hipJoint: P(40, 79),
      head: { x: 59, y: 41 - br * .3, rot: Math.sin(t * 2 * Math.PI) * .03, eye: blink ? 'closed' : 'open', earTwitch: tw },
      paws: { ff: fp(61, GROUND), fn: fp(57.5, GROUND) },
      haunch: { x: 40, y: 76.5, rx: 14, ry: 11.6, rot: -.35, foot: P(51, 86.5) },
      tail: { base: P(28, 79), seg: 5.8, angles: [1.85, .5, .05, 0, -.05, -.15 + flick * .3, -.45 + flick] },   // kalçanın arkasından yere iner, önde patilere dolanır
      tailFront: true,
    };
  },
  groom(t) {
    // oturup ön patiyi yalar: pati ağza uzanır, yüz kapanmaz
    const k = Math.sin(t * 4 * Math.PI), f = POSES.sit(0);
    f.head = { x: 59.5, y: 44 + k * 1.0, rot: .32 + k * .08, eye: 'closed', tongue: k > 0 };
    f.paws = { ff: fp(61, GROUND), fn: fp(71, 53.5 + k * 1.3, .85, -1.45) };
    f.frontOverHead = true;
    return f;
  },
  stretch(t) {
    // ayakta → öne gerinme → bekle → ayakta (tek sefer)
    const k = t < .3 ? ease(t / .3) : t < .75 ? 1 : 1 - ease((t - .75) / .25);
    return standBase({
      hip: P(34, lerp(63, 58, k)), sho: P(lerp(58, 63, k), lerp(62, 75, k)), arch: lerp(0, -4, k),
      head: { x: lerp(70, 75, k), y: lerp(49, 68, k), rot: lerp(0, .12, k), eye: k > .5 ? 'closed' : 'open' },
      paws: { hn: fp(37, GROUND), hf: fp(31, GROUND), fn: fp(lerp(61, 80, k), GROUND, 0, lerp(0, -.4, k)), ff: fp(lerp(56, 76, k), GROUND, 0, lerp(0, -.4, k)) },
      tail: { base: P(23, lerp(60, 55, k)), seg: 6.5, angles: TAIL.map(a => a + k * .5) },
    });
  },
  sleep(t) {
    const br = Math.sin(t * 2 * Math.PI);
    const zees = [0, 1, 2].map(i => { const u = (t + i / 3) % 1; return { x: 74 + u * 10, y: 60 - u * 30, s: .55 + u * .6, a: Math.min(1, (1 - u) * 2.2) }; });
    return { curl: { x: 44, y: 76 + br * .2, ry: 13.6 + br * .5 }, head: { x: 65, y: 74 - br * .3, rot: .3, eye: 'closed' }, zees };
  },
  purr(t) {
    const f = POSES.sit(.3);
    f.head.eye = 'happy';
    f.head.rot = Math.sin(t * 4 * Math.PI) * .06 - .06;
    f.heart = { x: 72 + Math.sin(t * 6) * 2, y: 26 - t * 14, s: 1 + t * .3, a: t < .7 ? 1 : (1 - t) / .3 };
    return f;
  },
  held(t) {
    // ensesinden tutulmuş: gövde yerçekimiyle hafif incelip doğal sarkar; ön patiler her karede göğsün önünde net görünür,
    // arka bacaklar gevşek aşağı sarkar, uzun kuyruk sarkarak sallanır.
    const d = (Math.round(t * 9) - 4) / 4, a = d * (d > 0 ? .24 : .38),
      sho = P(52, 46), hip = P(46, 65);
    const sw = (p, j, ang, f, up) => { const q = add(j, rot(sub(p, j), ang)); return fp(q.x, q.y, f, up); };
    const af = Math.min(.14, a * .6);
    return {
      hip: P(43, 64), sho: P(46, 39), arch: 4.2, bodyScale: .86,
      shoJoint: sho, hipJoint: hip,
      head: { x: 54, y: 26.5, rot: .22 - a * .06, eye: 'wide', ears: 'held' },
      paws: { ff: sw(P(72, 60), sho, af, .55, .25), fn: sw(P(67, 65), sho, af * 1.1, .6, .38), hf: sw(P(45, 86), hip, a * .85, .45, -.35), hn: sw(P(54, 89), hip, a * 1.05, .3, -.2) },
      tail: { base: P(35, 70), seg: 5.0, angles: [2.15, 2.0, 1.85, 1.65, 1.45, 1.25].map((v, i) => v + a * [.25, .45, .7, .95, 1.15, 1.35][i]) },
    };
  },
  fall(t) {
    const k = Math.sin(t * 2 * Math.PI);
    return {
      // düşerken bacaklar inişe hazır aşağı uzanır, sırt hafif kamburdur, kuyruk dengede yukarıda
      hip: P(34, 54), sho: P(59, 54), arch: 1.5,
      head: { x: 70, y: 42, rot: .05, eye: 'wide' },
      paws: { hn: fp(33 + k * .5, 82, .15, .15), hf: fp(28 + k * .5, 80, .2, .2), fn: fp(64 - k * .5, 82, .15, -.1), ff: fp(69 - k * .5, 80, .2, -.2) },
      tail: { base: P(23, 49), seg: 6.5, angles: [-2.7, -2.4, -2.1, -1.8, -1.5, -1.2].map(a => a + k * .1) },
    };
  },
  land(t) {
    // inişte çömelme, sonra doğrulma
    const k = 1 - ease(t);
    return standBase({
      hip: P(33, 63 + 7 * k), sho: P(58, 62 + 6 * k),
      head: { x: 70, y: 49 + 6 * k, rot: 0, eye: 'open' },
      paws: { hn: fp(39, GROUND), hf: fp(33, GROUND), fn: fp(62, GROUND), ff: fp(57, GROUND) },
    });
  },
  // İmlece bakar: oturur, başını kaldırır, kuyruk ucu seğirir
  watch(t) {
    const f = POSES.sit(0), k = Math.sin(t * 2 * Math.PI), flick = Math.sin(t * 4 * Math.PI) * .6;
    f.head = { x: 60, y: 40, rot: -.32 + k * .05, eye: 'wide', earTwitch: t > .5 && t < .65 ? Math.sin((t - .5) / .15 * Math.PI) * .22 : 0 };
    f.tail.angles = [1.85, .5, .05, 0, -.05, -.15 + flick * .4, -.45 + flick];
    return f;
  },
  // Kenardan aşağı bakar: ön patiler kenarda (konum noktası), baş boşluğa uzanır
  peek(t) {
    const k = Math.sin(t * 2 * Math.PI);
    return {
      hip: P(24, 62), sho: P(47, 68), arch: .5,
      head: { x: 60 + k, y: 71, rot: .75 + k * .06, eye: 'open' },
      paws: { hn: fp(28, GROUND), hf: fp(22, GROUND), fn: fp(50, GROUND), ff: fp(46, GROUND) },
      tail: { base: P(18, 58), seg: 6, angles: tailWave(t, .25, [-2.2, -1.9, -1.65, -1.45, -1.25, -.9, -.6]) },
    };
  },
  // Pusu: çömelir, gövde yere yakın, baş alçakta ileri bakar; kalçayı sağa sola (yandan: aşağı yukarı) sallar, arka
  // patiler sırayla basar, kuyruk ucu seğirir; sonunda yaylanır. Sıçrayışı ana program yapar (atlama + iniş).
  pounce(t) {
    const down = ease(Math.min(1, t / .22)), wig = t > .25 && t < .85 ? Math.sin((t - .25) * 2 * Math.PI * 5) : 0, coil = t > .85 ? ease((t - .85) / .15) : 0;
    const hy = lerp(63, 70, down) - coil * 2.5, sy = lerp(62, 74, down) - coil, X = lerp(0, 1.4, down);
    const tw = Math.sin(t * 40) * down;   // kuyruk ucu seğirir
    return {
      hip: P(33 + X + wig * .9, hy - Math.abs(wig) * 1.2), sho: P(lerp(58, 59, down) + X, sy), arch: lerp(0, -1.2, down),
      head: { x: lerp(70, 73, down) + X, y: lerp(49, 63, down) - coil, rot: lerp(0, -.08, down), eye: 'wide' },
      paws: { hn: fp(37 + X, GROUND - Math.max(0, wig) * 2.5, Math.max(0, wig) * .5), hf: fp(31 + X, GROUND - Math.max(0, -wig) * 2.5, Math.max(0, -wig) * .5), fn: fp(lerp(61, 66, down) + X, GROUND), ff: fp(lerp(56, 62, down) + X, GROUND) },
      // kuyruk alçakta geriye uzanır
      tail: { base: P(23 + X + wig * .9, lerp(60, 67, down)), seg: lerp(6.5, 2.9, Math.min(1, down * 1.6)), angles: [2.5, 2.6, 2.75, 2.95, 3.1 + tw * .3, 3.3 + tw * .6, 3.5 + tw * .8].map((a, i) => lerp(TAIL[i] + (TAIL[i] < 0 ? 2 * Math.PI : 0), a, down)) },
    };
  },
  // Yoğurma: oturur, ön patilerle sırayla bastırır; gözler mutlulukla kısık, baş hafifçe iner kalkar
  knead(t) {
    const f = POSES.sit(.3), k = Math.sin(t * 2 * Math.PI);
    f.head = { x: 59, y: 41.5 + Math.abs(k) * .6, rot: .05, eye: 'happy' };
    f.paws = { ff: fp(61 + Math.max(0, -k) * 2, GROUND - Math.max(0, -k) * 6, Math.max(0, -k) * .7, -Math.max(0, -k) * .3), fn: fp(57.5 + Math.max(0, k) * 2, GROUND - Math.max(0, k) * 6, Math.max(0, k) * .7, -Math.max(0, k) * .3) };
    return f;
  },
  // Esneme: baş kalkar, ağız kocaman açılır, gözler kapanır; ağız kapanınca dudaklarını yalar
  yawn(t) {
    const f = POSES.sit(.3), up = t < .2 ? ease(t / .2) : t < .62 ? 1 : t < .76 ? 1 - ease((t - .62) / .14) : 0, lick = t > .78 && t < .95;
    f.head = { x: 59, y: 41 - up * 1.5, rot: -up * .3, eye: up > .3 ? 'closed' : lick ? 'happy' : 'open', mouth: up, tongue: lick };
    return f;
  },
  // Kuyruk kovalama: gövde kıvrılır, baş geriye kuyruğa döner, ön pati kuyruğa uzanır, sıçrar; baş ile kuyruk ucu ayrık
  tailchase(t) {
    const k = Math.sin(t * 2 * Math.PI), hop = Math.abs(k) * 3;
    return {
      hip: P(37, 64 - hop), sho: P(56, 63 - hop * .6), arch: 2,
      head: { x: 56, y: 47 - hop * .7, rot: .12, eye: 'wide', flip: true },
      paws: { hn: fp(40, GROUND - hop * .5), hf: fp(34, GROUND - hop * .3), fn: fp(49 - k * 3.5, 69 - hop, .9, .85), ff: fp(61, GROUND - hop * .4) },
      // kuyruk sırtın üstünden arkada kavis yapar; başla çakışmaz
      tail: { base: P(25, 61 - hop), seg: 5.0, angles: [-2.35, -1.95, -1.5, -1.05, -.55 + k * .35, -.05 + k * .5] },
    };
  },
  // Ekrana çizik: oturur, yakın ön patiyi kaldırır, pençeleri açık hızla aşağı çeker (ekranda üç çizik kalır), patiyi indirir
  scratch(t) {
    const f = POSES.sit(0), hi = fp(72, 47, 1, -1.8), lo = fp(75, 74, .4, -.5), g = fp(57.5, GROUND);
    const mixP = (a, b, k) => fp(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.f, b.f, k), lerp(a.up, b.up, k));
    const paw = t < .42 ? mixP(g, hi, ease(t / .42)) : t < .55 ? mixP(hi, lo, (t - .42) / .13) : mixP(lo, g, ease((t - .55) / .45));
    f.head = { x: 60, y: 40.5, rot: t > .3 && t < .6 ? -.12 : -.05, eye: t > .4 && t < .58 ? 'happy' : 'wide' };
    f.paws = { ff: fp(61, GROUND), fn: paw };
    return f;
  },
  // Cama vurma: oturur, yakın ön patiyi kaldırıp cama üç kez hafifçe vurur (her vuruşta buğulu pati izi), patiyi indirir
  tap(t) {
    const f = POSES.sit(0), g = fp(57.5, GROUND), rest = fp(69, 66, .8, -1), hit = fp(76, 57, .35, -1.45);
    const mixP = (a, b, k) => fp(lerp(a.x, b.x, k), lerp(a.y, b.y, k), lerp(a.f, b.f, k), lerp(a.up, b.up, k));
    const paw = t < .18 ? mixP(g, rest, ease(t / .18)) : t < .78 ? mixP(rest, hit, Math.sin(((t - .18) / .2 % 1) * Math.PI) ** 1.5) : mixP(rest, g, ease((t - .78) / .22));
    f.head = { x: 60, y: 40.5, rot: -.14, eye: 'wide' };
    f.paws = { ff: fp(61, GROUND), fn: paw };
    return f;
  },
  // Camı buğulama: oturur, burnunu cama uzatır, iki kez soluk verir (burnunun önünde buğu kalır), sonra geri çekilir
  sniff(t) {
    const f = POSES.sit(0), k = t < .2 ? ease(t / .2) : t < .8 ? 1 : 1 - ease((t - .8) / .2), br = Math.max(0, Math.sin((t - .2) / .6 * 2 * Math.PI * 2)) * (t > .2 && t < .8 ? 1 : 0);
    f.sho = P(53 + k * 2, 56 + k * .5);
    f.head = { x: 59 + k * 6, y: 41 + k * 1.5, rot: k * .1, eye: k > .5 ? 'happy' : 'open', mouth: br * .12 };
    return f;
  },
  // Tıslama (sarsılınca): yan döner, sırtı kamburlaşır, bacaklar dikleşip toplanır, tüyler ve kuyruk kabarıp dikilir,
  // kulaklar geriye yatar, ağız açık tıslar; hafifçe titrer
  hiss(t) {
    const k = ease(Math.min(1, t / .2)), sh = Math.sin(t * 60) * .35 * k, hs = t > .2 ? Math.min(1, (t - .2) / .1) : 0;
    return {
      hip: P(lerp(33, 36, k) + sh, lerp(63, 57, k)), sho: P(lerp(58, 56, k) + sh, lerp(62, 59, k)), arch: lerp(0, 12, k), puff: k > .3,
      head: { x: lerp(70, 66, k) + sh, y: lerp(49, 55, k), rot: lerp(0, .18, k), eye: k > .25 ? 'slit' : 'wide', ears: k > .3 ? 'flat' : undefined, mouth: hs * (.75 + Math.sin(t * 30) * .08), fangs: hs > .2 },
      paws: { hn: fp(lerp(37, 41, k), GROUND), hf: fp(lerp(31, 36, k), GROUND), fn: fp(lerp(61, 55, k), GROUND), ff: fp(lerp(56, 51, k), GROUND) },
      tail: { base: P(lerp(23, 27, k), lerp(60, 53, k)), seg: lerp(6.5, 5.3, k), angles: [-1.9, -1.75, -1.62, -1.55, -1.5, -1.45, -1.4].map((a, i) => lerp(TAIL[i], a, k) + sh * .05) },
    };
  },
  jump(t) {
    // sıçrama: gövde öne uzanır, arka bacaklar geride, ön patiler ileride
    const k = Math.sin(t * 2 * Math.PI) * 1.5;
    return {
      hip: P(32, 64), sho: P(59, 55), arch: 1,
      head: { x: 70, y: 44, rot: -.15, eye: 'wide' },
      paws: { hn: fp(19 + k, 80, .3, .9), hf: fp(22 + k, 83, .3, .9), fn: fp(80 - k, 54, .4, -1.3), ff: fp(76 - k, 59, .4, -1.3) },
      tail: { base: P(25, 60), seg: 4.6, angles: [2.9, 3.3, 3.7, 4.0, 4.3] },
    };
  },
};

// Animasyon listesi: kare sayısı, kare hızı, döngü, hareket ederken yer değiştirme hızı (mantıksal px/sn)
// Yürürken basan pati yerde kayıyormuş gibi görünmesin: hız = adım / basış süresi
const ANIMS = {
  stand: { frames: 12, fps: 8, loop: true },
  walk: { frames: 12, fps: 14, loop: true, speed: Math.round(WALK_STRIDE / (DUTY * 12 / 14)) },
  run: { frames: 8, fps: 16, loop: true, speed: 150 },
  sit: { frames: 12, fps: 6, loop: true },
  groom: { frames: 8, fps: 8, loop: true },
  stretch: { frames: 12, fps: 8, loop: false },
  sleep: { frames: 12, fps: 4, loop: true },
  purr: { frames: 10, fps: 8, loop: false },
  held: { frames: 9, fps: 8, loop: true, anchor: [41, 30] },
  fall: { frames: 4, fps: 10, loop: true },
  land: { frames: 4, fps: 14, loop: false },
  jump: { frames: 4, fps: 10, loop: true },
  watch: { frames: 8, fps: 6, loop: true },
  peek: { frames: 8, fps: 6, loop: true },
  pounce: { frames: 18, fps: 12, loop: false },
  knead: { frames: 8, fps: 6, loop: true },
  yawn: { frames: 14, fps: 8, loop: false },
  tailchase: { frames: 8, fps: 12, loop: true },
  scratch: { frames: 12, fps: 12, loop: false, hit: [74, 62] },   // hit: izin ortası (pençenin ya da burnun ekrana değdiği yer)
  tap: { frames: 18, fps: 12, loop: false, hit: [78, 56] },
  sniff: { frames: 20, fps: 10, loop: false, hit: [81, 45] },
  hiss: { frames: 14, fps: 10, loop: false },
};

// ---- Sprite sayfası ----
// 128 px hücre (pixelate). Bıyık, ağız çizgisi gibi ince ayrıntılar bu boyda okunmadığı için çizilmez.

const CELL = 128;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// Piksel paleti: tüy için açıktan (sıcak) koyuya rampa, uzak bacak tonları, krem rampası, cinsin uç/leke rengi rampası,
// ağız içi; sonra temizlikte korunan özel renkler: göz, burun, kulak içi, beyaz ve efektler.
// KEEP: özel renklerin başladığı sıra; UNLIT: gölgelenmeyenler (göz, göz kenarı, göz bebeği, kalp, uyku harfi); PINK: burun ve kulak içi
let KEEP = 0, UNLIT = [], PINK = [], GLINTS = [];
function pixelPalette(c) {
  if (KITTEN) c = kitColors(c);
  const fur = hex(c.fur), st = hex(c.stripe), ln = hex(c.line), cr = hex(c.cream), far = hex(c.far), warm = [255, 238, 196];
  const base = [mix(fur, warm, .55), mix(fur, warm, .42), mix(fur, warm, .3), mix(fur, warm, .19), mix(fur, warm, .09), fur, mix(fur, st, .15), mix(fur, st, .3), mix(fur, st, .45), mix(fur, st, .62), st, mix(st, ln, .5), ln, hex(c.ink),
    far, mix(far, st, .5), cr, mix(cr, fur, .22), mix(cr, fur, .45), mix(cr, st, .45), [90, 30, 38], [224, 126, 138]];
  const acc = c.point || c.patch;
  if (acc) { const a = hex(acc); base.push(mix(a, warm, .35), mix(a, warm, .15), a, mix(a, ln, .35), mix(a, fur, .5)); }
  KEEP = base.length; UNLIT = [KEEP, KEEP + 1, KEEP + 2, KEEP + 6, KEEP + 7, KEEP + 8]; PINK = [KEEP + 3, KEEP + 4];
  return [...base, hex(c.eye), hex(c.eyeEdge), hex(c.pupil), hex(c.nose), hex(c.ear), [255, 255, 255], hex(c.heart), [143, 163, 187], hex(c.eyeLight)];
}
let DITHER = 0;

// Piksel kare: kedi 4 kat büyük, çizgisiz ve gölgesiz tek parça çizilir. Gölge bütün siluete birden verilir: kenardan
// uzaklık hacim gibi kullanılır, ışık üst-soldan. Sonra 4×4 ortalama, hafif desenli (Bayer) palet eşleme, tek kalan
// piksellerin temizlenmesi, komşu rengin koyusundan dış çizgi ve isteğe bağlı zemin temas gölgesi.
let _pix = null;
function pixBuffers(W) {
  const B = W * 4;
  if (_pix && _pix.W === W) return _pix;
  const big = document.createElement('canvas'); big.width = big.height = B;
  const bc = big.getContext('2d', { willReadFrequently: true });
  _pix = { W, B, big, bc, D: new Float32Array(B * B), Hm: new Float32Array(B * B), tmp: new Float32Array(B * B), lit: new Float32Array(B * B * 3), idx: new Int16Array(W * W), cl: new Int16Array(W * W) };
  return _pix;
}

function pixelate(f, c, shadow = false) {
  const W = CELL, B = W * 4, { bc, D, Hm, tmp, lit, idx, cl } = pixBuffers(W);
  bc.clearRect(0, 0, B, B);
  bc.save(); bc.scale(B / 96, B / 96); GLINTS = []; drawCat(bc, f, c); bc.restore();
  const src = bc.getImageData(0, 0, B, B).data;
  // kenar uzaklığı (chamfer)
  for (let i = 0; i < B * B; i++) D[i] = src[i * 4 + 3] > 128 ? 1e6 : 0;
  for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
    const i = y * B + x; if (!D[i]) continue;
    let v = D[i];
    if (x > 0) v = Math.min(v, D[i - 1] + 1); if (y > 0) v = Math.min(v, D[i - B] + 1);
    if (x > 0 && y > 0) v = Math.min(v, D[i - B - 1] + 1.41); if (x < B - 1 && y > 0) v = Math.min(v, D[i - B + 1] + 1.41);
    D[i] = x === 0 || y === 0 ? 1 : v;
  }
  for (let y = B - 1; y >= 0; y--) for (let x = B - 1; x >= 0; x--) {
    const i = y * B + x; if (!D[i]) continue;
    let v = D[i];
    if (x < B - 1) v = Math.min(v, D[i + 1] + 1); if (y < B - 1) v = Math.min(v, D[i + B] + 1);
    if (x < B - 1 && y < B - 1) v = Math.min(v, D[i + B + 1] + 1.41); if (x > 0 && y < B - 1) v = Math.min(v, D[i + B - 1] + 1.41);
    D[i] = v;
  }
  const u = B / 256, st = Math.round(2 * u);           // gölge ölçüleri 64'lük hücreye göre ayarlandı
  // yükseklik alanı üç kez kutu bulanıklığından geçer (gaussa yakın; dikdörtgen ışık lekesi kalmaz): gölge geçişleri yumuşak, köşe kırığı yok
  for (let i = 0; i < B * B; i++) Hm[i] = D[i] ? Math.sqrt(Math.min(D[i] / u, 36)) : 0;
  const R = Math.round(3 * u);
  for (let pass = 0; pass < 3; pass++) {
    for (let y = 0; y < B; y++) { let acc = 0; for (let x = -R; x < B; x++) { if (x + R < B) acc += Hm[y * B + x + R]; if (x - R - 1 >= 0) acc -= Hm[y * B + x - R - 1]; if (x >= 0) tmp[y * B + x] = acc / (2 * R + 1); } }
    for (let x = 0; x < B; x++) { let acc = 0; for (let y = -R; y < B; y++) { if (y + R < B) acc += tmp[(y + R) * B + x]; if (y - R - 1 >= 0) acc -= tmp[(y - R - 1) * B + x]; if (y >= 0) Hm[y * B + x] = acc / (2 * R + 1); } }
  }
  const L = [-.45, -.8, .55], warm = [255, 238, 196];
  lit.fill(0);
  for (let y = st; y < B - st; y++) for (let x = st; x < B - st; x++) {
    const i = y * B + x; if (!D[i]) continue;
    const gx = (Hm[i + st] - Hm[i - st]) * 2.8 / st, gy = (Hm[i + st * B] - Hm[i - st * B]) * 2.8 / st, n = 1 / Math.hypot(gx, gy, 1);
    const lam = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) * n);
    const k = .78 + .42 * lam;                       // 0.78 gölge … 1.2 ışık
    for (let ch = 0; ch < 3; ch++) {
      const v = src[i * 4 + ch];
      lit[i * 3 + ch] = k <= 1 ? v * k : v + (warm[ch] - v) * (k - 1) * .9;
    }
  }
  const PAL = pixelPalette(c), plen = PAL.length, bayer = [0, 2, 3, 1];
  const palR = new Uint8Array(plen), palG = new Uint8Array(plen), palB = new Uint8Array(plen);
  for (let k = 0; k < plen; k++) { palR[k] = PAL[k][0]; palG[k] = PAL[k][1]; palB[k] = PAL[k][2]; }
  const pink0 = PINK[0], pink1 = PINK[1];
  idx.fill(-1);
  let nearD = 0;
  const near = (r, g, b, skipPink) => {
    let best = 0, bd = 1e9;
    for (let k = 0; k < plen; k++) {
      if (skipPink && (k === pink0 || k === pink1)) continue;
      const dr = r - palR[k], dg = g - palG[k], db = b - palB[k];
      const dd = dr * dr * 2 + dg * dg * 4 + db * db * 3;
      if (dd < bd) { bd = dd; best = k; }
    }
    nearD = bd;
    return best;
  };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0, r0 = 0, g0 = 0, b0 = 0;
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) {
      const i = (y * 4 + yy) * B + x * 4 + xx; if (src[i * 4 + 3] < 128) continue;
      r += lit[i * 3]; g += lit[i * 3 + 1]; b += lit[i * 3 + 2]; n++;
      r0 += src[i * 4]; g0 += src[i * 4 + 1]; b0 += src[i * 4 + 2];
    }
    if (n < 8) continue;
    const raw = near(r0 / n, g0 / n, b0 / n, false);
    if ((raw === KEEP || raw === KEEP + 1 || raw === KEEP + 2 || raw === KEEP + 6 || raw === KEEP + 7 || raw === KEEP + 8) && nearD < 2500) {
      idx[y * W + x] = raw; continue;   // göz ve efektler gölgelenmez (yalnız gerçekten o renkse)
    }
    const dz = (bayer[(y & 1) * 2 + (x & 1)] - 1.5) * DITHER;
    idx[y * W + x] = near(r / n + dz, g / n + dz, b / n + dz, !(raw === pink0 || raw === pink1));   // pembe yalnız burun ve kulak içinde
  }
  // yalnız kalan pikseller: dört komşusundan çoğunun rengine döner
  cl.set(idx);
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x, v = idx[p]; if (v < 0 || v >= KEEP) continue;
    const a = idx[p - 1], b = idx[p + 1], c0 = idx[p - W], d0 = idx[p + W];
    if (a === v || b === v || c0 === v || d0 === v) continue;
    let cand = -1;
    if (a >= 0 && ((a === b && a === c0) || (a === b && a === d0) || (a === c0 && a === d0))) cand = a;
    else if (b >= 0 && b === c0 && b === d0) cand = b;
    if (cand >= 0) cl[p] = cand;
  }
  // göz parıltısı: yetişkinde tek, yavruda iki piksel beyaz
  for (const [gx, gy] of GLINTS) { const x = Math.floor(gx / 4), y = Math.floor(gy / 4); for (const [dx, dy] of KITTEN ? [[0, 0], [0, 1]] : [[0, 0]]) { const p = (y + dy) * W + x + dx; if (cl[p] >= 0) cl[p] = KEEP + 5; } }
  const img = new ImageData(W, W), d = img.data;
  for (let p = 0; p < W * W; p++) if (cl[p] >= 0) { const q = cl[p], p4 = p * 4; d[p4] = palR[q]; d[p4 + 1] = palG[q]; d[p4 + 2] = palB[q]; d[p4 + 3] = 255; }
  // dış çizgi: içerideki komşu rengin koyusu (koyu tüylerde görev çubuğunda erimesin diye hafif soğuk kenar)
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (cl[p] >= 0) continue;
    const nb0 = x > 0 && cl[p - 1] >= 0 ? cl[p - 1]
      : x < W - 1 && cl[p + 1] >= 0 ? cl[p + 1]
      : y > 0 && cl[p - W] >= 0 ? cl[p - W]
      : y < W - 1 && cl[p + W] >= 0 ? cl[p + W] : -1;
    if (nb0 < 0) continue;
    const p4 = p * 4, r = palR[nb0], g = palG[nb0], b = palB[nb0];
    if (r * 0.299 + g * 0.587 + b * 0.114 < 58) {
      d[p4] = 68; d[p4 + 1] = 74; d[p4 + 2] = 84; d[p4 + 3] = 255;
    } else {
      const k = near(r * .42, g * .42, b * .42, false);
      d[p4] = palR[k]; d[p4 + 1] = palG[k]; d[p4 + 2] = palB[k]; d[p4 + 3] = 255;
    }
  }
  // zemin temas gölgesi: yalnızca yerdeyken ve ayak bandında kedi varsa
  if (shadow) {
    let minX = W, maxX = -1;
    for (let y = 114; y <= 120; y++) for (let x = 0; x < W; x++) if (cl[y * W + x] >= 0) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
    if (maxX >= minX) {
      const cx = (minX + maxX) / 2, cy = 117.8, rx = Math.max(8, (maxX - minX) / 2 + 2), ry = 2.1;
      const x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(W - 1, Math.ceil(cx + rx));
      for (let y = 115; y <= 121; y++) for (let x = x0; x <= x1; x++) {
        const p4 = (y * W + x) * 4; if (d[p4 + 3] !== 0) continue;
        const dist = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (dist <= 0.52) { d[p4] = 12; d[p4 + 1] = 16; d[p4 + 2] = 24; d[p4 + 3] = 58; }
        else if (dist <= 1.0) { d[p4] = 12; d[p4 + 1] = 16; d[p4 + 2] = 24; d[p4 + 3] = 28; }
      }
    }
  }
  return img;
}

function renderFrame(name, i, coat = 'mainecoon', kitten = false) {
  const c = COATS[coat], a = ANIMS[name], f0 = POSES[name](i / a.frames), fix = a.anchor || [48, GROUND];
  KITTEN = kitten;
  const f = kitten ? kittenPose(f0, fix[0], fix[1], name === 'held') : f0;
  const cv = document.createElement('canvas'); cv.width = cv.height = CELL;
  cv.getContext('2d').putImageData(pixelate(f, c, name !== 'held' && name !== 'fall' && name !== 'jump'), 0, 0);
  return cv;
}

// Satır başına bir animasyon; sütunlar kareler
function buildSheet(coat = 'mainecoon', kitten = false) {
  const names = Object.keys(ANIMS), cell = CELL;
  const cols = Math.max(...names.map(n => ANIMS[n].frames));
  const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = names.length * cell;
  const ctx = cv.getContext('2d');
  names.forEach((n, r) => { for (let i = 0; i < ANIMS[n].frames; i++) ctx.drawImage(renderFrame(n, i, coat, kitten), i * cell, r * cell); });
  return cv;
}

// Ayar penceresi küçük resimleri için tek şerit (üst: yetişkin walk[0], alt: yavru walk[0])
function buildThumbs() {
  const coats = Object.keys(COATS), cv = document.createElement('canvas');
  cv.width = coats.length * CELL; cv.height = 2 * CELL;
  const ctx = cv.getContext('2d');
  coats.forEach((coat, x) => {
    ctx.drawImage(renderFrame('walk', 0, coat, false), x * CELL, 0);
    ctx.drawImage(renderFrame('walk', 0, coat, true), x * CELL, CELL);
  });
  return cv;
}

// Cinse göre tepsi simgesi şeridi
function buildIconStrip(size = 32) {
  const coats = Object.keys(COATS), cv = document.createElement('canvas');
  cv.width = coats.length * size; cv.height = size;
  const ctx = cv.getContext('2d');
  coats.forEach((coat, i) => ctx.drawImage(drawIcon(size, coat), i * size, 0));
  return cv;
}

// Ana programın okuduğu tanım
function petJson() {
  const anims = {};
  Object.keys(ANIMS).forEach((n, r) => { anims[n] = Object.assign({ row: r }, ANIMS[n]); });
  return {
    id: 'cat', name: { tr: 'Kedi', en: 'Cat' }, logical: 96, feet: [48, GROUND],
    cell: CELL, coats: Object.keys(COATS), kitten: KITTEN_SCALE,
    anims,
  };
}

// Tepsi ve uygulama simgesi: önden kedi başı; coatName verilirse o cinsin renk ve kulak biçimiyle
function drawIcon(size, coatName) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), c = coatName && COATS[coatName] ? COATS[coatName] : CAT_COLORS;
  const br = coatName ? Object.assign({}, BREED_BASE, BREED[coatName] || {}) : BREED_BASE;
  const s = size / 32, big = size >= 24, pt = br.pattern === 'point', tux = br.pattern === 'tuxedo', van = br.pattern === 'van';
  ctx.scale(s, s);
  const lw = size <= 16 ? 2 : size <= 32 ? 1.6 : 1.1;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const wide = br.earWide || 0, ck = (1 - br.cheek) * 3.2;
  const tipY = br.fold ? 6.6 : br.ear > 1.35 ? .8 : br.ear > 1.15 ? 1.2 : br.ear < .8 ? 4.4 : 2.2;
  const tipX = br.fold ? 8.2 : wide ? 2.5 : br.ear > 1.15 ? 4.2 : 5.2;
  const head = () => {
    ctx.beginPath();
    if (br.fold) {
      ctx.moveTo(3.8 + ck * .4, 13.4);
      ctx.quadraticCurveTo(3.8, 7.6, 8.2, 6.8); ctx.quadraticCurveTo(11, 6.4, 12.2, 7.4);
      ctx.quadraticCurveTo(16, 6.4, 19.8, 7.4);
      ctx.quadraticCurveTo(21, 6.4, 23.8, 6.8); ctx.quadraticCurveTo(28.2, 7.6, 28.2 - ck * .4, 13.4);
    } else {
      ctx.moveTo(4.2 + ck * .45, 13);                              // sol kulak
      ctx.quadraticCurveTo(3.2 - wide * 2.5, 5.2, tipX, tipY); ctx.quadraticCurveTo(9.6, 4.6, 12, 7.4);
      ctx.quadraticCurveTo(16, 6.2, 20, 7.4);                       // alın
      ctx.quadraticCurveTo(22.4, 4.6, 32 - tipX, tipY); ctx.quadraticCurveTo(28.8 + wide * 2.5, 5.2, 27.8 - ck * .45, 13);   // sağ kulak
    }
    ctx.quadraticCurveTo(31.2 - ck * .65, 19, 28.4 - ck * 1.1, 24.6); ctx.quadraticCurveTo(24 - ck * .9, 30.6, 16, 30.6);  // yanak, çene
    ctx.quadraticCurveTo(8 + ck * .9, 30.6, 3.6 + ck * 1.1, 24.6); ctx.quadraticCurveTo(.8 + ck * .65, 19, 4.2 + ck * .45, 13);
    ctx.closePath();
  };
  head();
  const g = ctx.createRadialGradient(13, 13, 2, 16, 18, 17);
  g.addColorStop(0, coatName ? mixHex(c.fur, '#ffffff', .22) : '#f6a85a'); g.addColorStop(1, c.fur);
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); head(); ctx.clip();
  if (pt) {
    ctx.fillStyle = c.point;
    ctx.fillRect(0, 0, 12.5, 11.5); ctx.fillRect(19.5, 0, 12.5, 11.5);   // koyu kulaklar
  } else if (van) {
    ctx.fillStyle = c.patch;
    ctx.beginPath(); ctx.ellipse(7.5, 6.5, 5.5, 5, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.beginPath(); ctx.ellipse(24.5, 6.5, 5.5, 5, 0, 0, 2 * Math.PI); ctx.fill();
  }
  if (big) {
    if (!br.fold) {
      const iw = wide ? 1.5 : 0;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(16 + dir * (8.6 - iw), 6.8); ctx.quadraticCurveTo(16 + dir * (10.4 + iw), tipY + 2.2, 16 + dir * (16 - tipX - .6), tipY + 1.5); ctx.quadraticCurveTo(16 + dir * (7.4 - iw * .5), 5.2, 16 + dir * (6.6 - iw * .5), 7.8); ctx.closePath(); ctx.fillStyle = pt ? c.point : c.ear; ctx.fill(); }
    } else {
      ctx.strokeStyle = c.line; ctx.lineWidth = 1.1;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.moveTo(16 + dir * 11, 10.5); ctx.quadraticCurveTo(16 + dir * 8.5, 8.2, 16 + dir * 4.5, 8.6); ctx.stroke(); }
    }
    if (br.earTip) {
      ctx.fillStyle = c.stripe;
      for (const dir of [-1, 1]) { ctx.beginPath(); ctx.arc(16 + dir * (16 - tipX - .3), tipY + .6, 2.3, 0, 2 * Math.PI); ctx.fill(); }
    }
    if (br.pattern === 'skin') {
      ctx.strokeStyle = c.stripe; ctx.lineWidth = 1.05; ctx.globalAlpha = .72;
      for (const [ry, dy] of [[9.8, 1.3], [11.9, 1.1], [13.9, .8]]) { ctx.beginPath(); ctx.moveTo(12.2, ry); ctx.quadraticCurveTo(16, ry - dy, 19.8, ry); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    if (br.sheen) {
      ctx.strokeStyle = c.cream; ctx.lineWidth = 1.5; ctx.globalAlpha = .45;
      ctx.beginPath(); ctx.moveTo(11, 8.6); ctx.quadraticCurveTo(16, 6.8, 21, 8.6); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (!coatName || br.pattern === 'tabby' || br.pattern === 'rosette') {
      ctx.strokeStyle = c.stripe; ctx.lineWidth = 1.5;
      [[13.2, 8, 13.8, 11.4], [16, 7.6, 16, 11.8], [18.8, 8, 18.2, 11.4]].forEach(([a, b, d, e]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(d, e); ctx.stroke(); });
      [[1.5, 19, 5.5, 19.6], [1.8, 22.4, 5.6, 22]].forEach(([a, b, d, e]) => { for (const m of [0, 1]) { ctx.beginPath(); ctx.moveTo(m ? 32 - a : a, b); ctx.lineTo(m ? 32 - d : d, e); ctx.stroke(); } });
    }
  }
  if (pt) {
    const mg = ctx.createRadialGradient(16, 20.5, 2, 16, 20.5, 11);
    mg.addColorStop(0, c.point); mg.addColorStop(.65, c.point); mg.addColorStop(1, fade(c.point));
    ctx.fillStyle = mg; ctx.fillRect(4, 10, 24, 21);
    if (br.mitted) { ctx.beginPath(); ctx.ellipse(16, 27.6, 5.4, 3.2, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill(); }
  } else if (tux) {
    ctx.beginPath(); ctx.ellipse(16, 26, 9.6, 6.2, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill();
    ctx.beginPath(); ctx.moveTo(16, 15.5); ctx.lineTo(13, 23); ctx.lineTo(19, 23); ctx.closePath(); ctx.fill();
  } else if (br.pattern !== 'skin') {
    ctx.beginPath(); ctx.ellipse(16, 25.4, 7.4, 5.2, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill();   // açık renk ağız
  }
  ctx.restore();
  const furRgb = hex(c.fur), furLum = furRgb[0] * 0.299 + furRgb[1] * 0.587 + furRgb[2] * 0.114;
  head(); ctx.strokeStyle = furLum < 58 ? '#565e6d' : c.ink; ctx.lineWidth = lw; ctx.stroke();
  if (br.tufts && big) {
    ctx.fillStyle = c.stripe;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(16 + dir * (16 - tipX - 1.3), tipY + .7);
      ctx.quadraticCurveTo(16 + dir * (16 - tipX + .4), tipY - 1.5, 16 + dir * (16 - tipX + 1.2), tipY - 2.1);
      ctx.quadraticCurveTo(16 + dir * (16 - tipX + .3), tipY - .3, 16 + dir * (16 - tipX + .8), tipY + 1.4);
      ctx.closePath(); ctx.fill();
    }
  }
  // iri gözler, beyaz parıltı (Van kedisi çift renkli göz: mavi + kehribar)
  const erx = br.roundEye && big ? 3.7 : 3.3, ery = br.roundEye && big ? 4.0 : 3.7;
  for (const x of [10.4, 21.6]) {
    const eyeCol = coatName === 'van' && x < 16 ? '#5ca2e8' : c.eye;
    ctx.beginPath(); ctx.ellipse(x, 18.2, erx, ery, 0, 0, 2 * Math.PI); ctx.fillStyle = big ? eyeCol : c.ink; ctx.fill();
    if (br.eyeliner && big) { ctx.strokeStyle = c.ink; ctx.lineWidth = .75; ctx.stroke(); }
    if (big) { ctx.beginPath(); ctx.ellipse(x + .3, 18.4, 2, 3, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill(); }
    ctx.beginPath(); ctx.arc(x + 1.2, 16.6, size <= 16 ? 1.1 : .95, 0, 2 * Math.PI); ctx.fillStyle = '#fff'; ctx.fill();
  }
  // burun ve ağız (İran kedisinde burun gözlere daha yakın)
  const ny = br.flat && big ? -1.4 : 0;
  ctx.beginPath(); ctx.moveTo(14.4, 22.6 + ny); ctx.quadraticCurveTo(16, 21.9 + ny, 17.6, 22.6 + ny); ctx.quadraticCurveTo(16.8, 24.2 + ny, 16, 24.4 + ny); ctx.quadraticCurveTo(15.2, 24.2 + ny, 14.4, 22.6 + ny); ctx.closePath();
  ctx.fillStyle = c.nose; ctx.fill();
  if (big) { ctx.beginPath(); ctx.moveTo(16, 24.4 + ny); ctx.lineTo(16, 25.4 + ny * .5); ctx.moveTo(13.6, 25.6 + ny * .4); ctx.quadraticCurveTo(14.8, 26.8 + ny * .4, 16, 25.4 + ny * .5); ctx.quadraticCurveTo(17.2, 26.8 + ny * .4, 18.4, 25.6 + ny * .4); ctx.strokeStyle = c.ink; ctx.lineWidth = .9; ctx.stroke(); }
  return cv;
}

if (typeof window !== 'undefined') Object.assign(window, { CAT_COLORS, COATS, ANIMS, POSES, drawCat, renderFrame, buildSheet, buildThumbs, buildIconStrip, petJson, drawIcon });
