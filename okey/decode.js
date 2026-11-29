// YOLO çıktısını taş listesine çevirir (NMS dahil). Sadece saf JS, kütüphane gerektirmez.
export const SINIF_SAYISI = 52;

function iou(a, b) {
  const x1 = Math.max(a.x1, b.x1), y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2), y2 = Math.min(a.y2, b.y2);
  const ic = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const alanA = (a.x2 - a.x1) * (a.y2 - a.y1);
  const alanB = (b.x2 - b.x1) * (b.y2 - b.y1);
  return ic / (alanA + alanB - ic + 1e-9);
}

export function nms(kutular, esik = 0.5) {
  const sirali = kutular.slice().sort((a, b) => b.skor - a.skor);
  const secilen = [];
  for (const k of sirali) {
    if (secilen.every((s) => iou(s, k) < esik)) secilen.push(k);
  }
  return secilen;
}

// out: Float32Array, shape: modelin çıktı şekli (bilinmiyorsa null), S: giriş boyutu
// Dönen kutular S x S (letterbox'lı) uzayda piksel koordinatlarıdır.
export function coz(out, shape, S, guven = 0.25, nmsEsik = 0.5) {
  const ham = [];
  const toplam = out.length;
  const K = 4 + SINIF_SAYISI;

  // Biçim 1: NMS'li çıktı [1, N, 6] = x1,y1,x2,y2,skor,sınıf
  const sonBoyut = shape ? shape[shape.length - 1] : null;
  if (sonBoyut === 6) {
    const N = toplam / 6;
    let maks = 0;
    for (let i = 0; i < N; i++) maks = Math.max(maks, out[i * 6 + 2], out[i * 6 + 3]);
    const olcek = maks <= 2 ? S : 1;
    for (let i = 0; i < N; i++) {
      const skor = out[i * 6 + 4];
      if (skor < guven) continue;
      ham.push({
        x1: out[i * 6] * olcek, y1: out[i * 6 + 1] * olcek,
        x2: out[i * 6 + 2] * olcek, y2: out[i * 6 + 3] * olcek,
        skor, cls: Math.round(out[i * 6 + 5]),
      });
    }
    return nms(ham, nmsEsik);
  }

  // Biçim 2: ham çıktı. Kanal sayısı K = 56. Kanal önde [1,56,N] ya da arkada [1,N,56].
  let kanalOnde = true;
  if (shape && shape.length >= 3) {
    if (shape[shape.length - 1] === K && shape[shape.length - 2] !== K) kanalOnde = false;
    else if (shape[shape.length - 2] === K) kanalOnde = true;
  }
  const N = toplam / K;
  const al = kanalOnde ? (i, k) => out[k * N + i] : (i, k) => out[i * K + k];

  const adaylar = [];
  for (let i = 0; i < N; i++) {
    let en = 0, ec = -1;
    for (let c = 0; c < SINIF_SAYISI; c++) {
      const v = al(i, 4 + c);
      if (v > en) { en = v; ec = c; }
    }
    if (en >= guven) adaylar.push({ i, skor: en, cls: ec });
  }
  // Koordinatlar normalize (0-1) mi yoksa piksel mi?
  let maks = 0;
  for (const a of adaylar) maks = Math.max(maks, al(a.i, 0), al(a.i, 1), al(a.i, 2), al(a.i, 3));
  const olcek = maks > 0 && maks <= 2 ? S : 1;
  for (const a of adaylar) {
    const cx = al(a.i, 0) * olcek, cy = al(a.i, 1) * olcek;
    const w = al(a.i, 2) * olcek, h = al(a.i, 3) * olcek;
    ham.push({ x1: cx - w / 2, y1: cy - h / 2, x2: cx + w / 2, y2: cy + h / 2, skor: a.skor, cls: a.cls });
  }
  return nms(ham, nmsEsik);
}
