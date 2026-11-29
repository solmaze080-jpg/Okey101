import React, { useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, ActivityIndicator, Alert, StyleSheet, StatusBar, Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { tani } from './detect';
import { RENK_ADLARI, RENK_KODLARI, hesapla, okeyBul } from './engine';

function Chip({ c, n, j, alt, uyari, onPress }) {
  return (
    <TouchableOpacity disabled={!onPress} onPress={onPress} style={[st.chip, uyari && st.chipUyari]}>
      <Text style={[st.chipSayi, { color: j ? '#111' : RENK_KODLARI[c] }]}>{j ? '★' : n}</Text>
      {alt ? <Text style={st.chipAlt}>{alt}</Text> : null}
    </TouchableOpacity>
  );
}

function Palet({ onSec, okey }) {
  return (
    <View>
      {[0, 1, 2, 3].map((c) => (
        <View key={c}>
          <Text style={[st.renkBaslik, { color: RENK_KODLARI[c] }]}>{RENK_ADLARI[c]}</Text>
          <View style={st.izgara}>
            {Array.from({ length: 13 }, (_, i) => i + 1).map((n) => {
              const o = okey && okey.c === c && okey.n === n;
              return (
                <TouchableOpacity key={n} style={st.tus} onPress={() => onSec(c, n)}>
                  <Text style={[st.tusYazi, { color: RENK_KODLARI[c] }]}>{o ? '★' : n}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

export default function App() {
  const [gos, setGos] = useState(null);
  const [el, setEl] = useState([]);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const okey = okeyBul(gos);

  const sonuc = useMemo(() => (el.length >= 3 ? hesapla(el) : null), [el]);

  function ekle(c, n) {
    if (okey && c === okey.c && n === okey.n) {
      if (el.filter((x) => x.k === 'j').length < 2) setEl([...el, { k: 'j' }]);
    } else if (el.filter((x) => x.k !== 'j' && x.c === c && x.n === n).length < 2) {
      setEl([...el, { k: 't', c, n }]);
    }
  }
  function sahteEkle() {
    if (!okey) return;
    if (el.filter((x) => x.k === 'f').length < 2) setEl([...el, { k: 'f', c: okey.c, n: okey.n }]);
  }
  function sil(i) {
    setEl(el.filter((_, k) => k !== i));
  }

  async function fotoIsle(asset) {
    setYukleniyor(true);
    setMesaj('');
    try {
      const { taslar, bilgi } = await tani(asset.uri, asset.width, asset.height);
      const yeni = [];
      const sayac = {};
      let jokerSayisi = 0;
      taslar.sort((a, b) => b.skor - a.skor);
      for (const t of taslar) {
        const c = Math.floor(t.cls / 13);
        const n = (t.cls % 13) + 1;
        if (okey && c === okey.c && n === okey.n) {
          if (jokerSayisi < 2) { yeni.push({ k: 'j', skor: t.skor }); jokerSayisi++; }
        } else {
          sayac[t.cls] = (sayac[t.cls] || 0) + 1;
          if (sayac[t.cls] <= 2) yeni.push({ k: 't', c, n, skor: t.skor });
        }
      }
      yeni.sort((a, b) => (a.k === 'j' ? -1 : 0) - (b.k === 'j' ? -1 : 0) || (a.c || 0) - (b.c || 0) || (a.n || 0) - (b.n || 0));
      setEl(yeni);
      setMesaj(`${yeni.length} taş bulundu. Turuncu çerçeveli taşlar emin olunmayanlar. Yanlışı silip eksiği aşağıdan ekle.\n(${bilgi})`);
    } catch (e) {
      setMesaj('Hata: ' + (e && e.message ? e.message : String(e)));
    }
    setYukleniyor(false);
  }

  async function cek() {
    if (!gos) { Alert.alert('Önce göstergeyi seç'); return; }
    const izin = await ImagePicker.requestCameraPermissionsAsync();
    if (!izin.granted) { Alert.alert('Kamera izni gerekli'); return; }
    const r = await ImagePicker.launchCameraAsync({ quality: 1 });
    if (!r.canceled && r.assets && r.assets[0]) fotoIsle(r.assets[0]);
  }
  async function galeri() {
    if (!gos) { Alert.alert('Önce göstergeyi seç'); return; }
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 1 });
    if (!r.canceled && r.assets && r.assets[0]) fotoIsle(r.assets[0]);
  }

  return (
    <View style={st.kok}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={st.icerik}>
        <Text style={st.baslik}>🀄 101 Okey Hesaplayıcı</Text>

        <View style={st.kart}>
          {!gos ? (
            <View>
              <Text style={st.etiket}>1) Yere açılan göstergeyi seç</Text>
              <Palet onSec={(c, n) => setGos({ c, n })} okey={null} />
            </View>
          ) : (
            <View>
              <Text style={st.etiket}>
                Gösterge: <Text style={{ color: RENK_KODLARI[gos.c], fontWeight: '700' }}>{RENK_ADLARI[gos.c]} {gos.n}</Text>
                {'  →  Okey: '}
                <Text style={{ color: RENK_KODLARI[okey.c], fontWeight: '700' }}>{RENK_ADLARI[okey.c]} {okey.n} ★</Text>
              </Text>
              <TouchableOpacity style={st.dugme} onPress={() => { setGos(null); setEl([]); setMesaj(''); }}>
                <Text style={st.dugmeYazi}>Göstergeyi değiştir</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {gos ? (
          <View>
            <View style={st.kart}>
              <Text style={st.etiket}>2) Istakanı karşıdan, düz ve yakından çek</Text>
              <View style={st.satir}>
                <TouchableOpacity style={[st.dugme, st.dugmeAna]} onPress={cek} disabled={yukleniyor}>
                  <Text style={[st.dugmeYazi, { color: '#fff' }]}>📷 Fotoğraf çek</Text>
                </TouchableOpacity>
                <TouchableOpacity style={st.dugme} onPress={galeri} disabled={yukleniyor}>
                  <Text style={st.dugmeYazi}>🖼️ Galeriden seç</Text>
                </TouchableOpacity>
              </View>
              {yukleniyor ? <ActivityIndicator style={{ marginTop: 12 }} size="large" /> : null}
              {mesaj ? <Text style={st.mesaj}>{mesaj}</Text> : null}
            </View>

            <View style={st.kart}>
              <Text style={st.etiket}>Elin: {el.length} taş (silmek için dokun)</Text>
              <View style={st.chipSatir}>
                {el.length === 0 ? <Text style={st.soluk}>Henüz taş yok</Text> : null}
                {el.map((x, i) => (
                  <Chip
                    key={i} c={x.c} n={x.n} j={x.k === 'j'}
                    alt={x.k === 'j' ? 'joker' : x.k === 'f' ? 'sahte' : ''}
                    uyari={x.skor !== undefined && x.skor < 0.5}
                    onPress={() => sil(i)}
                  />
                ))}
              </View>
              <View style={st.satir}>
                <TouchableOpacity style={st.dugme} onPress={sahteEkle}><Text style={st.dugmeYazi}>+ Sahte okey</Text></TouchableOpacity>
                <TouchableOpacity style={st.dugme} onPress={() => { setEl([]); setMesaj(''); }}><Text style={st.dugmeYazi}>Elimi temizle</Text></TouchableOpacity>
              </View>
            </View>

            <View style={st.kart}>
              <Text style={st.etiket}>Taş ekle (eksik ya da yanlış okunanlar için)</Text>
              <Palet onSec={ekle} okey={okey} />
            </View>

            <View style={st.kart}>
              {!sonuc ? (
                <Text style={st.soluk}>Sonuç, en az 3 taş girince burada görünür.</Text>
              ) : (
                <View>
                  <Text style={[st.buyuk, { color: sonuc.acabilir ? '#1b7f3b' : '#b3261e' }]}>{sonuc.skor} puan</Text>
                  <Text style={st.satirMetin}>
                    {sonuc.acabilir ? '✅ 101 ile per/seri açabilirsin' : `❌ Per/seri ile açamazsın (${101 - sonuc.skor} puan eksik)`}
                  </Text>
                  <Text style={st.satirMetin}>
                    {sonuc.cift >= 5 ? '✅' : '❌'} Çift açma: <Text style={{ fontWeight: '700' }}>{sonuc.cift}</Text> çift (en az 5 gerekir)
                  </Text>
                  {sonuc.melds.map((m, i) => (
                    <View key={i} style={st.meld}>
                      <Text style={st.meldBaslik}>{m.t}</Text>
                      {m.tiles.map((t, k) => <Chip key={k} c={t.c} n={t.n} j={t.j} alt={t.j ? `joker = ${t.n}` : ''} />)}
                      <Text style={st.meldPuan}>
                        {m.sc} → {Math.floor(m.sc / 3)}{m.sc % 3 ? ` yan ${m.sc % 3}` : ''}
                      </Text>
                    </View>
                  ))}
                  <Text style={[st.etiket, { marginTop: 12 }]}>Dizilemeyen taşlar (toplam {sonuc.kalanPuan} puan):</Text>
                  <View style={st.chipSatir}>
                    {sonuc.kalan.map((i, k) => <Chip key={'k' + k} c={Math.floor(i / 13)} n={(i % 13) + 1} />)}
                    {Array.from({ length: sonuc.serbestJoker }, (_, k) => <Chip key={'j' + k} j alt="joker" />)}
                    {sonuc.kalan.length === 0 && sonuc.serbestJoker === 0 ? <Text style={st.soluk}>Yok, elin tamamen dizildi 🎉</Text> : null}
                  </View>
                  <Text style={[st.satirMetin, { marginTop: 12 }]}>
                    🎯 Toplam orta değeri: <Text style={{ fontWeight: '700' }}>{sonuc.ortaDeger}{sonuc.yan ? ` yan ${sonuc.yan}` : ''}</Text>
                  </Text>
                  <Text style={st.soluk}>Not: 12-13-1 geçerli değil. Joker, serinin altında ya da üstünde en çok puan getireceği yere konur.</Text>
                </View>
              )}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const st = StyleSheet.create({
  kok: { flex: 1, backgroundColor: '#f6f3ec', paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44 },
  icerik: { padding: 12, paddingBottom: 60 },
  baslik: { fontSize: 20, fontWeight: '700', marginVertical: 8, color: '#1d1d1b' },
  kart: { backgroundColor: '#fff', borderRadius: 14, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: '#ddd8cc' },
  etiket: { fontSize: 13, color: '#4a4a46', marginBottom: 8 },
  soluk: { fontSize: 12, color: '#8a8a84', marginTop: 6 },
  renkBaslik: { fontSize: 13, marginTop: 6, marginBottom: 4, fontWeight: '600' },
  izgara: { flexDirection: 'row', flexWrap: 'wrap' },
  tus: { width: '14.28%', padding: 2 },
  tusYazi: { borderWidth: 1, borderColor: '#ddd8cc', backgroundColor: '#fbf6e6', borderRadius: 8, textAlign: 'center', paddingVertical: 9, fontSize: 16, fontWeight: '700', overflow: 'hidden' },
  satir: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 },
  dugme: { borderWidth: 1, borderColor: '#ddd8cc', backgroundColor: '#fff', borderRadius: 10, paddingVertical: 10, paddingHorizontal: 14, marginRight: 8, marginTop: 4 },
  dugmeAna: { backgroundColor: '#1d1d1b', borderColor: '#1d1d1b' },
  dugmeYazi: { fontSize: 14, color: '#1d1d1b' },
  mesaj: { marginTop: 10, fontSize: 12, color: '#4a4a46' },
  chipSatir: { flexDirection: 'row', flexWrap: 'wrap' },
  chip: { borderWidth: 1, borderColor: '#ddd8cc', backgroundColor: '#fbf6e6', borderRadius: 8, minWidth: 36, paddingVertical: 6, paddingHorizontal: 5, marginRight: 5, marginBottom: 5, alignItems: 'center' },
  chipUyari: { borderColor: '#e8890c', borderWidth: 2 },
  chipSayi: { fontSize: 16, fontWeight: '700' },
  chipAlt: { fontSize: 9, color: '#6b6b66', marginTop: 2 },
  buyuk: { fontSize: 30, fontWeight: '800' },
  satirMetin: { fontSize: 14, marginTop: 6, color: '#1d1d1b' },
  meld: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 10 },
  meldBaslik: { fontWeight: '700', minWidth: 40, marginRight: 4 },
  meldPuan: { fontSize: 13, color: '#6b6b66', marginLeft: 'auto' },
});
