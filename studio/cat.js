// Tarçın: yandan görünüşlü turuncu tekir kedi. Tek bir iskelet (kalça, omuz, baş, pençeler, kuyruk) her kare için
// pozlanır ve tuvale çizilir. Yüksek çözünürlüklü sayfa bu çizimin kendisidir; piksel sayfa aynı çizimin küçültülüp
// renk paletine oturtulmuş hâlidir. Koordinatlar 96×96 mantıksal hücrededir, kedi sağa bakar, zemin y=88.

const CAT_COLORS = {
  fur: '#ee9a45', far: '#cf7b2f', stripe: '#c1621d', cream: '#fbe3bd', ink: '#4a2812',
  eye: '#a3c93f', pupil: '#1d1208', nose: '#e8878a', ear: '#f1ad98', white: '#ffffff', heart: '#e8475a',
};
const GROUND = 88;
let PX = false;   // piksel çizimi: ayrıntı azalır (bıyık yok, iri göz, seyrek çizgi)

const lerp = (a, b, t) => a + (b - a) * t;
const P = (x, y) => ({ x, y });
const ease = t => t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

// ---- Çizim yardımcıları ----

// İki daireyi saran kapsül (gövde)
function capsulePath(ctx, a, ra, b, rb) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
  const al = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
  ctx.beginPath();
  ctx.arc(a.x, a.y, ra, th + al, th - al + 2 * Math.PI);
  ctx.arc(b.x, b.y, rb, th - al, th + al);
  ctx.closePath();
}

// İki parçalı bacak: diz yeri ters kinematikle bulunur; bend +1 dizi ileri (sağa), -1 geri büker
function knee(hip, paw, l1, l2, bend) {
  let dx = paw.x - hip.x, dy = paw.y - hip.y, d = Math.hypot(dx, dy);
  const max = l1 + l2 - .01;
  if (d > max) { paw = P(hip.x + dx / d * max, hip.y + dy / d * max); d = max; }
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const base = Math.atan2(paw.y - hip.y, paw.x - hip.x);
  // aşağı bakan bacakta "ileri" saat yönünün tersidir
  const ang = base - bend * a;
  return { k: P(hip.x + Math.cos(ang) * l1, hip.y + Math.sin(ang) * l1), paw };
}

function strokeLimb(ctx, pts, w, fill, c) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.strokeStyle = c.ink; ctx.lineWidth = w + 3; ctx.stroke();
  ctx.strokeStyle = fill; ctx.lineWidth = w; ctx.stroke();
}

function leg(ctx, hip, paw, l1, l2, bend, w, fill, c) {
  const r = knee(hip, paw, l1, l2, bend);
  strokeLimb(ctx, [hip, r.k, r.paw], w, fill, c);
  // pençe
  ctx.beginPath(); ctx.ellipse(r.paw.x + 1.2, r.paw.y - 1.6, 4.2, 2.8, 0, 0, 2 * Math.PI);
  ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5; ctx.stroke();
}

// Kuyruk: taban + açı dizisi (her parça seg uzunluğunda); halkalı tekir deseni kesikli çizgiyle
function tail(ctx, t, c) {
  const pts = [t.base];
  let a = t.angles[0];
  for (let i = 0; i < t.angles.length; i++) {
    a = t.angles[i];
    const p = pts[pts.length - 1];
    pts.push(P(p.x + Math.cos(a) * t.seg, p.y + Math.sin(a) * t.seg));
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const path = () => { ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) { const m = P((pts[i].x + pts[i + 1].x) / 2, (pts[i].y + pts[i + 1].y) / 2); ctx.quadraticCurveTo(pts[i].x, pts[i].y, m.x, m.y); }
    const l = pts[pts.length - 1]; ctx.lineTo(l.x, l.y); };
  path(); ctx.strokeStyle = c.ink; ctx.lineWidth = 9; ctx.stroke();
  path(); ctx.strokeStyle = c.fur; ctx.lineWidth = 6; ctx.stroke();
  path(); ctx.setLineDash(PX ? [5, 6] : [3, 4.5]); ctx.strokeStyle = c.stripe; ctx.lineWidth = 6; ctx.lineCap = 'butt'; ctx.stroke(); ctx.setLineDash([]);
}

function head(ctx, h, c) {
  ctx.save();
  ctx.translate(h.x, h.y); ctx.rotate(h.rot || 0);
  const ear = (x, tilt, col) => {
    ctx.save(); ctx.translate(x, -7); ctx.rotate(tilt);
    ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(-1, -11); ctx.lineTo(6, 1); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-3, 0); ctx.lineTo(-1, -7); ctx.lineTo(3, 0); ctx.closePath(); ctx.fillStyle = c.ear; ctx.fill();
    ctx.restore();
  };
  ear(-6, -.25, c.far);
  ear(4, .2, c.fur);
  // kafa
  ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 11, 0, 0, 2 * Math.PI);
  ctx.fillStyle = c.fur; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.stroke();
  // alın çizgileri
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 12.5, 11, 0, 0, 2 * Math.PI); ctx.clip();
  ctx.strokeStyle = c.stripe; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  [[-3, -10, -2, -5], [1, -11, 1, -6], [5, -10, 4, -5.5]].forEach(([a, b, d, e]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(d, e); ctx.stroke(); });
  if (!PX) [[-12, -1, -7, 0], [-12, 3, -7, 3]].forEach(([a, b, d, e]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(d, e); ctx.stroke(); });
  // ağız çevresi
  ctx.beginPath(); ctx.ellipse(7.5, 4.5, 6.5, 5, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill();
  ctx.restore();
  // burun
  ctx.beginPath(); ctx.moveTo(11.5, 0.5); ctx.lineTo(13.2, 2.2); ctx.lineTo(11, 3); ctx.closePath(); ctx.fillStyle = c.nose; ctx.fill();
  // ağız
  ctx.strokeStyle = c.ink; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(11.5, 3.2); ctx.quadraticCurveTo(10.5, 6, 8, 5.5); ctx.stroke();
  if (h.tongue) { ctx.beginPath(); ctx.ellipse(11, 6.6, 1.8, 2.4, .3, 0, 2 * Math.PI); ctx.fillStyle = c.nose; ctx.fill(); }
  // göz
  const ex = 5, ey = -2;
  if (h.eye === 'closed') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ex - 3, ey); ctx.quadraticCurveTo(ex, ey + 2, ex + 3, ey - .5); ctx.stroke();
  } else if (h.eye === 'happy') {
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(ex - 3, ey + 1); ctx.quadraticCurveTo(ex, ey - 2.5, ex + 3, ey + 1); ctx.stroke();
  } else if (PX) {
    ctx.beginPath(); ctx.ellipse(ex + .5, ey, 2.6, h.eye === 'half' ? 1.6 : 3.4, 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill();
  } else {
    const ry = h.eye === 'half' ? 1.6 : h.eye === 'wide' ? 3.6 : 3;
    ctx.beginPath(); ctx.ellipse(ex, ey, 3, ry, 0, 0, 2 * Math.PI); ctx.fillStyle = c.eye; ctx.fill();
    ctx.strokeStyle = c.ink; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ex + .8, ey, h.eye === 'wide' ? 1.6 : 1, Math.max(.6, ry - .6), 0, 0, 2 * Math.PI); ctx.fillStyle = c.pupil; ctx.fill();
    ctx.beginPath(); ctx.arc(ex + 1.6, ey - 1, .7, 0, 2 * Math.PI); ctx.fillStyle = c.white; ctx.fill();
  }
  // bıyık
  if (!PX) {
  ctx.strokeStyle = c.white; ctx.lineWidth = .8; ctx.globalAlpha = .9;
  [[-1.5], [.5], [2.5]].forEach(([dy]) => { ctx.beginPath(); ctx.moveTo(10, 4 + dy * .5); ctx.lineTo(19, 3 + dy * 1.4); ctx.stroke(); });
  ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function body(ctx, f, c) {
  capsulePath(ctx, f.hip, f.rh, f.sho, f.rs);
  ctx.fillStyle = c.fur; ctx.fill();
  ctx.save(); ctx.clip();
  // karın
  const dx = f.sho.x - f.hip.x, dy = f.sho.y - f.hip.y, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  // alt taraf (yerçekimi yönü gövdeye göre)
  const down = ny > 0 ? 1 : -1;
  ctx.beginPath(); ctx.ellipse((f.hip.x + f.sho.x) / 2 + nx * down * 11, (f.hip.y + f.sho.y) / 2 + ny * down * 11, len / 2 + 6, 7, Math.atan2(dy, dx), 0, 2 * Math.PI);
  ctx.fillStyle = c.cream; ctx.fill();
  // sırt çizgileri
  ctx.strokeStyle = c.stripe; ctx.lineWidth = PX ? 3.6 : 2.6; ctx.lineCap = 'round';
  const n = PX ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const t = PX ? .2 + i * .3 : .12 + i * .19, px = lerp(f.hip.x, f.sho.x, t), py = lerp(f.hip.y, f.sho.y, t), r = lerp(f.rh, f.rs, t);
    ctx.beginPath();
    ctx.moveTo(px - nx * down * (r + 2), py - ny * down * (r + 2));
    ctx.quadraticCurveTo(px - nx * down * r * .2 + dx / len * 2, py - ny * down * r * .2 + dy / len * 2, px + nx * down * r * .35, py + ny * down * r * .35);
    ctx.stroke();
  }
  ctx.restore();
  capsulePath(ctx, f.hip, f.rh, f.sho, f.rs);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.stroke();
}

function haunch(ctx, f, c) {
  if (!f.haunch) return;
  const h = f.haunch;
  ctx.beginPath(); ctx.ellipse(h.x, h.y, h.rx, h.ry, h.rot || 0, 0, 2 * Math.PI);
  ctx.fillStyle = c.fur; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = c.stripe; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.arc(h.x + 8, h.y + i * 5, h.rx * .9, Math.PI * .8, Math.PI * 1.2); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(h.x, h.y, h.rx, h.ry, h.rot || 0, 0, 2 * Math.PI);
  ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.stroke();
}

function heart(ctx, x, y, s, a, c) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 3); ctx.bezierCurveTo(-7, -2, -3, -7, 0, -3); ctx.bezierCurveTo(3, -7, 7, -2, 0, 3); ctx.closePath();
  ctx.fillStyle = c.heart; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1; ctx.stroke();
  ctx.restore();
}

function zee(ctx, x, y, s, a, c) {
  ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const z = () => { ctx.beginPath(); ctx.moveTo(-3, -3); ctx.lineTo(3, -3); ctx.lineTo(-3, 3); ctx.lineTo(3, 3); };
  if (PX) { z(); ctx.strokeStyle = c.white; ctx.lineWidth = 3.2; ctx.stroke(); }
  else { z(); ctx.strokeStyle = c.ink; ctx.lineWidth = 3.4; ctx.stroke(); z(); ctx.strokeStyle = c.white; ctx.lineWidth = 1.6; ctx.stroke(); }
  ctx.restore();
}

// Bütün kedi: uzak bacaklar, kuyruk, gövde, uyluk, yakın bacaklar, baş, efektler
function drawCat(ctx, f, c = CAT_COLORS) {
  ctx.save();
  if (f.rot) { const to = f.to || f.pivot; ctx.translate(to.x, to.y); ctx.rotate(f.rot); ctx.translate(-f.pivot.x, -f.pivot.y); }
  if (f.curl) drawCurl(ctx, f, c);
  else {
    const hj = f.hipJoint || P(f.hip.x + 1, f.hip.y + 3), sj = f.shoJoint || P(f.sho.x, f.sho.y + 4);
    if (f.paws.hf) leg(ctx, P(hj.x - 2, hj.y), f.paws.hf, 13, 13, f.bend?.h ?? -1, 6, c.far, c);
    if (f.paws.ff) leg(ctx, P(sj.x - 2, sj.y), f.paws.ff, 12, 12, f.bend?.f ?? 1, 5.5, c.far, c);
    if (f.tail && !f.tailFront) tail(ctx, f.tail, c);
    body(ctx, f, c);
    if (f.paws.hn) leg(ctx, hj, f.paws.hn, 13, 13, f.bend?.h ?? -1, 6.5, c.fur, c);
    haunch(ctx, f, c);
    if (f.paws.fn && !f.frontOverHead) leg(ctx, sj, f.paws.fn, 12, 12, f.bend?.f ?? 1, 6, c.fur, c);
    head(ctx, f.head, c);
    if (f.paws.fn && f.frontOverHead) leg(ctx, sj, f.paws.fn, 12, 12, f.bend?.f ?? 1, 6, c.fur, c);
    if (f.tail && f.tailFront) tail(ctx, f.tail, c);
  }
  ctx.restore();
  if (f.heart) heart(ctx, f.heart.x, f.heart.y, f.heart.s, f.heart.a, c);
  if (f.zees) f.zees.forEach(z => zee(ctx, z.x, z.y, z.s, z.a, c));
}

// Kıvrılıp uyuyan kedi: somun gövde, üstüne yatan baş, önden dolanan kuyruk
function drawCurl(ctx, f, c) {
  const b = f.curl;
  tail(ctx, { base: P(b.x - 22, b.y + 4), seg: 7, angles: [1.9, 1.2, .35, .05, 0, 0, -.1, -.25] }, c);
  ctx.beginPath(); ctx.ellipse(b.x, b.y, 27, b.ry, 0, 0, 2 * Math.PI);
  ctx.fillStyle = c.fur; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.beginPath(); ctx.ellipse(b.x + 4, b.y + b.ry, 24, 6, 0, 0, 2 * Math.PI); ctx.fillStyle = c.cream; ctx.fill();
  ctx.strokeStyle = c.stripe; ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) { const x = b.x - 18 + i * 8; ctx.beginPath(); ctx.moveTo(x - 2, b.y - b.ry - 1); ctx.quadraticCurveTo(x + 2, b.y - 4, x, b.y + 2); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(b.x, b.y, 27, b.ry, 0, 0, 2 * Math.PI); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.6; ctx.stroke();
  // önden dolanan kuyruk ucu
  tail(ctx, { base: P(b.x - 14, b.y + b.ry - 1), seg: 6, angles: [0, -.05, 0, .05, -.1] }, c);
  // çenenin altında ön pençe
  ctx.beginPath(); ctx.ellipse(b.x + 24, b.y + 9, 5, 3, 0, 0, 2 * Math.PI); ctx.fillStyle = c.fur; ctx.fill(); ctx.strokeStyle = c.ink; ctx.lineWidth = 1.5; ctx.stroke();
  head(ctx, f.head, c);
}

// ---- Pozlar: her animasyon t∈[0,1) için iskelet döndürür ----

const STAND = { hip: P(34, 62), sho: P(60, 61), rh: 12, rs: 11 };
function standBase(o = {}) {
  return Object.assign({
    hip: STAND.hip, sho: STAND.sho, rh: STAND.rh, rs: STAND.rs,
    head: { x: 70, y: 47, rot: 0, eye: 'open' },
    paws: { hn: P(36, GROUND), hf: P(30, GROUND), fn: P(62, GROUND), ff: P(57, GROUND) },
    tail: { base: P(23, 58), seg: 7, angles: [-2.4, -2.0, -1.7, -1.5, -1.2, -.6] },
  }, o);
}

function tailWave(t, amp = .25) {
  const a = [-2.4, -2.0, -1.7, -1.5, -1.2, -.6];
  return a.map((v, i) => v + Math.sin(t * 2 * Math.PI - i * .7) * amp * (i / a.length));
}

// Yürüme: bacak sırası arka-yakın, ön-yakın, arka-uzak, ön-uzak; basış %60, adım %40
const WALK_STRIDE = 16;
function gait(t, phase, x, stride = WALK_STRIDE, lift = 6, duty = .6) {
  const u = (t + phase) % 1;
  if (u < duty) return P(x + stride / 2 - stride * (u / duty), GROUND);
  const s = (u - duty) / (1 - duty);
  return P(x - stride / 2 + stride * ease(s), GROUND - Math.sin(s * Math.PI) * lift);
}

const POSES = {
  stand(t) {
    const blink = t > .82 && t < .92;
    return standBase({ head: { x: 70, y: 47, rot: 0, eye: blink ? 'closed' : 'open' }, tail: { base: P(23, 58), seg: 7, angles: tailWave(t, .2) } });
  },
  walk(t) {
    const bob = Math.sin(t * 4 * Math.PI) * .8;
    return standBase({
      hip: P(34, 62 + bob), sho: P(60, 61 - bob * .5),
      head: { x: 70, y: 47 - bob * .4, rot: Math.sin(t * 4 * Math.PI) * .03, eye: 'open' },
      paws: { hn: gait(t, 0, 35), fn: gait(t, .75, 61), hf: gait(t, .5, 31), ff: gait(t, .25, 57) },
      tail: { base: P(23, 58 + bob), seg: 7, angles: tailWave(t, .3) },
    });
  },
  run(t) {
    // dörtnal: arka iki bacak birlikte, sonra ön iki bacak; gövde esner
    const s = Math.sin(t * 2 * Math.PI), cs = Math.cos(t * 2 * Math.PI);
    const hip = P(32 - s * 3, 60 + cs * 2), sho = P(62 + s * 3, 60 - cs * 2);
    const fr = (ph, x) => P(x + Math.cos((t + ph) * 2 * Math.PI) * 13, GROUND - Math.max(0, Math.sin((t + ph) * 2 * Math.PI)) * 8);
    return {
      hip, sho, rh: 12, rs: 11,
      head: { x: 73 + s * 3, y: 47 - cs * 2, rot: .05, eye: 'open' },
      paws: { hn: fr(0, 34), hf: fr(.06, 31), fn: fr(.5, 62), ff: fr(.56, 58) },
      bend: { h: -1, f: 1 },
      tail: { base: P(hip.x - 11, hip.y - 3), seg: 7, angles: [-2.5 + s * .15, -2.3, -2.1 - s * .15, -1.9, -1.7] },
    };
  },
  sit(t) {
    const blink = t > .7 && t < .8;
    const flick = Math.sin(t * 2 * Math.PI) * .35;
    return {
      hip: P(38, 76), sho: P(53, 58), rh: 13, rs: 11,
      shoJoint: P(55, 63), hipJoint: P(40, 80),
      head: { x: 59, y: 41, rot: 0, eye: blink ? 'closed' : 'open' },
      paws: { ff: P(60, GROUND), fn: P(56, GROUND) },
      haunch: { x: 38, y: 77, rx: 13, ry: 11, rot: -.2 },
      tail: { base: P(26, 84), seg: 7, angles: [1.9, .3, 0, 0, -.1 + flick * .3, -.4 + flick] },
      tailFront: true,
    };
  },
  groom(t) {
    // oturup ön patiyi yalar: pati ağza kalkar, baş inip kalkar
    const k = Math.sin(t * 4 * Math.PI);
    const f = POSES.sit(0);
    f.head = { x: 59, y: 43 + k * 1.2, rot: .35 + k * .08, eye: 'closed', tongue: k > 0 };
    f.paws = { ff: P(60, GROUND), fn: P(67, 49 + k * 1.5) };
    f.bend = { f: -1 };
    f.frontOverHead = true;
    return f;
  },
  stretch(t) {
    // ayakta → öne gerinme → bekle → ayakta (tek sefer)
    const k = t < .3 ? ease(t / .3) : t < .75 ? 1 : 1 - ease((t - .75) / .25);
    const f = standBase();
    f.hip = P(34, lerp(62, 58, k)); f.sho = P(lerp(60, 64, k), lerp(61, 76, k));
    f.head = { x: lerp(70, 78, k), y: lerp(47, 68, k), rot: lerp(0, .1, k), eye: k > .5 ? 'closed' : 'open' };
    f.paws = { hn: P(36, GROUND), hf: P(30, GROUND), fn: P(lerp(62, 82, k), GROUND), ff: P(lerp(57, 78, k), GROUND) };
    f.shoJoint = P(f.sho.x, f.sho.y + 3);
    f.tail = { base: P(23, f.hip.y - 3), seg: 7, angles: [-2.0, -1.7, -1.5, -1.4, -1.2, -.8].map(a => a - k * .2) };
    return f;
  },
  sleep(t) {
    const br = Math.sin(t * 2 * Math.PI);
    const zees = [0, 1, 2].map(i => { const u = (t + i / 3) % 1; return { x: 72 + u * 12, y: 58 - u * 30, s: .6 + u * .6, a: Math.min(1, (1 - u) * 2.2) }; });
    return { curl: { x: 46, y: 76 + br * .2, ry: 12 + br * .5 }, head: { x: 66, y: 72 - br * .3, rot: .25, eye: 'closed' }, zees };
  },
  purr(t) {
    const f = POSES.sit(.3);
    f.head.eye = 'happy';
    f.head.rot = Math.sin(t * 4 * Math.PI) * .05 - .05;
    f.heart = { x: 72 + Math.sin(t * 6) * 2, y: 26 - t * 14, s: 1 + t * .3, a: t < .7 ? 1 : (1 - t) / .3 };
    return f;
  },
  held(t) {
    // ensesinden tutulmuş: dikey gövde, gevşek sarkan düz bacaklar ve kuyruk; tutma noktası enseden (anchor)
    const sw = Math.sin(t * 2 * Math.PI);
    return {
      hip: P(46, 60), sho: P(48, 36), rh: 12.5, rs: 10.5,
      shoJoint: P(51, 40), hipJoint: P(47, 63),
      head: { x: 53, y: 22, rot: .2, eye: 'wide' },
      paws: { ff: P(55 + sw, 64), fn: P(58 + sw * 1.5, 63.5), hf: P(44 - sw, 89), hn: P(49 - sw * 1.5, 89) },
      bend: { h: 1, f: -1 },
      tail: { base: P(42, 68), seg: 6, angles: [1.75, 1.65 + sw * .15, 1.55 + sw * .2, 1.5 + sw * .25] },
    };
  },
  fall(t) {
    const k = Math.sin(t * 2 * Math.PI);
    return {
      hip: P(34, 52), sho: P(60, 52), rh: 12, rs: 11,
      head: { x: 70, y: 40, rot: -.15, eye: 'wide' },
      paws: { hn: P(26 + k, 74), hf: P(20 + k, 72), fn: P(72 - k, 72), ff: P(78 - k, 70) },
      bend: { h: 1, f: -1 },
      tail: { base: P(23, 48), seg: 7, angles: [-2.6 + k * .2, -2.3, -2.0, -1.7, -1.4].map(a => a + k * .1) },
    };
  },
  land(t) {
    // inişte çömelme, sonra doğrulma
    const k = 1 - ease(t);
    const f = standBase();
    f.hip = P(34, 62 + 8 * k); f.sho = P(60, 61 + 7 * k);
    f.head = { x: 70, y: 47 + 7 * k, rot: 0, eye: 'open' };
    f.paws = { hn: P(38, GROUND), hf: P(32, GROUND), fn: P(62, GROUND), ff: P(57, GROUND) };
    return f;
  },
  // Sağdaki duvara tırmanma: yürüme pozu 90° döner, zemin duvar olur (sol duvar için ana program aynalar)
  climb(t) { return Object.assign(POSES.walk(t), { rot: -Math.PI / 2, pivot: P(48, GROUND), to: P(88, 50) }); },
  cling(t) { return Object.assign(POSES.stand(t), { rot: -Math.PI / 2, pivot: P(48, GROUND), to: P(88, 50) }); },
  // Tavandan ön patilerle asılı, el değiştirerek ilerler; tutunma noktası patiler (anchor)
  hang(t) {
    const s = Math.sin(t * 2 * Math.PI), c = Math.cos(t * 2 * Math.PI);
    return {
      hip: P(47 - s * 1.5, 64), sho: P(50, 40), rh: 12.5, rs: 10.5,
      shoJoint: P(51, 34), hipJoint: P(48, 67),
      head: { x: 62, y: 32, rot: -.1, eye: 'open' },
      paws: { ff: P(46 + s * 4, 10 - Math.max(0, c) * 3), fn: P(58 - s * 4, 10 - Math.max(0, -c) * 3), hf: P(43 + s * 2, 90), hn: P(49 - s * 2, 90) },
      bend: { h: 1, f: 1 },
      tail: { base: P(43, 72), seg: 6, angles: [1.75, 1.7 + s * .2, 1.6 + s * .25, 1.5 + s * .3] },
    };
  },
  jump(t) {
    // sıçrama: gövde öne uzanır, arka bacaklar geride, ön patiler ileride
    const k = Math.sin(t * 2 * Math.PI) * 1.5;
    return {
      hip: P(32, 64), sho: P(60, 54), rh: 12, rs: 11,
      head: { x: 70, y: 42, rot: -.15, eye: 'wide' },
      paws: { hn: P(12 + k, 80), hf: P(16 + k, 84), fn: P(82 - k, 50), ff: P(78 - k, 56) },
      bend: { h: -1, f: -1 },
      tail: { base: P(23, 60), seg: 5, angles: [2.75, 2.9, 3.0, 2.95] },
    };
  },
};

// Animasyon listesi: kare sayısı, kare hızı, döngü, yürürken yer değiştirme hızı (mantıksal px/sn)
const ANIMS = {
  stand: { frames: 12, fps: 8, loop: true },
  walk: { frames: 8, fps: 10, loop: true, speed: Math.round(WALK_STRIDE / (.6 * 8 / 10)) },
  run: { frames: 6, fps: 14, loop: true, speed: 120 },
  sit: { frames: 12, fps: 6, loop: true },
  groom: { frames: 8, fps: 8, loop: true },
  stretch: { frames: 12, fps: 8, loop: false },
  sleep: { frames: 12, fps: 4, loop: true },
  purr: { frames: 10, fps: 8, loop: false },
  held: { frames: 8, fps: 8, loop: true, anchor: [41, 31] },
  fall: { frames: 4, fps: 10, loop: true },
  land: { frames: 4, fps: 14, loop: false },
  climb: { frames: 8, fps: 14, loop: true, speed: Math.round(WALK_STRIDE / (.6 * 8 / 14)), anchor: [88, 50] },
  cling: { frames: 12, fps: 8, loop: true, anchor: [88, 50] },
  hang: { frames: 8, fps: 6, loop: true, speed: 22, anchor: [52, 8] },
  jump: { frames: 4, fps: 10, loop: true },
};

// ---- Sprite sayfası ----
// hd: 2× çizim (192 px hücre). pixel: 48 px hücreye (ekranda 2× büyütülür) küçültülür, saydamlık eşiklenir, renkler palete oturtulur, 1 px dış çizgi eklenir.

const PIXEL_PALETTE = ['fur', 'far', 'stripe', 'cream', 'ink', 'eye', 'pupil', 'nose', 'ear', 'white', 'heart'].map(k => {
  const h = CAT_COLORS[k]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
});

const PXC = 48;

function renderFrame(name, i, style) {
  const a = ANIMS[name], t = i / a.frames;
  const f = POSES[name](t);
  const cell = style === 'hd' ? 192 : PXC;
  const cv = document.createElement('canvas'); cv.width = cv.height = cell;
  const ctx = cv.getContext('2d');
  PX = style !== 'hd';
  if (!PX) { ctx.scale(2, 2); drawCat(ctx, f); return cv; }
  // piksel: önce 4× büyük çizip ortalama alarak küçült, sonra eşikle
  const big = document.createElement('canvas'); big.width = big.height = PXC * 4;
  const b = big.getContext('2d'); b.scale(PXC * 4 / 96, PXC * 4 / 96); drawCat(b, f);
  ctx.imageSmoothingQuality = 'high'; ctx.drawImage(big, 0, 0, PXC, PXC);
  const img = ctx.getImageData(0, 0, PXC, PXC), d = img.data, solid = new Uint8Array(PXC * PXC), W = PXC;
  for (let p = 0; p < W * W; p++) {
    const al = d[p * 4 + 3];
    if (al < 110) { d[p * 4 + 3] = 0; continue; }
    // ön çarpımsız renk → en yakın palet rengi
    let best = 0, bd = 1e9;
    for (let k = 0; k < PIXEL_PALETTE.length; k++) {
      const q = PIXEL_PALETTE[k], dr = d[p * 4] - q[0], dg = d[p * 4 + 1] - q[1], db = d[p * 4 + 2] - q[2];
      const dd = dr * dr * 2 + dg * dg * 3 + db * db;
      if (dd < bd) { bd = dd; best = k; }
    }
    const q = PIXEL_PALETTE[best]; d[p * 4] = q[0]; d[p * 4 + 1] = q[1]; d[p * 4 + 2] = q[2]; d[p * 4 + 3] = 255; solid[p] = 1;
  }
  const ink = PIXEL_PALETTE[4];
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const p = y * W + x; if (solid[p]) continue;
    const n = (x > 0 && solid[p - 1]) || (x < W - 1 && solid[p + 1]) || (y > 0 && solid[p - W]) || (y < W - 1 && solid[p + W]);
    if (n) { d[p * 4] = ink[0]; d[p * 4 + 1] = ink[1]; d[p * 4 + 2] = ink[2]; d[p * 4 + 3] = 255; }
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

// Satır başına bir animasyon; sütunlar kareler
function buildSheet(style) {
  const names = Object.keys(ANIMS), cell = style === 'hd' ? 192 : PXC;
  const cols = Math.max(...names.map(n => ANIMS[n].frames));
  const cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = names.length * cell;
  const ctx = cv.getContext('2d');
  names.forEach((n, r) => { for (let i = 0; i < ANIMS[n].frames; i++) ctx.drawImage(renderFrame(n, i, style), i * cell, r * cell); });
  return cv;
}

// Ana programın okuduğu tanım
function petJson() {
  const anims = {};
  Object.keys(ANIMS).forEach((n, r) => { anims[n] = Object.assign({ row: r }, ANIMS[n]); });
  return {
    id: 'cat', name: { tr: 'Tarçın', en: 'Tarçın' }, logical: 96, feet: [48, GROUND],
    styles: { hd: { file: 'hd.png', cell: 192 }, pixel: { file: 'pixel.png', cell: PXC } },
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

if (typeof window !== 'undefined') Object.assign(window, { CAT_COLORS, ANIMS, POSES, drawCat, renderFrame, buildSheet, petJson, drawIcon });
