// 101 Okey hesaplama motoru
export const RENK_ADLARI = ['Kırmızı', 'Sarı', 'Mavi', 'Siyah'];
export const RENK_KODLARI = ['#d93025', '#d99200', '#1a6fe0', '#222222'];
export const RENKLER = ['kirmizi', 'sari', 'mavi', 'siyah'];
export const SINIFLAR = [];
for (const r of RENKLER) for (let n = 1; n <= 13; n++) SINIFLAR.push(`${r}_${n}`);

// Gösterge taşından okey (joker) taşını bulur
export function okeyBul(gos) {
  return gos ? { c: gos.c, n: (gos.n % 13) + 1 } : null;
}

// cnt: 52 elemanlı dizi (renk*13 + sayı-1), jk: joker sayısı
export function coz(cnt0, jk0) {
  const memo = new Map();
  const cnt = cnt0.slice();

  function rec(jk) {
    let i = -1;
    for (let x = 0; x < 52; x++) {
      if (cnt[x] > 0) { i = x; break; }
    }
    if (i < 0) return { s: 0, m: [], l: [] };
    const key = cnt.join('') + '|' + jk;
    if (memo.has(key)) return memo.get(key);

    const c = Math.floor(i / 13);
    const n = (i % 13) + 1;

    // 1) bu taşı dizilmeden bırak
    cnt[i]--;
    const r0 = rec(jk);
    cnt[i]++;
    let best = { s: r0.s, m: r0.m, l: [i, ...r0.l] };

    // 2) seri (aynı renk, ardışık, en az 3)
    for (let s = 1; s <= n; s++) {
      for (let L = Math.max(3, n - s + 1); L <= Math.min(13, 14 - s); L++) {
        const used = [];
        const tiles = [];
        let jn = 0, sc = 0, ok = true;
        for (let q = s; q < s + L; q++) {
          const idx = c * 13 + q - 1;
          const kullanilan = used.filter((u) => u === idx).length;
          if (q === n || cnt[idx] - kullanilan > 0) {
            used.push(idx);
            tiles.push({ c, n: q, j: false });
          } else {
            jn++;
            tiles.push({ c, n: q, j: true });
            if (jn > jk) { ok = false; break; }
          }
          sc += q;
        }
        if (!ok) continue;
        used.forEach((u) => cnt[u]--);
        const rr = rec(jk - jn);
        used.forEach((u) => cnt[u]++);
        if (sc + rr.s > best.s) {
          best = { s: sc + rr.s, m: [{ t: 'Seri', tiles, sc }, ...rr.m], l: rr.l };
        }
      }
    }

    // 3) per (aynı sayı, farklı renkler, 3 veya 4 taş)
    const diger = [0, 1, 2, 3].filter((x) => x !== c);
    for (let a = 0; a < 27; a++) {
      const ch = [a % 3, Math.floor(a / 3) % 3, Math.floor(a / 9) % 3];
      let size = 1, jn = 0, ok = true;
      const tiles = [{ c, n, j: false }];
      const used = [i];
      for (let k = 0; k < 3; k++) {
        const idx = diger[k] * 13 + n - 1;
        if (ch[k] === 1) {
          if (cnt[idx] > 0) { size++; used.push(idx); tiles.push({ c: diger[k], n, j: false }); }
          else { ok = false; break; }
        } else if (ch[k] === 2) {
          size++; jn++; tiles.push({ c: diger[k], n, j: true });
        }
      }
      if (!ok || size < 3 || jn > jk) continue;
      used.forEach((u) => cnt[u]--);
      const rr = rec(jk - jn);
      used.forEach((u) => cnt[u]++);
      const sc = n * size;
      if (sc + rr.s > best.s) {
        best = { s: sc + rr.s, m: [{ t: 'Per', tiles, sc }, ...rr.m], l: rr.l };
      }
    }

    memo.set(key, best);
    return best;
  }
  return rec(jk0);
}

// el: [{k:'t'|'f', c, n} | {k:'j'}]
export function hesapla(el) {
  const cnt = new Array(52).fill(0);
  let jk = 0;
  for (const x of el) {
    if (x.k === 'j') jk++;
    else cnt[x.c * 13 + x.n - 1]++;
  }
  const res = coz(cnt, jk);
  let usedJ = 0;
  res.m.forEach((m) => m.tiles.forEach((t) => { if (t.j) usedJ++; }));
  const freeJ = jk - usedJ;
  const kalanPuan = res.l.reduce((a, i) => a + ((i % 13) + 1), 0);

  let pairs = 0, singles = 0;
  for (let i = 0; i < 52; i++) {
    pairs += Math.floor(cnt[i] / 2);
    if (cnt[i] === 1) singles++;
  }
  const pj = Math.min(jk, singles);
  pairs += pj + Math.floor((jk - pj) / 2);

  let tv = 0, ty = 0;
  res.m.forEach((m) => { tv += Math.floor(m.sc / 3); ty += m.sc % 3; });

  return { skor: res.s, melds: res.m, kalan: res.l, serbestJoker: freeJ, kalanPuan, cift: pairs, ortaDeger: tv, yan: ty, acabilir: res.s >= 101 };
}
