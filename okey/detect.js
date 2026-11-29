import * as IM from 'expo-image-manipulator';
import jpeg from 'jpeg-js';
import { toByteArray } from 'base64-js';
import { loadTensorflowModel } from 'react-native-fast-tflite';
import { File, Paths } from 'expo-file-system';
import { coz } from './decode';

const MODEL_ADRES = 'https://raw.githubusercontent.com/solmaze080-jpg/Okey101/main/okey/best.tflite';
const MODEL_DOSYA = 'okey_model_v4.tflite';

// Modeli ilk açılışta bir kez indirir, sonra telefondan (internetsiz) kullanır
async function modelYolu() {
  const hedef = new File(Paths.document, MODEL_DOSYA);
  if (!hedef.exists || (hedef.size || 0) < 10000000) {
    if (hedef.exists) hedef.delete();
    await File.downloadFileAsync(MODEL_ADRES, hedef);
  }
  return hedef.uri;
}

let modelSozu = null;
export function modeliYukle() {
  if (!modelSozu) {
    modelSozu = modelYolu()
      .then((uri) => loadTensorflowModel({ url: uri }, []))
      .catch((e) => { modelSozu = null; throw e; });
  }
  return modelSozu;
}


// Fotoğrafı istenen kenar uzunluğuna küçültüp base64 JPEG döndürür
async function kucult(uri, genislik, yukseklik, hedef, crop) {
  const resize = genislik >= yukseklik ? { width: hedef } : { height: hedef };
  // Yeni sürüm API
  if (IM.ImageManipulator && IM.ImageManipulator.manipulate) {
    const ctx = IM.ImageManipulator.manipulate(uri);
    if (crop) ctx.crop(crop);
    ctx.resize(resize);
    const resim = await ctx.renderAsync();
    return await resim.saveAsync({ format: IM.SaveFormat.JPEG, compress: 0.95, base64: true });
  }
  // Eski sürüm API
  return await IM.manipulateAsync(uri, crop ? [{ crop }, { resize }] : [{ resize }], { format: IM.SaveFormat.JPEG, compress: 0.95, base64: true });
}

// Döndürür: { taslar: [{cls, skor, cx, cy}], bilgi: string }
export async function tani(uri, genislik, yukseklik, kirp) {
  const model = await modeliYukle();

  const girisBilgi = model.inputs && model.inputs[0] ? model.inputs[0] : null;
  const cikisBilgi = model.outputs && model.outputs[0] ? model.outputs[0] : null;
  const girisSekil = girisBilgi && girisBilgi.shape ? Array.from(girisBilgi.shape) : [1, 960, 960, 3];
  const cikisSekil = cikisBilgi && cikisBilgi.shape ? Array.from(cikisBilgi.shape) : null;
  const nchw = girisSekil.length === 4 && girisSekil[1] === 3 && girisSekil[3] !== 3;
  const S = nchw ? girisSekil[2] : girisSekil[1];

  let cw = genislik, ch = yukseklik, crop = null;
  if (kirp && genislik && yukseklik && genislik <= yukseklik) {
    cw = Math.round((kirp.x1 - kirp.x0) * genislik);
    ch = Math.round((kirp.y1 - kirp.y0) * yukseklik);
    crop = { originX: Math.round(kirp.x0 * genislik), originY: Math.round(kirp.y0 * yukseklik), width: cw, height: ch };
  }
  const kucuk = await kucult(uri, cw || S, ch || S, S, crop);
  const baytlar = toByteArray(kucuk.base64);
  const resim = jpeg.decode(baytlar, { useTArray: true, formatAsRGBA: true });
  const w = resim.width, h = resim.height;
  const olcek = Math.min(S / w, S / h);
  const nw = Math.round(w * olcek), nh = Math.round(h * olcek);
  const dx = Math.floor((S - nw) / 2), dy = Math.floor((S - nh) / 2);

  const giris = new Float32Array(S * S * 3).fill(114 / 255);
  const src = resim.data;
  for (let y = 0; y < nh; y++) {
    const sy = Math.min(h - 1, Math.floor(y / olcek));
    for (let x = 0; x < nw; x++) {
      const sx = Math.min(w - 1, Math.floor(x / olcek));
      const si = (sy * w + sx) * 4;
      const ox = x + dx, oy = y + dy;
      if (nchw) {
        const p = oy * S + ox;
        giris[p] = src[si] / 255;
        giris[S * S + p] = src[si + 1] / 255;
        giris[2 * S * S + p] = src[si + 2] / 255;
      } else {
        const di = (oy * S + ox) * 3;
        giris[di] = src[si] / 255;
        giris[di + 1] = src[si + 1] / 255;
        giris[di + 2] = src[si + 2] / 255;
      }
    }
  }

  const ciktilar = await model.run([giris.buffer]);
  const out = new Float32Array(ciktilar[0]);
  const kutular = coz(out, cikisSekil, S, 0.25, 0.5);

  const taslar = kutular.map((k) => ({
    cls: k.cls, skor: k.skor,
    cx: ((k.x1 + k.x2) / 2 - dx) / olcek / w,
    cy: ((k.y1 + k.y2) / 2 - dy) / olcek / h,
  }));
  return { taslar, bilgi: `giriş ${girisSekil.join('x')}, çıkış ${cikisSekil ? cikisSekil.join('x') : '?'}, ${taslar.length} taş` };
}
