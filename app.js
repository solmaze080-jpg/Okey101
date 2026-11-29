'use strict';
/* ===== Okey 101 Hesaplayıcı (web) ===== */
const RENK_AD = ['Kırmızı', 'Sarı', 'Mavi', 'Siyah'];
const MODEL_S = 960;
const MODEL_ADRES = 'best.onnx';

/* ---------- Depolama ---------- */
const dep = {
  oku(k, v) { try { const x = localStorage.getItem('okey_' + k); return x ? JSON.parse(x) : v; } catch (e) { return v; } },
  yaz(k, v) { try { localStorage.setItem('okey_' + k, JSON.stringify(v)); } catch (e) {} },
};

/* ---------- Hesaplama motoru ---------- */
function cozEl(cnt0, jk0) {
  const memo = new Map();
  const cnt = cnt0.slice();
  function rec(jk) {
    let i = -1;
    for (let x = 0; x < 52; x++) { if (cnt[x] > 0) { i = x; break; } }
    if (i < 0) return { s: 0, m: [], l: [] };
    const key = cnt.join('') + '|' + jk;
    if (memo.has(key)) return memo.get(key);
    const c = Math.floor(i / 13), n = (i % 13) + 1;
    cnt[i]--; const r0 = rec(jk); cnt[i]++;
    let best = { s: r0.s, m: r0.m, l: [i, ...r0.l] };
    for (let s = 1; s <= n; s++) {
      for (let L = Math.max(3, n - s + 1); L <= Math.min(13, 14 - s); L++) {
        const used = [], tiles = [];
        let jn = 0, sc = 0, ok = true;
        for (let q = s; q < s + L; q++) {
          const idx = c * 13 + q - 1;
          const kul = used.filter((u) => u === idx).length;
          if (q === n || cnt[idx] - kul > 0) { used.push(idx); tiles.push({ c, n: q, j: false }); }
          else { jn++; tiles.push({ c, n: q, j: true }); if (jn > jk) { ok = false; break; } }
          sc += q;
        }
        if (!ok) continue;
        used.forEach((u) => cnt[u]--);
        const rr = rec(jk - jn);
        used.forEach((u) => cnt[u]++);
        if (sc + rr.s > best.s) best = { s: sc + rr.s, m: [{ t: 'Seri', tiles, sc }, ...rr.m], l: rr.l };
      }
    }
    const diger = [0, 1, 2, 3].filter((x) => x !== c);
    for (let a = 0; a < 27; a++) {
      const ch = [a % 3, Math.floor(a / 3) % 3, Math.floor(a / 9) % 3];
      let size = 1, jn = 0, ok = true;
      const tiles = [{ c, n, j: false }], used = [i];
      for (let k = 0; k < 3; k++) {
        const idx = diger[k] * 13 + n - 1;
        if (ch[k] === 1) { if (cnt[idx] > 0) { size++; used.push(idx); tiles.push({ c: diger[k], n, j: false }); } else { ok = false; break; } }
        else if (ch[k] === 2) { size++; jn++; tiles.push({ c: diger[k], n, j: true }); }
      }
      if (!ok || size < 3 || jn > jk) continue;
      used.forEach((u) => cnt[u]--);
      const rr = rec(jk - jn);
      used.forEach((u) => cnt[u]++);
      const sc = n * size;
      if (sc + rr.s > best.s) best = { s: sc + rr.s, m: [{ t: 'Per', tiles, sc }, ...rr.m], l: rr.l };
    }
    memo.set(key, best);
    return best;
  }
  return rec(jk0);
}
function hesapla(el) {
  const cnt = new Array(52).fill(0); let jk = 0;
  for (const x of el) { if (x.k === 'j') jk++; else cnt[x.c * 13 + x.n - 1]++; }
  const res = cozEl(cnt, jk);
  let usedJ = 0;
  res.m.forEach((m) => m.tiles.forEach((t) => { if (t.j) usedJ++; }));
  let pairs = 0, singles = 0;
  for (let i = 0; i < 52; i++) { pairs += Math.floor(cnt[i] / 2); if (cnt[i] === 1) singles++; }
  const pj = Math.min(jk, singles); pairs += pj + Math.floor((jk - pj) / 2);
  let tv = 0, ty = 0; res.m.forEach((m) => { tv += Math.floor(m.sc / 3); ty += m.sc % 3; });
  return {
    skor: res.s, melds: res.m, kalan: res.l, serbestJoker: jk - usedJ,
    kalanPuan: res.l.reduce((a, i) => a + ((i % 13) + 1), 0), cift: pairs, ortaDeger: tv, yan: ty, acabilir: res.s >= 101,
  };
}

/* ---------- Model çıktısını çözme ---------- */
function iou(a, b) {
  const x1 = Math.max(a.x1, b.x1), y1 = Math.max(a.y1, b.y1), x2 = Math.min(a.x2, b.x2), y2 = Math.min(a.y2, b.y2);
  const ic = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return ic / ((a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - ic + 1e-9);
}
function nms(kutular, esik) {
  const sirali = kutular.slice().sort((a, b) => b.skor - a.skor), sec = [];
  for (const k of sirali) if (sec.every((s) => iou(s, k) < esik)) sec.push(k);
  return sec;
}
function ciktiCoz(out, shape, S, guven, nmsEsik) {
  const K = 56, ham = [];
  const sonBoyut = shape ? shape[shape.length - 1] : null;
  if (sonBoyut === 6) {
    const N = out.length / 6; let maks = 0;
    for (let i = 0; i < N; i++) maks = Math.max(maks, out[i * 6 + 2], out[i * 6 + 3]);
    const o = maks <= 2 ? S : 1;
    for (let i = 0; i < N; i++) {
      if (out[i * 6 + 4] < guven) continue;
      ham.push({ x1: out[i * 6] * o, y1: out[i * 6 + 1] * o, x2: out[i * 6 + 2] * o, y2: out[i * 6 + 3] * o, skor: out[i * 6 + 4], cls: Math.round(out[i * 6 + 5]) });
    }
    return nms(ham, nmsEsik);
  }
  let kanalOnde = true;
  if (shape && shape.length >= 3) {
    if (shape[shape.length - 1] === K && shape[shape.length - 2] !== K) kanalOnde = false;
  }
  const N = out.length / K;
  const al = kanalOnde ? (i, k) => out[k * N + i] : (i, k) => out[i * K + k];
  const ad = [];
  for (let i = 0; i < N; i++) {
    let en = 0, ec = -1;
    for (let c = 0; c < 52; c++) { const v = al(i, 4 + c); if (v > en) { en = v; ec = c; } }
    if (en >= guven) ad.push({ i, skor: en, cls: ec });
  }
  let maks = 0;
  for (const a of ad) maks = Math.max(maks, al(a.i, 0), al(a.i, 1), al(a.i, 2), al(a.i, 3));
  const o = maks > 0 && maks <= 2 ? S : 1;
  for (const a of ad) {
    const cx = al(a.i, 0) * o, cy = al(a.i, 1) * o, w = al(a.i, 2) * o, h = al(a.i, 3) * o;
    ham.push({ x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, skor: a.skor, cls: a.cls });
  }
  return nms(ham, nmsEsik);
}

/* ---------- Model ---------- */
let oturum = null, modelSozu = null;
let modelDurum = 'Model hazırlanıyor... (ilk açılışta internet gerekir, sadece bir kez)';
function modeliYukle() {
  if (!modelSozu) {
    modelSozu = (async () => {
      ort.env.wasm.wasmPaths = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.21.0/dist/';
      ort.env.wasm.numThreads = 1;
      const r = await fetch(MODEL_ADRES);
      if (!r.ok) throw new Error('best.onnx bulunamadı (' + r.status + ')');
      const buf = new Uint8Array(await r.arrayBuffer());
      oturum = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
      return oturum;
    })().catch((e) => { modelSozu = null; throw e; });
  }
  return modelSozu;
}
// src: video/img/canvas, crop: {sx,sy,sw,sh} kaynak bölgesi
async function tani(src, crop) {
  await modeliYukle();
  const S = MODEL_S;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = 'rgb(114,114,114)'; g.fillRect(0, 0, S, S);
  const sw = crop.sw, sh = crop.sh;
  const olcek = Math.min(S / sw, S / sh);
  const nw = Math.round(sw * olcek), nh = Math.round(sh * olcek);
  const dx = Math.floor((S - nw) / 2), dy = Math.floor((S - nh) / 2);
  g.imageSmoothingQuality = 'high';
  g.drawImage(src, crop.sx, crop.sy, sw, sh, dx, dy, nw, nh);
  const d = g.getImageData(0, 0, S, S).data;
  const f = new Float32Array(3 * S * S);
  for (let i = 0, p = 0; i < S * S; i++, p += 4) { f[i] = d[p] / 255; f[S * S + i] = d[p + 1] / 255; f[2 * S * S + i] = d[p + 2] / 255; }
  const sonuc = await oturum.run({ [oturum.inputNames[0]]: new ort.Tensor('float32', f, [1, 3, S, S]) });
  const cikti = sonuc[oturum.outputNames[0]];
  const kutular = ciktiCoz(cikti.data, Array.from(cikti.dims), S, 0.25, 0.5);
  return { taslar: kutular, bilgi: 'çıkış ' + Array.from(cikti.dims).join('x') + ', ' + kutular.length + ' taş' };
}

/* ---------- Durum ---------- */
let tema = dep.oku('tema', 'sistem');
let sekme = 0;
let okey = dep.oku('okey', null);
let el = dep.oku('el', []);
let gecmis = dep.oku('gecmis', []);
let yazboz = dep.oku('yazboz', { oyuncular: ['Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4'], turlar: [['', '', '', '']], sinir: 101 });
let mesaj = '', yukleniyor = false, kaydedildi = false, aktarAcik = false, yeniChip = -1;
let zarlar = [1, 1], baslayan = -1;
const $ = (s) => document.querySelector(s);
const ana = $('#ana');
const kaydet = () => { dep.yaz('okey', okey); dep.yaz('el', el.map(({ k, c, n }) => ({ k, c, n }))); dep.yaz('gecmis', gecmis); dep.yaz('yazboz', yazboz); dep.yaz('tema', tema); };
const esc = (s) => String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

/* ---------- Tema ---------- */
const sistemKoyu = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function temaUygula() {
  const gece = tema === 'gece' || (tema === 'sistem' && sistemKoyu && sistemKoyu.matches);
  document.documentElement.dataset.tema = gece ? 'gece' : 'gunduz';
  const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = gece ? '#12110F' : '#F7F3EA';
  $('#temaDugme').innerHTML = { sistem: '🌗', gunduz: '☀️', gece: '🌙' }[tema] + '<small>' + { sistem: 'Sistem', gunduz: 'Gündüz', gece: 'Gece' }[tema] + '</small>';
}
if (sistemKoyu && sistemKoyu.addEventListener) sistemKoyu.addEventListener('change', temaUygula);

/* ---------- Görünüm parçaları ---------- */
const chip = (c, n, j, alt, uyari, eylem, i, pop) => {
  const ic = `<b>${j ? '★' : n}</b>${alt ? `<small>${alt}</small>` : ''}`;
  const stil = `style="--rc:${j ? 'var(--yazi)' : 'var(--c' + c + ')'}"`;
  const sinif = `chip${uyari ? ' uyari' : ''}${pop ? ' pop' : ''}`;
  return eylem ? `<button class="${sinif}" ${stil} data-e="${eylem}" data-i="${i}">${ic}</button>` : `<span class="${sinif}" ${stil}>${ic}</span>`;
};
const palet = (eylem, o) => [0, 1, 2, 3].map((c) =>
  `<div class="rb" style="color:var(--c${c})">${RENK_AD[c]}</div><div class="g">` +
  Array.from({ length: 13 }, (_, k) => k + 1).map((n) => {
    const oo = o && o.c === c && o.n === n;
    return `<button class="${oo ? 'o' : ''}" style="--rc:var(--c${c})" data-e="${eylem}" data-c="${c}" data-n="${n}">${oo ? '★' : n}</button>`;
  }).join('') + '</div>').join('');
const kartAnim = (k) => `style="animation-delay:${k * 60}ms"`;

function renderTara(anim) {
  let h = `<div class="${anim ? 'gir' : ''}">`;
  h += `<p class="soluk" style="margin-top:0">${esc(modelDurum)}</p>`;
  if (!okey) {
    h += `<div class="kart" ${kartAnim(0)}><h2>1) Okey taşını seç</h2><p class="soluk">Gösterge değil, okey (joker) olan taşı seç. Gösterge taşının bir üstü okeydir (13'ün üstü 1).</p><div class="palet">${palet('okeySec', null)}</div></div>`;
  } else {
    h += `<div class="kart" ${kartAnim(0)}><div class="satir ara" style="margin:0"><div><div class="soluk" style="margin:0">Okey taşı (joker)</div><h2 style="font-size:20px">★ ${RENK_AD[okey.c]} ${okey.n}</h2></div><button class="dugme k" data-e="okeyDegis">Değiştir</button></div></div>`;
    h += `<div class="kart" ${kartAnim(1)}><h2>2) Istakayı tara</h2><p class="soluk">Çerçeveye sığdır, düz tut, taşlar yüzü yukarı olsun.</p>
      <div class="satir"><button class="dugme ana" data-e="kameraAc" ${yukleniyor ? 'disabled' : ''}>📷 Kamerayı aç</button><button class="dugme" data-e="galeri" ${yukleniyor ? 'disabled' : ''}>🖼️ Galeriden seç</button></div>`;
    if (yukleniyor) h += `<div class="yukleniyor"><div class="donen"></div>Taşlar okunuyor...</div>`;
    if (mesaj) h += `<p class="soluk" style="white-space:pre-line">${esc(mesaj)}</p>`;
    if (gecmis[0]) h += `<p class="soluk">Önceki tarama: <b class="${gecmis[0].acabilir ? 'iyi' : 'kotu'}">${gecmis[0].skor} puan</b></p>`;
    h += `</div>`;

    h += `<div class="kart" ${kartAnim(2)}><h2>Elin (${el.length} taş)</h2><p class="soluk">Silmek için taşa dokun</p><div class="chips">` +
      (el.length ? el.map((x, i) => chip(x.c, x.n, x.k === 'j', x.k === 'j' ? 'joker' : x.k === 'f' ? 'sahte' : '', x.skor !== undefined && x.skor < 0.5, 'sil', i, yeniChip === -2 || yeniChip === i)).join('') : '<span class="soluk">Henüz taş yok</span>') +
      `</div><div class="satir"><button class="dugme k" data-e="sahte">+ Sahte okey</button><button class="dugme k" data-e="temizle">Elimi temizle</button></div></div>`;
    h += `<div class="kart" ${kartAnim(3)}><h2>Taş ekle</h2><p class="soluk">Eksik ya da yanlış okunanlar için</p><div class="palet">${palet('ekle', okey)}</div></div>`;

    h += `<div class="kart" ${kartAnim(4)}>`;
    if (el.length < 3) h += `<span class="soluk">Sonuç, en az 3 taş girince burada görünür.</span>`;
    else {
      const s = hesapla(el);
      h += `<div class="puan ${s.acabilir ? 'iyi' : 'kotu'}">${s.skor}<small> puan</small></div>
        <div class="bar"><i data-w="${Math.min(s.skor / 101, 1) * 100}" style="background:${s.acabilir ? 'var(--iyi)' : 'var(--uyari)'}"></i></div><div class="skala"><span>0</span><span>101</span></div>
        <p style="font-weight:500">${s.acabilir ? '✅ 101 ile per/seri açabilirsin' : `❌ Per/seri ile açamazsın (${101 - s.skor} puan eksik)`}</p>
        <p style="font-weight:500;margin-top:0">${s.cift >= 5 ? '✅' : '❌'} Çift açma: ${s.cift} çift (en az 5 gerekir)</p>`;
      s.melds.forEach((m) => {
        h += `<div class="meld"><b>${m.t}</b>${m.tiles.map((t) => chip(t.c, t.n, t.j, t.j ? 'joker = ' + t.n : '')).join('')}<em>${m.sc} → ${Math.floor(m.sc / 3)}${m.sc % 3 ? ' yan ' + (m.sc % 3) : ''}</em></div>`;
      });
      h += `<p style="font-weight:500;margin-top:12px">Dizilemeyen taşlar (toplam ${s.kalanPuan} puan):</p><div class="chips">` +
        s.kalan.map((i) => chip(Math.floor(i / 13), (i % 13) + 1)).join('') + Array.from({ length: s.serbestJoker }, () => chip(0, 0, true, 'joker')).join('') +
        (!s.kalan.length && !s.serbestJoker ? '<span class="soluk">Yok, elin tamamen dizildi 🎉</span>' : '') + `</div>
        <p style="font-weight:500">🎯 Toplam orta değeri: ${s.ortaDeger}${s.yan ? ' yan ' + s.yan : ''}</p>
        <div class="satir"><button class="dugme k ${kaydedildi ? '' : 'ana'}" data-e="geciKaydet" ${kaydedildi ? 'disabled' : ''}>${kaydedildi ? '✓ Kaydedildi' : '💾 Geçmişe kaydet'}</button><button class="dugme k" data-e="aktarAc">📝 Yazboza ekle</button></div>
        <p class="soluk">Not: 12-13-1 geçerli değil. Joker, serinin altında ya da üstünde en çok puan getireceği yere konur.</p>`;
    }
    h += `</div>`;
  }
  h += `</div>`;
  if (aktarAcik) {
    const s = el.length >= 3 ? hesapla(el) : { kalanPuan: 0 };
    h += `<div class="sheet" data-e="aktarKapat"><div onclick="event.stopPropagation()"><h2>Kimin yazbozuna eklensin?</h2><p class="soluk">Dizilemeyen taşların puanı (${s.kalanPuan}) yazılır.</p>` +
      yazboz.oyuncular.map((ad, i) => `<button class="dugme" data-e="aktar" data-i="${i}">${esc(ad || 'Oyuncu ' + (i + 1))}</button>`).join('') + `<button class="dugme k" style="width:auto;display:inline-block" data-e="aktarKapat">Vazgeç</button></div></div>`;
  }
  return h;
}

function toplamlar() {
  return yazboz.oyuncular.map((_, i) => yazboz.turlar.reduce((a, r) => a + (parseInt(r[i], 10) || 0), 0));
}
function toplamHtml() {
  const tp = toplamlar(), var_ = yazboz.turlar.some((r) => r.some((v) => v !== '' && v !== undefined)), en = Math.min(...tp);
  return tp.map((v) => {
    const asti = yazboz.sinir > 0 && v >= yazboz.sinir, lider = var_ && v === en;
    return `<div class="t" style="color:${asti ? 'var(--kotu)' : lider ? 'var(--iyi)' : 'var(--yazi)'}">${v}<small>${asti ? '⚠ sınıra ulaştı' : lider ? '👑 önde' : ''}</small></div>`;
  }).join('');
}
function renderYazboz(anim) {
  const n = yazboz.oyuncular.length, kolon = `26px repeat(${n},1fr) 28px`;
  let h = `<div class="${anim ? 'gir' : ''}"><div class="kart"><div class="satir ara" style="margin:0"><h2 style="font-size:18px">📝 Yazboz</h2>
    <div class="satir" style="margin:0"><button class="dugme k" data-e="yzKisi" data-i="-1">−</button><b>${n} kişi</b><button class="dugme k" data-e="yzKisi" data-i="1">+</button></div></div>
    <div class="yz" style="grid-template-columns:${kolon};margin-top:12px"><span></span>` +
    yazboz.oyuncular.map((ad, i) => `<input class="g" style="font-weight:700;font-size:11px;padding:7px 1px" maxlength="12" placeholder="Oyuncu ${i + 1}" value="${esc(ad)}" data-yz="ad" data-i="${i}">`).join('') + `<span></span></div>`;
  yazboz.turlar.forEach((r, ri) => {
    h += `<div class="yz" style="grid-template-columns:${kolon}"><span class="no">${ri + 1}</span>` +
      yazboz.oyuncular.map((_, i) => `<input class="g" inputmode="text" maxlength="5" placeholder="-" value="${esc(r[i] === undefined ? '' : r[i])}" data-yz="p" data-r="${ri}" data-i="${i}">`).join('') +
      `<span class="x" data-e="yzTurSil" data-i="${ri}">✕</span></div>`;
  });
  h += `<div class="yz toplam" id="toplamSatir" style="grid-template-columns:${kolon}"><span class="no">Σ</span>${toplamHtml()}<span></span></div>
    <div class="satir"><button class="dugme k ana" data-e="yzTur">+ Tur ekle</button><button class="dugme k" data-e="yzSinir">${yazboz.sinir > 0 ? 'Sınır: ' + yazboz.sinir + ' (açık)' : 'Sınır: kapalı'}</button><button class="dugme k" data-e="yzSifirla">Sıfırla</button></div>
    <p class="soluk">Düşük puan öndedir. Eksi puan için "-" kullan (örn. -101). Sınır, elenme puanını işaretler.</p></div>
    <div class="kart"><h2>🎲 Zar at</h2><div class="satir"><span class="zar" id="z0">${zarlar[0]}</span><span class="zar" id="z1">${zarlar[1]}</span><b style="font-size:20px" id="zt">= ${zarlar[0] + zarlar[1]}</b><button class="dugme k ana" data-e="zarAt">At</button></div></div>
    <div class="kart"><h2>🎯 Kim başlasın?</h2><div class="satir" id="kisiler">` +
    yazboz.oyuncular.map((ad, i) => `<span class="kisi ${baslayan === i ? 's' : ''}">${esc(ad || 'Oyuncu ' + (i + 1))}</span>`).join('') + `</div><div class="satir"><button class="dugme k ana" data-e="kimBaslasin">Seç</button></div></div></div>`;
  return h;
}

const tarih = (z) => { const d = new Date(z), p = (n) => String(n).padStart(2, '0'); return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}  ${p(d.getHours())}:${p(d.getMinutes())}`; };
function renderGecmis(anim) {
  let h = `<div class="${anim ? 'gir' : ''}"><div class="satir ara" style="margin:0 0 10px"><h2 style="font-size:20px">🕘 Geçmiş</h2>${gecmis.length ? '<button class="dugme k" data-e="gecmisTemizle">Temizle</button>' : ''}</div>`;
  if (!gecmis.length) h += `<div class="kart"><span class="soluk">Henüz kayıt yok. Yeni bir tarama başlattığında önceki elin ve puanı burada otomatik saklanır. İstersen sonuç kartındaki "Geçmişe kaydet" düğmesiyle de ekleyebilirsin.</span></div>`;
  gecmis.forEach((g, i) => {
    h += `<div class="kart gecmis" ${kartAnim(Math.min(i, 6))}><div class="ust"><div><div class="soluk" style="margin:0">${tarih(g.zaman)}</div><div class="puan ${g.acabilir ? 'iyi' : 'kotu'}" style="font-size:30px">${g.skor}<small> puan</small></div></div>
      <div style="text-align:right"><div style="font-weight:500;font-size:12px">${g.acabilir ? '✅ 101 ile açılır' : '❌ açılamaz'}</div><div class="soluk" style="margin:0">Kalan: ${g.kalanPuan} • Çift: ${g.cift}</div>${g.okey ? `<div class="soluk" style="margin:0">Okey: ${RENK_AD[g.okey.c]} ${g.okey.n}</div>` : ''}</div></div>
      <div class="chips">${g.el.map((x) => chip(x.c, x.n, x.k === 'j')).join('')}</div>
      <div class="satir"><button class="dugme k ana" data-e="gecmisYukle" data-i="${g.id}">Bu eli aç</button><button class="dugme k" data-e="gecmisSil" data-i="${g.id}">Sil</button></div></div>`;
  });
  return h + '</div>';
}

const KURALLAR = [
  ['Taşlar', '106 taş vardır: 4 renk × 1-13 sayıdan ikişer takım ve 2 sahte okey. Oyuncular 21, başlayan 22 taş alır.'],
  ['Okey (joker)', "Yere açılan gösterge taşının bir üstü okeydir (13'ün üstü 1). Okey, istediğin taşın yerine geçer. Sahte okey ise okey taşının yerine geçer."],
  ['Per', 'Aynı sayıdan, farklı renklerde 3 ya da 4 taş. Örnek: kırmızı 7, sarı 7, mavi 7.'],
  ['Seri', 'Aynı renkte, ardışık en az 3 taş. Örnek: mavi 4-5-6. Bu uygulamada 12-13-1 geçerli değildir.'],
  ['Açma', 'Per ve serilerin sayı toplamı en az 101 olunca açabilirsin. Alternatif olarak 5 çift ile "çift açma" yapılır.'],
  ['Orta değer ve yan', 'Bir per ya da serinin toplamı 3\'e bölünür; bölüm orta değerdir, kalan "yan" olur. Örnek: 10-11-12-13 → 46 → 15 yan 1.'],
  ['Ceza', 'El bitince elde kalan taşların sayıları ceza puanı olur. Kurallar masadan masaya değişebilir, yazboza kendi kurallarınla yazarsın.'],
];
function renderDaha(anim) {
  const sec = (k, ad) => `<button class="dugme k ${tema === k ? 'ana' : ''}" data-e="temaSec" data-i="${k}">${ad}</button>`;
  return `<div class="${anim ? 'gir' : ''}"><h2 style="font-size:20px;margin-bottom:10px">✨ Daha fazla</h2>
    <div class="kart"><h2>🎨 Görünüm</h2><p class="soluk">"Sistem" seçiliyken telefonunun gece/gündüz ayarı izlenir.</p><div class="satir">${sec('sistem', '🌗 Sistem')}${sec('gunduz', '☀️ Gündüz')}${sec('gece', '🌙 Gece')}</div></div>
    <div class="kart"><h2>📸 İyi tarama için</h2>${['Istakanın tamamı kamera çerçevesinin içinde olsun.', 'Tüm taşlar yüzü yukarı bakmalı, ters taş olmasın.', 'Telefonu ıstakaya karşıdan, düz ve paralel tut.', 'Parlama ve gölge olmasın, ışık yeterli olsun.', 'Çerçevede ıstaka dışında taş ya da nesne bırakma.', 'Sahte okey otomatik tanınmaz, "+ Sahte okey" ile ekle.'].map((s) => `<p>• ${s}</p>`).join('')}</div>
    <h2 style="margin:6px 0 10px">📖 101 Okey rehberi</h2>` +
    KURALLAR.map(([b, s]) => `<div class="kart"><h3>${b}</h3><p style="margin:4px 0 0">${s}</p></div>`).join('') + `</div>`;
}

function render(anim) {
  const ust = ana.scrollTop;
  ana.innerHTML = [renderTara, renderYazboz, renderGecmis, renderDaha][sekme](anim);
  ana.scrollTop = anim ? 0 : ust;
  document.querySelectorAll('#nav button').forEach((b, i) => b.classList.toggle('aktif', i === sekme));
  requestAnimationFrame(() => requestAnimationFrame(() => document.querySelectorAll('.bar i[data-w]').forEach((e) => { e.style.width = e.dataset.w + '%'; })));
  yeniChip = -1;
  kaydet();
}

/* ---------- Geçmiş & yazboz işlemleri ---------- */
function gecmiseKaydet(elx, okeyx) {
  if (!elx || elx.length < 3) return false;
  const r = hesapla(elx);
  const imza = JSON.stringify(elx.map((x) => [x.k, x.c, x.n])) + JSON.stringify(okeyx);
  if (gecmis[0] && gecmis[0].imza === imza) return false;
  gecmis = [{ id: Date.now(), zaman: Date.now(), imza, okey: okeyx, el: elx.map(({ k, c, n }) => ({ k, c, n })), skor: r.skor, kalanPuan: r.kalanPuan, acabilir: r.acabilir, cift: r.cift }, ...gecmis].slice(0, 40);
  return true;
}
function puanAktar(i, puan) {
  const t2 = yazboz.turlar.map((r) => r.slice());
  let son = t2[t2.length - 1];
  if (!son || (son[i] !== '' && son[i] !== undefined)) { son = yazboz.oyuncular.map(() => ''); t2.push(son); }
  son[i] = String(puan);
  yazboz.turlar = t2;
}

/* ---------- Fotoğraf işleme ---------- */
async function fotoIsle(src, crop) {
  gecmiseKaydet(el, okey);
  yukleniyor = true; mesaj = ''; render(false);
  try {
    const { taslar, bilgi } = await tani(src, crop);
    const yeni = [], say = {}; let jk = 0;
    taslar.sort((a, b) => b.skor - a.skor);
    for (const x of taslar) {
      const c = Math.floor(x.cls / 13), n = (x.cls % 13) + 1;
      if (c === okey.c && n === okey.n) { if (jk < 2) { yeni.push({ k: 'j', skor: x.skor }); jk++; } }
      else { say[x.cls] = (say[x.cls] || 0) + 1; if (say[x.cls] <= 2) yeni.push({ k: 't', c, n, skor: x.skor }); }
    }
    yeni.sort((a, b) => (a.k === 'j' ? -1 : 0) - (b.k === 'j' ? -1 : 0) || (a.c || 0) - (b.c || 0) || (a.n || 0) - (b.n || 0));
    el = yeni; yeniChip = -2; kaydedildi = false;
    mesaj = `${yeni.length} taş bulundu. Turuncu çerçeveli taşlar emin olunmayanlar. Yanlışı silip eksiği aşağıdan ekle.\n(${bilgi})`;
  } catch (e) { mesaj = 'Hata: ' + (e && e.message ? e.message : e); }
  yukleniyor = false; render(false);
}
function dosyadanIsle(f) {
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => { kameraKapat(); fotoIsle(img, { sx: 0, sy: 0, sw: img.naturalWidth, sh: img.naturalHeight }); setTimeout(() => URL.revokeObjectURL(url), 5000); };
  img.onerror = () => { mesaj = 'Hata: fotoğraf açılamadı'; render(false); };
  img.src = url;
}

/* ---------- Kamera ---------- */
const IPUCLARI = ['📐 Istakayı çerçevenin içine sığdır', '🔼 Tüm taşlar yüzü yukarı bakmalı', '🚫 Ters çevrilmiş taş olmasın', '📱 Telefonu ıstakaya paralel ve düz tut', '💡 Işık yeterli olsun, parlama ve gölge olmasın', '🧹 Çerçevede ıstaka dışında taş ya da nesne kalmasın', '🔍 Sayılar net ve okunur görünsün'];
let akim = null, ipTimer = null, ipNo = 0, fenerAcik = false;
function cerceveYerlestir() {
  const W = innerWidth, H = innerHeight, fw = W * 0.94, fh = fw * 0.42, fx = (W - fw) / 2, fy = (H - fh) / 2 - H * 0.05;
  const c = $('#cerceve'); Object.assign(c.style, { left: fx + 'px', top: fy + 'px', width: fw + 'px', height: fh + 'px' });
  $('#kust').style.top = fy - 34 + 'px'; $('#kalt2').style.top = fy + fh + 8 + 'px';
  return { W, H, fx, fy, fw, fh };
}
async function kameraAc() {
  $('#kamera').classList.remove('gizli');
  cerceveYerlestir();
  try {
    akim = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    const v = $('#video'); v.srcObject = akim; await v.play().catch(() => {});
  } catch (e) {
    kameraKapat();
    mesaj = 'Kamera açılamadı (' + (e && e.name ? e.name : e) + '). Tarayıcı ayarlarından kamera iznini ver ya da "Galeriden seç" ile fotoğraf çek.'; render(false); return;
  }
  ipNo = 0; $('#kipucu').textContent = IPUCLARI[0];
  clearInterval(ipTimer);
  ipTimer = setInterval(() => { const k = $('#kipucu'); k.style.opacity = 0; setTimeout(() => { ipNo = (ipNo + 1) % IPUCLARI.length; k.textContent = IPUCLARI[ipNo]; k.style.opacity = 1; }, 250); }, 3200);
}
function kameraKapat() {
  clearInterval(ipTimer);
  if (akim) { akim.getTracks().forEach((t) => t.stop()); akim = null; }
  $('#kamera').classList.add('gizli'); fenerAcik = false;
}
function cek() {
  const v = $('#video'); if (!v.videoWidth) return;
  const { W, H, fx, fy, fw, fh } = cerceveYerlestir();
  const vw = v.videoWidth, vh = v.videoHeight, sc = Math.max(W / vw, H / vh);
  const ox = (vw * sc - W) / 2, oy = (vh * sc - H) / 2;
  const sx = Math.max(0, (fx + ox) / sc), sy = Math.max(0, (fy + oy) / sc);
  const sw = Math.min(vw - sx, fw / sc), sh = Math.min(vh - sy, fh / sc);
  // Görüntüyü dondur: kareyi kopyala ve kamerayı kapat
  const k = document.createElement('canvas'); k.width = vw; k.height = vh; k.getContext('2d').drawImage(v, 0, 0);
  kameraKapat();
  fotoIsle(k, { sx, sy, sw, sh });
}
async function fenerDegis() {
  try {
    const iz = akim && akim.getVideoTracks()[0]; fenerAcik = !fenerAcik;
    await iz.applyConstraints({ advanced: [{ torch: fenerAcik }] });
    $('#fener').textContent = fenerAcik ? '🔦' : '💡';
  } catch (e) { $('#fener').style.display = 'none'; }
}

/* ---------- Olaylar ---------- */
const sayac = { t: null };
const E = {
  sekme(t) { sekme = +t.dataset.i; render(true); },
  tema() { tema = { sistem: 'gunduz', gunduz: 'gece', gece: 'sistem' }[tema]; temaUygula(); kaydet(); },
  temaSec(t) { tema = t.dataset.i; temaUygula(); render(false); },
  okeySec(t) { okey = { c: +t.dataset.c, n: +t.dataset.n }; render(true); },
  okeyDegis() { okey = null; el = []; mesaj = ''; render(true); },
  ekle(t) {
    const c = +t.dataset.c, n = +t.dataset.n;
    if (c === okey.c && n === okey.n) { if (el.filter((x) => x.k === 'j').length < 2) { el.push({ k: 'j' }); yeniChip = el.length - 1; } }
    else if (el.filter((x) => x.k !== 'j' && x.c === c && x.n === n).length < 2) { el.push({ k: 't', c, n }); yeniChip = el.length - 1; }
    render(false);
  },
  sil(t) { el.splice(+t.dataset.i, 1); render(false); },
  sahte() { if (el.filter((x) => x.k === 'f').length < 2) { el.push({ k: 'f', c: okey.c, n: okey.n }); yeniChip = el.length - 1; } render(false); },
  temizle() { el = []; mesaj = ''; render(false); },
  kameraAc, kameraKapat, cek, fener: fenerDegis,
  galeri() { $('#dosya').click(); },
  geciKaydet() { gecmiseKaydet(el, okey); kaydedildi = true; render(false); },
  aktarAc() { aktarAcik = true; render(false); },
  aktarKapat() { aktarAcik = false; render(false); },
  aktar(t) { const s = hesapla(el); puanAktar(+t.dataset.i, s.kalanPuan); aktarAcik = false; render(false); alert('Yazboza eklendi.'); },
  gecmisYukle(t) { const g = gecmis.find((x) => x.id === +t.dataset.i); if (g) { okey = g.okey; el = g.el.map((x) => ({ ...x })); sekme = 0; render(true); } },
  gecmisSil(t) { gecmis = gecmis.filter((x) => x.id !== +t.dataset.i); render(false); },
  gecmisTemizle() { if (confirm('Tüm geçmiş silinsin mi?')) { gecmis = []; render(false); } },
  yzTur() { yazboz.turlar.push(yazboz.oyuncular.map(() => '')); render(false); },
  yzTurSil(t) { yazboz.turlar.splice(+t.dataset.i, 1); render(false); },
  yzKisi(t) {
    const d = +t.dataset.i, o = yazboz.oyuncular;
    if (d > 0 && o.length < 4) { o.push('Oyuncu ' + (o.length + 1)); yazboz.turlar.forEach((r) => r.push('')); }
    else if (d < 0 && o.length > 2) { o.pop(); yazboz.turlar.forEach((r) => r.pop()); }
    render(false);
  },
  yzSinir() { yazboz.sinir = yazboz.sinir > 0 ? 0 : 101; render(false); },
  yzSifirla() { if (confirm('Yazboz sıfırlansın mı? Tüm turlar silinir, oyuncu adları kalır.')) { yazboz.turlar = [yazboz.oyuncular.map(() => '')]; render(false); } },
  zarAt() {
    clearInterval(sayac.t); let k = 0;
    sayac.t = setInterval(() => {
      zarlar = [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
      [0, 1].forEach((i) => { const z = $('#z' + i); if (z) { z.textContent = zarlar[i]; z.classList.remove('sal'); void z.offsetWidth; z.classList.add('sal'); } });
      const zt = $('#zt'); if (zt) zt.textContent = '= ' + (zarlar[0] + zarlar[1]);
      if (++k > 9) clearInterval(sayac.t);
    }, 90);
  },
  kimBaslasin() {
    clearInterval(sayac.t); let k = 0; const hedef = Math.floor(Math.random() * yazboz.oyuncular.length), n = yazboz.oyuncular.length;
    sayac.t = setInterval(() => {
      k++; baslayan = k > 12 ? hedef : k % n;
      document.querySelectorAll('#kisiler .kisi').forEach((e, i) => e.classList.toggle('s', i === baslayan));
      if (k > 12) clearInterval(sayac.t);
    }, 110);
  },
};
document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-e]'); if (!t) return;
  const f = E[t.dataset.e]; if (f) f(t);
});
document.addEventListener('input', (ev) => {
  const t = ev.target; if (!t.dataset || !t.dataset.yz) return;
  if (t.dataset.yz === 'ad') yazboz.oyuncular[+t.dataset.i] = t.value;
  else { t.value = t.value.replace(/[^0-9-]/g, ''); yazboz.turlar[+t.dataset.r][+t.dataset.i] = t.value; const s = $('#toplamSatir'); if (s) s.innerHTML = '<span class="no">Σ</span>' + toplamHtml() + '<span></span>'; }
  dep.yaz('yazboz', yazboz);
});
$('#dosya').addEventListener('change', (ev) => { const f = ev.target.files && ev.target.files[0]; if (f) dosyadanIsle(f); ev.target.value = ''; });
addEventListener('resize', () => { if (!$('#kamera').classList.contains('gizli')) cerceveYerlestir(); });

/* ---------- Başlangıç ---------- */
temaUygula();
render(true);
modeliYukle()
  .then(() => { modelDurum = '✅ Model hazır (internetsiz çalışır)'; if (sekme === 0 && !yukleniyor) render(false); })
  .catch((e) => { modelDurum = '❌ Model yüklenemedi: ' + (e && e.message ? e.message : e); if (sekme === 0 && !yukleniyor) render(false); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
