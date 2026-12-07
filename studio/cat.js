// Tarçın: yandan görünüşlü turuncu tekir kedi. Tek bir iskelet (omurga, üç eklemli bacaklar, baş, kuyruk) her kare için
// pozlanır ve tuvale çizilir: yumuşak siluetler, gölge ve ışık, tekir çizgileri. Yüksek çözünürlüklü sayfa bu çizimin
// kendisidir; piksel sayfa aynı çizimin küçültülüp gölge tonlu bir palete oturtulmuş hâlidir.
// Koordinatlar 96×96 mantıksal hücrededir, kedi sağa bakar, zemin y=88.

// Tüy renkleri: her biri ayrı sprite sayfası olarak üretilir (pets/cat/<tarz>-<renk>.png)
const SHARED = { pupil: '#1d1208', white: '#ffffff', heart: '#e8475a' };
const COATS = {
  orange: Object.assign({ fur: '#e8913f', far: '#c97633', stripe: '#a9531a', cream: '#f7e0bb', line: '#6e3512', ink: '#4a2812', shadow: '110,45,8',
    eye: '#c9d649', eyeLight: '#e9e98a', eyeEdge: '#7f9a24', nose: '#d98585', ear: '#e9a493' }, SHARED),
  gray: Object.assign({ fur: '#9a9ea6', far: '#7f838b', stripe: '#4c5058', cream: '#e8e6e1', line: '#33363c', ink: '#222428', shadow: '30,34,44',
    eye: '#9fd36a', eyeLight: '#d8f0a8', eyeEdge: '#4f8a2a', nose: '#c98a8f', ear: '#d9a3a3' }, SHARED),
  black: Object.assign({ fur: '#3a3637', far: '#2a2728', stripe: '#232021', cream: '#4d4849', line: '#151313', ink: '#0d0c0c', shadow: '0,0,0',
    eye: '#e8c23a', eyeLight: '#fbe98f', eyeEdge: '#a8741a', nose: '#6b4a4e', ear: '#7a5a5c' }, SHARED),
  cream: Object.assign({ fur: '#f0e2cb', far: '#d8c7ab', stripe: '#d1b087', cream: '#fcf8f1', line: '#8a7458', ink: '#5a4a38', shadow: '120,90,50',
    eye: '#8cc4ea', eyeLight: '#d4ecfa', eyeEdge: '#3f7fb0', nose: '#e39a9a', ear: '#f0b2a8' }, SHARED),
};
const CAT_COLORS = COATS.orange;
const fade = hex => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},0)`;
let SHADOW = CAT_COLORS.shadow;   // gölge tonu: drawCat o anki renge göre ayarlar
const GROUND = 88;
let PX = false;   // piksel çizimi: ince ayrıntı (bıyık, kulak tüyü) çizilmez, göz iri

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
function solid(ctx, build, fill, c, outline = .9) {
  if (outline > 0 && !PX) { ctx.beginPath(); build(outline); ctx.fillStyle = c.line; ctx.fill(); }
  // piksel çizimde çizgi yerine altındaki parçaya düşen yumuşak temas gölgesi
  if (outline > 0 && PX) { ctx.save(); ctx.filter = 'blur(1.2px)'; ctx.beginPath(); build(1.1); ctx.fillStyle = `rgba(${SHADOW},.45)`; ctx.fill(); ctx.restore(); }
  ctx.beginPath(); build(0); ctx.fillStyle = fill; ctx.fill();
}

// Parçanın içinde üstte ışık, altta gölge
function shade(ctx, build, top, bottom, strength = 1) {
  if (PX) return;   // piksel çizimde gölge bütün kediye birden verilir (pixelate)
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  const g = ctx.createLinearGradient(top.x, top.y, bottom.x, bottom.y);
  g.addColorStop(0, `rgba(255,236,200,${.38 * strength})`); g.addColorStop(.35, 'rgba(255,236,200,0)');
  g.addColorStop(.6, `rgba(${SHADOW},0)`); g.addColorStop(1, `rgba(${SHADOW},${.45 * strength})`);
  ctx.fillStyle = g; ctx.fillRect(-40, -40, 180, 180);
  ctx.restore();
}

// Uçlara doğru incelen tekir çizgisi (mercek biçimi)
function stripe(ctx, from, to, w, bulge, c, alpha = .62) {
  const d = sub(to, from), n = norm(P(-d.y, d.x)), m = add(mul(add(from, to), .5), mul(n, bulge));
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(m.x + n.x * w, m.y + n.y * w, to.x, to.y);
  ctx.quadraticCurveTo(m.x - n.x * w, m.y - n.y * w, from.x, from.y);
  ctx.fillStyle = c.stripe; ctx.globalAlpha = PX ? Math.min(1, alpha * 1.35) : alpha; ctx.fill(); ctx.globalAlpha = 1;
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
  return { pts: [hip, kn, hock, paw], prof, toeRot: up + f * .7 };
}

function drawLeg(ctx, L, near, c) {
  const toe = L.pts[3];
  const build = o => {
    // eklem yumruları olmadan, baştan uca incelen tek parça hat
    const pr = L.prof, n = pr.length, left = [], right = [];
    pr.forEach(([p, w], i) => {
      const d = norm(sub(pr[Math.min(n - 1, i + 1)][0], pr[Math.max(0, i - 1)][0])), nn = P(-d.y, d.x);
      left.push(add(p, mul(nn, w + o))); right.push(add(p, mul(nn, -(w + o))));
    });
    let loop = [...left, ...right.reverse()], area = 0;
    loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; area += p.x * q.y - q.x * p.y; });
    if (area < 0) loop = loop.reverse();             // pati elipsiyle aynı yön: birleşim delik bırakmasın
    spline(ctx, loop, true);
    const e = add(toe, rot(P(1.4, -1.3), L.toeRot));
    ctx.moveTo(e.x + 4.1 + o, e.y); ctx.ellipse(e.x, e.y, 4.1 + o, 2.5 + o, L.toeRot, 0, 2 * Math.PI);
  };
  solid(ctx, build, near ? c.fur : c.far, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  // üst bacakta ve incikte tekir halkaları
  const ring = (a, b, k, w, half) => {
    const p = add(mul(b, k), mul(a, 1 - k)), d = norm(sub(b, a)), n = P(-d.y, d.x);
    stripe(ctx, add(p, mul(n, half)), add(p, mul(n, -half)), w, 1.2, c, near ? .5 : .35);
  };
  ring(L.pts[0], L.pts[1], .45, 1.3, 10); ring(L.pts[0], L.pts[1], .75, 1.1, 8);
  if (!PX) ring(L.pts[1], L.pts[2], .5, .9, 6);
  ctx.restore();
  shade(ctx, build, P(L.pts[0].x - 4, L.pts[0].y - 8), P(toe.x + 4, toe.y), near ? .8 : 1.2);
}

// ---- Gövde: omurga boyunca sırt ve karın kalınlığı değişen siluet ----

function bodyShape(f) {
  const d = norm(sub(f.sho, f.hip)), up = P(d.y, -d.x), L = len(sub(f.sho, f.hip)), arch = f.arch || 0;
  const at = (t, extra = 0) => add(add(f.hip, mul(d, L * t)), mul(up, extra + Math.sin(Math.max(0, Math.min(1, (t + .1) / 1.2)) * Math.PI) * arch));
  // [omurgadaki konum, sırt kalınlığı, karın kalınlığı]: sağrı, arka bacak önünde sarkan karın derisi, göğüs, omuz, boyun
  const spine = [[-.1, 12.4, 11.5], [.3, 11, 12.8], [.72, 11.6, 14.2], [1.06, 10, 12], [1.3, 7.8, 7.6]];
  const top = spine.map(([t, rt]) => at(t, rt)), bot = spine.map(([t, , rb]) => at(t, -rb));
  const rump = add(at(-.36), mul(d, -2)), front = add(at(1.32), mul(d, 4));
  // karın kalınlığı omurga boyunca doğrusal ara değer
  const belly = t => { for (let i = 1; i < spine.length; i++) if (t <= spine[i][0]) { const [t0, , b0] = spine[i - 1], [t1, , b1] = spine[i]; return lerp(b0, b1, (t - t0) / (t1 - t0)); } return spine[spine.length - 1][2]; };
  return { pts: [rump, ...top, front, ...bot.reverse()], d, up, at, top, belly };
}

function drawBody(ctx, f, c) {
  const B = bodyShape(f), m = B.at(.5);
  // karın altında ve göğüste yuvarlak tüy kümeleri (sivri uç yok): kenardan hafifçe taşan küçük daireler
  const clumps = [];
  for (let t = .12; t < 1.2; t += .085) clumps.push([B.at(t, -(B.belly(t) - 1.3)), 2.3 + (t > .85 ? .4 : 0)]);
  const build = o => {
    spline(ctx, o ? B.pts.map(p => add(p, mul(norm(sub(p, m)), o))) : B.pts, true);
    for (const [p, r] of clumps) { ctx.moveTo(p.x + r + o, p.y); ctx.arc(p.x, p.y, r + o, 0, 2 * Math.PI); }
  };
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  // karın ve göğüs açık renk, yumuşak geçişli
  const belly = B.at(.6, -13);
  ctx.save(); ctx.translate(belly.x, belly.y); ctx.rotate(Math.atan2(B.d.y, B.d.x)); ctx.scale(1.9, .6);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 16);
  g.addColorStop(0, c.cream); g.addColorStop(.55, c.cream); g.addColorStop(1, fade(c.cream));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 16, 0, 2 * Math.PI); ctx.fill(); ctx.restore();
  const chest = B.at(1.15, -7), g2 = ctx.createRadialGradient(chest.x, chest.y, 1, chest.x, chest.y, 9);
  g2.addColorStop(0, c.cream); g2.addColorStop(.4, c.cream); g2.addColorStop(1, fade(c.cream)); ctx.fillStyle = g2; ctx.fillRect(chest.x - 10, chest.y - 10, 20, 20);
  // sırttan böğre inen tekir çizgileri
  const n = PX ? 6 : 8;
  for (let i = 0; i < n; i++) {
    const t = -.15 + i * (1.15 / (n - 1));
    stripe(ctx, B.at(t, 14), B.at(t - .07, -2 - (i % 3) * 2.5), PX ? 1.8 : 1.5, -2.5 + (i % 2) * 1.6, c, PX ? .42 : .55);
  }
  // sırt boyunca koyu şerit
  ctx.beginPath(); spline(ctx, B.top.slice(0, 4).map(p => add(p, mul(B.up, -1.3))), false);
  ctx.strokeStyle = c.stripe; ctx.globalAlpha = .45; ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.stroke(); ctx.globalAlpha = 1;
  ctx.restore();
  shade(ctx, build, B.at(.5, 14), B.at(.5, -14));
}

// ---- Baş: yuvarlak kafatası, öne çıkık ağız, yanak tüyleri; sağa bakar ----

function headBuild(ctx, o) {
  const el = (x, y, rx, ry, r = 0) => { ctx.moveTo(x + rx + o, y); ctx.ellipse(x, y, rx + o, ry + o, r, 0, 2 * Math.PI); };
  el(0, -.5, 9.8, 9.4);      // yuvarlak kafatası
  el(-2.4, 4.4, 10.6, 7.6);  // dolgun yanaklar
  el(-5.5, 6.8, 7.4, 5.6);   // yanaktan boyuna inen yumuşak yaka
  el(6.6, 3.6, 4.6, 3.8);    // kısa ağız
  el(7.4, 4.4, 3.2, 2.6);    // bıyık yastıkları
  el(5.6, 6.8, 3, 2);        // çene
}

function ear(ctx, x, y, tilt, col, c, inner) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  const build = o => { ctx.moveTo(-6.2 - o, 2); ctx.quadraticCurveTo(-5, -5.4, -.8, -9.8 - o); ctx.quadraticCurveTo(3.6, -4.6, 6.2 + o, 2); ctx.closePath(); };   // geniş tabanlı, kısa
  solid(ctx, build, col, c);
  if (inner) {
    ctx.beginPath(); ctx.moveTo(-3.6, 1); ctx.quadraticCurveTo(-3, -4, -.8, -7.2); ctx.quadraticCurveTo(2, -3.4, 3.6, 1); ctx.closePath();
    ctx.fillStyle = c.ear; ctx.fill();
    if (!PX) { ctx.strokeStyle = c.cream; ctx.lineWidth = .5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-1.5 + i * 1.3, 1); ctx.lineTo(-1 + i * .9, -4); ctx.stroke(); } }
  }
  ctx.restore();
}

function drawHead(ctx, h, c) {
  ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot || 0); ctx.scale(1.12, 1.12);   // kedi başı gövdeye göre iri
  ear(ctx, -5.5, -6, -.45, c.far, c, false);
  const build = o => headBuild(ctx, o);
  solid(ctx, build, c.fur, c);
  ear(ctx, 2, -7.2, .3, c.fur, c, true);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  ctx.fillStyle = c.fur; ctx.fillRect(-4, -9.5, 10, 4);   // kulak tabanı kafanın içinde kalsın
  const g = ctx.createRadialGradient(7.5, 5, 1, 7.5, 5, 7.5);
  g.addColorStop(0, c.cream); g.addColorStop(.55, c.cream); g.addColorStop(1, fade(c.cream));
  ctx.fillStyle = g; ctx.fillRect(-2, -4, 20, 16);
  // alında M çizgileri, yanakta çizgiler
  stripe(ctx, P(-2.5, -8.6), P(-1.6, -3.8), .9, .3, c, .7);
  stripe(ctx, P(.8, -9.1), P(1.2, -4.6), .9, 0, c, .7);
  stripe(ctx, P(3.8, -8.4), P(3.4, -4.6), .8, -.3, c, .65);
  stripe(ctx, P(-11, 1.5), P(-3.5, 2.8), 1, -.6, c, .55);
  stripe(ctx, P(-11, 5.5), P(-4.5, 6.2), .9, -.4, c, .5);
  stripe(ctx, P(-7.5, -4), P(-2.2, -1.2), .9, .8, c, .45);
  ctx.restore();
  shade(ctx, build, P(0, -10), P(0, 11), .8);
  // göz
  const ex = 4.2, ey = -1.8;
  if (h.eye === 'closed' || h.eye === 'happy') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = PX ? 1.6 : 1.1; ctx.lineCap = 'round';
    ctx.beginPath();
    if (h.eye === 'closed') { ctx.moveTo(ex - 3, ey + .2); ctx.quadraticCurveTo(ex, ey + 1.9, ex + 3, ey - .4); }
    else { ctx.moveTo(ex - 2.8, ey + 1); ctx.quadraticCurveTo(ex, ey - 2.2, ex + 2.8, ey + .8); }
    ctx.stroke();
  } else {
    const open = h.eye === 'wide' ? 1.25 : 1;
    const almond = () => { ctx.beginPath(); ctx.moveTo(ex - 3.6, ey + .4); ctx.quadraticCurveTo(ex - .4, ey - 4 * open, ex + 3.5, ey - .5); ctx.quadraticCurveTo(ex + .4, ey + 3 * open, ex - 3.6, ey + .4); ctx.closePath(); };   // iri, badem
    almond();
    if (PX) { ctx.fillStyle = c.eye; ctx.fill(); ctx.beginPath(); ctx.ellipse(ex + .7, ey - .3, 1.2, 2.2, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill(); }
    else {
      const ig = ctx.createRadialGradient(ex + .5, ey - .3, .3, ex + .5, ey - .3, 3.4);
      ig.addColorStop(0, c.eyeLight); ig.addColorStop(.55, c.eye); ig.addColorStop(1, c.eyeEdge);
      ctx.fillStyle = ig; ctx.fill();
      ctx.save(); almond(); ctx.clip();
      ctx.beginPath(); ctx.ellipse(ex + .7, ey - .3, h.eye === 'wide' ? 1.5 : .85, 2.6 * open, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill();
      ctx.fillStyle = 'rgba(60,30,5,.35)'; ctx.fillRect(ex - 4, ey - 4, 9, 2.2 * open);   // üst kapak gölgesi
      ctx.restore();
      ctx.beginPath(); ctx.arc(ex + 1.5, ey - 1.1, .65, 0, 2 * Math.PI); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
      almond(); ctx.strokeStyle = c.ink; ctx.lineWidth = .8; ctx.stroke();
    }
  }
  // burun, ağız, bıyık
  ctx.beginPath(); ctx.moveTo(10.6, 1); ctx.quadraticCurveTo(12.6, .9, 12.1, 2.4); ctx.quadraticCurveTo(11.4, 3.5, 10.4, 2.8); ctx.closePath();
  ctx.fillStyle = c.nose; ctx.fill();
  ctx.strokeStyle = c.line; ctx.lineWidth = .7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(11.1, 3.2); ctx.lineTo(10.9, 4.8); ctx.quadraticCurveTo(9.7, 6, 8.2, 5.5); ctx.stroke();
  if (h.tongue) { ctx.beginPath(); ctx.ellipse(10.5, 6.4, 1.4, 1.9, .3, 0, 2 * Math.PI); ctx.fillStyle = c.nose; ctx.fill(); }
  // bıyıklar (pikselde okunmaz, çizilmez)
  if (!PX) {
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = .4;
    for (const [dy, end] of [[-.6, -1.8], [.6, 1.2], [1.8, 4.2]]) { ctx.beginPath(); ctx.moveTo(9, 4 + dy * .5); ctx.quadraticCurveTo(13.5, 3.2 + dy, 17.5, end + 1.5); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(5, -6.5); ctx.quadraticCurveTo(8, -9.5, 11, -10); ctx.stroke();
  }
  ctx.restore();
}

// ---- Kuyruk: tabanda kalın, uca doğru incelir; halkalı, ucu koyu ----

function drawTail(ctx, t, c) {
  const pts = [t.base];
  for (const a of t.angles) { const p = pts[pts.length - 1]; pts.push(P(p.x + Math.cos(a) * t.seg, p.y + Math.sin(a) * t.seg)); }
  // Catmull-Rom ile sık örneklenmiş orta çizgi
  const n = pts.length, sm = [];
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) {
    const u = k / 4, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)];
    const cr = (a, b, cc, d) => .5 * (2 * b + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u * u + (-a + 3 * b - 3 * cc + d) * u * u * u);
    sm.push(P(cr(p0.x, p1.x, p2.x, p3.x), cr(p0.y, p1.y, p2.y, p3.y)));
  }
  sm.push(pts[n - 1]);
  const m = sm.length, rad = i => lerp(4.8, 3.2, i / (m - 1));   // kalın, uca doğru düzgün incelen kuyruk
  const build = o => { for (let i = 0; i < m - 1; i++) capsule(ctx, sm[i], rad(i) + o, sm[i + 1], rad(i + 1) + o); };
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  for (let i = 3; i < m - 2; i += PX ? 5 : 4) {
    const d = norm(sub(sm[i + 1], sm[i - 1])), nn = P(-d.y, d.x);
    stripe(ctx, add(sm[i], mul(nn, 5.5)), add(sm[i], mul(nn, -5.5)), 1.3, 0, c, .55);
  }
  const tip = sm[m - 1]; ctx.beginPath(); ctx.arc(tip.x, tip.y, 5, 0, 2 * Math.PI); ctx.fillStyle = c.stripe; ctx.globalAlpha = .8; ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  shade(ctx, build, P(0, 30), P(0, 96), .6);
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
  z(); ctx.strokeStyle = 'rgba(40,60,90,.7)'; ctx.lineWidth = PX ? 3.6 : 3.2; ctx.stroke();
  z(); ctx.strokeStyle = c.white; ctx.lineWidth = PX ? 2 : 1.6; ctx.stroke();
  ctx.restore();
}

// ---- Bütün kedi ----

function drawCat(ctx, f, c = CAT_COLORS) {
  SHADOW = c.shadow;
  ctx.save();
  if (f.curl) drawCurl(ctx, f, c);
  else {
    const B = bodyShape(f);
    const sh = f.shoJoint || B.at(1, -1), hp = f.hipJoint || B.at(.04, 1);
    const shF = add(sh, mul(B.d, -2.2)), hpF = add(hp, mul(B.d, -2.4)), legs = f.paws;
    if (legs.hf) drawLeg(ctx, hindLeg(hpF, legs.hf), false, c);
    if (legs.ff) drawLeg(ctx, frontLeg(shF, legs.ff), false, c);
    if (f.tail && !f.tailFront) drawTail(ctx, f.tail, c);
    drawBody(ctx, f, c);
    if (f.haunch) drawHaunch(ctx, f.haunch, c);
    else if (legs.hn) drawLeg(ctx, hindLeg(hp, legs.hn), true, c);
    if (legs.fn && !f.frontOverHead) drawLeg(ctx, frontLeg(sh, legs.fn), true, c);
    drawHead(ctx, f.head, c);
    if (legs.fn && f.frontOverHead) drawLeg(ctx, frontLeg(sh, legs.fn), true, c);
    if (f.tail && f.tailFront) drawTail(ctx, f.tail, c);
  }
  ctx.restore();
  if (f.heart) heart(ctx, f.heart.x, f.heart.y, f.heart.s, f.heart.a, c);
  if (f.zees) f.zees.forEach(z => zee(ctx, z.x, z.y, z.s, z.a, c));
}

// Otururken yakın arka bacak: iri uyluk ve yerde yatan ayak
function drawHaunch(ctx, h, c) {
  const build = o => {
    ctx.moveTo(h.x + h.rx + o, h.y); ctx.ellipse(h.x, h.y, h.rx + o, h.ry + o, h.rot || 0, 0, 2 * Math.PI);
    capsule(ctx, P(h.x + 3, h.y + h.ry - 4), 3.8 + o, h.foot, 3 + o);
    ctx.moveTo(h.foot.x + 5.5 + o, h.foot.y - 1.6); ctx.ellipse(h.foot.x + 1.6, h.foot.y - 1.6, 3.9 + o, 2.4 + o, 0, 0, 2 * Math.PI);
  };
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  for (let i = 0; i < 3; i++) {
    const a = -2.3 + i * .5;
    stripe(ctx, P(h.x + Math.cos(a) * (h.rx + 2), h.y + Math.sin(a) * (h.ry + 2)), P(h.x + Math.cos(a) * 4, h.y + Math.sin(a) * 4 + 2), 1.3, 2, c, .42);
  }
  ctx.restore();
  shade(ctx, build, P(h.x, h.y - h.ry), P(h.x, h.y + h.ry + 4), .9);
}

// Kıvrılıp uyuyan kedi: somun gövde, patilere dayanmış baş, önden dolanan kuyruk
function drawCurl(ctx, f, c) {
  const b = f.curl, m = P(b.x, b.y + 2);
  const pts = [P(b.x - 29.5, b.y + 4), P(b.x - 27, b.y - b.ry * .45), P(b.x - 19, b.y - b.ry + .5), P(b.x - 6, b.y - b.ry - 1.5), P(b.x + 10, b.y - b.ry), P(b.x + 24, b.y - 4.5), P(b.x + 26, b.y + 8), P(b.x, b.y + 11.8), P(b.x - 21, b.y + 11.5)];
  const build = o => spline(ctx, o ? pts.map(p => add(p, mul(norm(sub(p, m)), o))) : pts, true);
  solid(ctx, build, c.fur, c);
  ctx.save(); ctx.beginPath(); build(0); ctx.clip();
  for (let i = 0; i < 7; i++) { const x = b.x - 22 + i * 7.5, k = (i - 3) * .16; stripe(ctx, P(x - 2 + k * 6, b.y - b.ry - 2), P(x + 3 - k * 10, b.y + 3 + (i % 2) * 2), 1.5, -2 + (i % 2), c, .45); }
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 11, 22, 4, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.globalAlpha = .7; ctx.fill(); ctx.globalAlpha = 1;
  ctx.restore();
  shade(ctx, build, P(b.x, b.y - b.ry), P(b.x, b.y + 12));
  // kuyruk gövdenin önünden dolanır
  drawTail(ctx, { base: P(b.x - 24, b.y + 7), seg: 6.5, angles: [.25, .05, 0, -.02, -.05, -.15, -.35] }, c);
  // çenenin altında ön patiler
  for (const dx of [5, 0]) solid(ctx, o => { ctx.moveTo(b.x + 22 + dx + 4.5 + o, b.y + 9); ctx.ellipse(b.x + 22 + dx, b.y + 9, 4.5 + o, 2.7 + o, 0, 0, 2 * Math.PI); }, dx ? c.far : c.fur, c);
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
    const blink = t > .82 && t < .9;
    return standBase({ head: { x: 70, y: 49, rot: Math.sin(t * 2 * Math.PI) * .03, eye: blink ? 'closed' : 'open' }, tail: { base: P(23, 60), seg: 6.5, angles: tailWave(t, .22) } });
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
    const blink = t > .7 && t < .78, flick = Math.sin(t * 2 * Math.PI) * .4;
    return {
      hip: P(39, 75), sho: P(53, 56),
      shoJoint: P(54, 62), hipJoint: P(40, 79),
      head: { x: 59, y: 41, rot: Math.sin(t * 2 * Math.PI) * .03, eye: blink ? 'closed' : 'open' },
      paws: { ff: fp(61, GROUND), fn: fp(57.5, GROUND) },
      haunch: { x: 40, y: 76.5, rx: 14, ry: 11.6, rot: -.35, foot: P(51, 86.5) },
      tail: { base: P(27, 80), seg: 5.8, angles: [2.6, 1.3, .3, 0, -.05, -.15 + flick * .3, -.45 + flick] },
      tailFront: true,
    };
  },
  groom(t) {
    // oturup ön patiyi yalar: pati ağza kalkar, baş inip kalkar
    const k = Math.sin(t * 4 * Math.PI), f = POSES.sit(0);
    f.head = { x: 59, y: 43 + k * 1.2, rot: .38 + k * .08, eye: 'closed', tongue: k > 0 };
    f.paws = { ff: fp(61, GROUND), fn: fp(68, 50 + k * 1.5, 1, -1.9) };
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
    // ensesinden tutulmuş: gövde sarkar, sırt hafif kavis yapar; ön bacaklar gevşekçe öne sarkar, patiler düşük;
    // arka bacaklar sarkık, biri hafif bükük; kuyruk arkada aşağı iner. Sallanmayla uçlar gecikmeli oynar.
    const sw = Math.sin(t * 2 * Math.PI), lag = Math.sin(t * 2 * Math.PI - .9);
    return {
      hip: P(50, 62), sho: P(47.5, 35), arch: 3.2,
      shoJoint: P(52, 44), hipJoint: P(52, 63),
      head: { x: 53, y: 21, rot: .26 + sw * .02, eye: 'open' },
      paws: { ff: fp(58 + lag * .8, 66, .1), fn: fp(61.5 + lag * 1.2, 67, .1), hf: fp(63 + lag * .6, 83, .4, -.3), hn: fp(58 + lag * 1.2, 88, .15, -.1) },
      tail: { base: P(42, 70), seg: 4.4, angles: [2.05, 1.95 + lag * .1, 1.8 + lag * .15, 1.62 + lag * .2] },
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
    f.head = { x: 60, y: 40, rot: -.32 + k * .05, eye: 'wide' };
    f.tail.angles = [2.6, 1.3, .3, 0, -.05, -.15 + flick * .4, -.45 + flick];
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
  held: { frames: 8, fps: 8, loop: true, anchor: [41, 28] },
  fall: { frames: 4, fps: 10, loop: true },
  land: { frames: 4, fps: 14, loop: false },
  jump: { frames: 4, fps: 10, loop: true },
  watch: { frames: 8, fps: 6, loop: true },
  peek: { frames: 8, fps: 6, loop: true },
};

// ---- Sprite sayfası ----
// hd: 256 px hücre. pixel: 64 px hücre (pixelate).

const HDC = 256, PXC = 128;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
// Piksel paleti: tüy için açıktan (sıcak) koyuya rampa, uzak bacak tonları, krem rampası, göz, burun ve efekt renkleri
function pixelPalette(c) {
  const fur = hex(c.fur), st = hex(c.stripe), ln = hex(c.line), cr = hex(c.cream), far = hex(c.far), warm = [255, 238, 196];
  return [mix(fur, warm, .55), mix(fur, warm, .42), mix(fur, warm, .3), mix(fur, warm, .19), mix(fur, warm, .09), fur, mix(fur, st, .15), mix(fur, st, .3), mix(fur, st, .45), mix(fur, st, .62), st, mix(st, ln, .5), ln, hex(c.ink),
    far, mix(far, st, .5), cr, mix(cr, fur, .22), mix(cr, fur, .45), mix(cr, st, .45),
    hex(c.eye), hex(c.eyeEdge), hex(c.pupil), hex(c.nose), hex(c.ear), [255, 255, 255], hex(c.heart), [143, 163, 187]];
}
const KEEP = 20, UNLIT = [20, 21, 22, 26, 27];   // göz, göz kenarı, göz bebeği, kalp, uyku harfi
let DITHER = 0;   // paletteki bu sıradan sonraki renkler (göz, burun, efekt) temizlikte korunur

// Piksel kare: kedi 4 kat büyük, çizgisiz ve gölgesiz tek parça çizilir. Gölge bütün siluete birden verilir: kenardan
// uzaklık hacim gibi kullanılır, ışık üst-soldan. Sonra 4×4 ortalama, hafif desenli (Bayer) palet eşleme, tek kalan
// piksellerin temizlenmesi ve komşu rengin koyusundan dış çizgi.
function pixelate(f, c) {
  const W = PXC, B = W * 4;
  const big = document.createElement('canvas'); big.width = big.height = B;
  const bc = big.getContext('2d'); bc.scale(B / 96, B / 96); drawCat(bc, f, c);
  const src = bc.getImageData(0, 0, B, B).data;
  // kenar uzaklığı (chamfer)
  const D = new Float32Array(B * B);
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
  // yükseklik alanı iki kez kutu bulanıklığından geçer: gölge geçişleri yumuşak, köşe kırığı yok
  let Hm = new Float32Array(B * B);
  for (let i = 0; i < B * B; i++) Hm[i] = D[i] ? Math.sqrt(Math.min(D[i] / u, 36)) : 0;
  const R = Math.round(3 * u), tmp = new Float32Array(B * B);
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < B; y++) { let acc = 0; for (let x = -R; x < B; x++) { if (x + R < B) acc += Hm[y * B + x + R]; if (x - R - 1 >= 0) acc -= Hm[y * B + x - R - 1]; if (x >= 0) tmp[y * B + x] = acc / (2 * R + 1); } }
    for (let x = 0; x < B; x++) { let acc = 0; for (let y = -R; y < B; y++) { if (y + R < B) acc += tmp[(y + R) * B + x]; if (y - R - 1 >= 0) acc -= tmp[(y - R - 1) * B + x]; if (y >= 0) Hm[y * B + x] = acc / (2 * R + 1); } }
  }
  const H = i => Hm[i];
  const L = [-.45, -.8, .55], warm = [255, 238, 196];
  const lit = new Float32Array(B * B * 3);
  for (let y = st; y < B - st; y++) for (let x = st; x < B - st; x++) {
    const i = y * B + x; if (!D[i]) continue;
    const gx = (H(i + st) - H(i - st)) * 2.8 / st, gy = (H(i + st * B) - H(i - st * B)) * 2.8 / st, n = 1 / Math.hypot(gx, gy, 1);
    const lam = Math.max(0, (-gx * L[0] - gy * L[1] + L[2]) * n);
    const k = .78 + .42 * lam;                       // 0.78 gölge … 1.2 ışık
    for (let ch = 0; ch < 3; ch++) {
      const v = src[i * 4 + ch];
      lit[i * 3 + ch] = k <= 1 ? v * k : v + (warm[ch] - v) * (k - 1) * .9;
    }
  }
  const PAL = pixelPalette(c), idx = new Int16Array(W * W).fill(-1), bayer = [0, 2, 3, 1];
  let nearD = 0;
  const near = (r, g, b, skip = []) => { let best = 0, bd = 1e9; PAL.forEach((q, k) => { if (skip.includes(k)) return; const d = (r - q[0]) ** 2 * 2 + (g - q[1]) ** 2 * 4 + (b - q[2]) ** 2 * 3; if (d < bd) { bd = d; best = k; } }); nearD = bd; return best; };
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0, n = 0, r0 = 0, g0 = 0, b0 = 0;
    for (let yy = 0; yy < 4; yy++) for (let xx = 0; xx < 4; xx++) {
      const i = (y * 4 + yy) * B + x * 4 + xx; if (src[i * 4 + 3] < 128) continue;
      r += lit[i * 3]; g += lit[i * 3 + 1]; b += lit[i * 3 + 2]; n++;
      r0 += src[i * 4]; g0 += src[i * 4 + 1]; b0 += src[i * 4 + 2];
    }
    if (n < 8) continue;
    const raw = near(r0 / n, g0 / n, b0 / n);
    if (UNLIT.includes(raw) && nearD < 2500) { idx[y * W + x] = raw; continue; }   // göz ve efektler gölgelenmez (yalnız gerçekten o renkse)
    const dz = (bayer[(y & 1) * 2 + (x & 1)] - 1.5) * DITHER;
    idx[y * W + x] = near(r / n + dz, g / n + dz, b / n + dz, raw === 23 || raw === 24 ? [] : [23, 24]);   // pembe yalnız burun ve kulak içinde
  }
  // yalnız kalan pikseller: dört komşusundan çoğunun rengine döner
  const cl = Int16Array.from(idx);
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    const p = y * W + x, v = idx[p]; if (v < 0 || v >= KEEP) continue;
    const nb = [idx[p - 1], idx[p + 1], idx[p - W], idx[p + W]];
    if (nb.includes(v)) continue;
    const cnt = {}; nb.forEach(q => { if (q >= 0) cnt[q] = (cnt[q] || 0) + 1; });
    const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    if (top !== undefined && cnt[top] >= 3) cl[p] = +top;
  }
  const img = new ImageData(W, W), d = img.data;
  for (let p = 0; p < W * W; p++) if (cl[p] >= 0) { const q = PAL[cl[p]]; d.set([q[0], q[1], q[2], 255], p * 4); }
  // dış çizgi: içerideki komşu rengin koyusu
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (cl[p] >= 0) continue;
    const nb = [x > 0 ? cl[p - 1] : -1, x < W - 1 ? cl[p + 1] : -1, y > 0 ? cl[p - W] : -1, y < W - 1 ? cl[p + W] : -1].filter(v => v >= 0);
    if (!nb.length) continue;
    const q = PAL[nb[0]], k = near(q[0] * .42, q[1] * .42, q[2] * .42);
    d.set([PAL[k][0], PAL[k][1], PAL[k][2], 255], p * 4);
  }
  return img;
}

function renderFrame(name, i, style, coat = 'orange') {
  const c = COATS[coat], a = ANIMS[name], f = POSES[name](i / a.frames);
  const cell = style === 'hd' ? HDC : PXC;
  const cv = document.createElement('canvas'); cv.width = cv.height = cell;
  const ctx = cv.getContext('2d');
  PX = style !== 'hd';
  if (!PX) { ctx.scale(HDC / 96, HDC / 96); drawCat(ctx, f, c); return cv; }
  ctx.putImageData(pixelate(f, c), 0, 0);
  return cv;
}

// Satır başına bir animasyon; sütunlar kareler
function buildSheet(style, coat = 'orange') {
  const names = Object.keys(ANIMS), cell = style === 'hd' ? HDC : PXC;
  const cols = Math.max(...names.map(n => ANIMS[n].frames));
  const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = names.length * cell;
  const ctx = cv.getContext('2d');
  names.forEach((n, r) => { for (let i = 0; i < ANIMS[n].frames; i++) ctx.drawImage(renderFrame(n, i, style, coat), i * cell, r * cell); });
  return cv;
}

// Ana programın okuduğu tanım
function petJson() {
  const anims = {};
  Object.keys(ANIMS).forEach((n, r) => { anims[n] = Object.assign({ row: r }, ANIMS[n]); });
  return {
    id: 'cat', name: { tr: 'Tarçın', en: 'Tarçın' }, logical: 96, feet: [48, GROUND],
    styles: { pixel: { cell: PXC }, hd: { cell: HDC } }, coats: Object.keys(COATS),
    anims,
  };
}

// Tepsi simgesi: turuncu kedi başı (önden)
function drawIcon(size) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'), c = CAT_COLORS, s = size / 32;
  ctx.scale(s, s);
  const lw = size <= 20 ? 2.2 : size <= 32 ? 1.8 : 1.4;
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const ear = (dir) => {
    ctx.beginPath(); ctx.moveTo(16 + dir * 4, 9); ctx.lineTo(16 + dir * 13, 1.5); ctx.lineTo(16 + dir * 13.5, 15); ctx.closePath();
    ctx.fillStyle = c.fur; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = lw; ctx.stroke();
    if (size >= 24) { ctx.beginPath(); ctx.moveTo(16 + dir * 7, 9); ctx.lineTo(16 + dir * 12, 5); ctx.lineTo(16 + dir * 12, 12); ctx.closePath(); ctx.fillStyle = c.ear; ctx.fill(); }
  };
  ear(-1); ear(1);
  ctx.beginPath(); ctx.ellipse(16, 18.5, 13.5, 11.5, 0, 0, 2 * Math.PI);
  ctx.fillStyle = c.fur; ctx.fill();
  if (size >= 24) {
    ctx.save(); ctx.clip();
    ctx.strokeStyle = c.stripe; ctx.lineWidth = 1.8;
    [[12, 7, 13, 11], [16, 7, 16, 11.5], [20, 7, 19, 11]].forEach(([a, b, d, e]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(d, e); ctx.stroke(); });
    ctx.beginPath(); ctx.ellipse(16, 25, 7.5, 5, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill();
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(16, 18.5, 13.5, 11.5, 0, 0, 2 * Math.PI); ctx.strokeStyle = c.ink; ctx.lineWidth = lw; ctx.stroke();
  // gözler
  const eye = (x) => {
    ctx.beginPath(); ctx.ellipse(x, 18, 2.6, 3, 0, 0, 2 * Math.PI); ctx.fillStyle = size >= 24 ? c.eye : c.ink; ctx.fill();
    if (size >= 24) { ctx.beginPath(); ctx.ellipse(x, 18, 1, 2.4, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill(); }
  };
  eye(10.5); eye(21.5);
  ctx.beginPath(); ctx.moveTo(14.5, 22.5); ctx.lineTo(17.5, 22.5); ctx.lineTo(16, 24.2); ctx.closePath(); ctx.fillStyle = c.nose; ctx.fill();
  return cv;
}

if (typeof window !== 'undefined') Object.assign(window, { CAT_COLORS, COATS, ANIMS, POSES, drawCat, renderFrame, buildSheet, petJson, drawIcon });
