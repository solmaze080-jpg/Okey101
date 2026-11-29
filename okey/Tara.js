import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Animated, Modal, ScrollView, TouchableOpacity, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import KameraEkrani from './KameraEkrani';
import { tani } from './detect';
import { RENK_ADLARI, hesapla } from './engine';
import { Chip, Dugme, Giris, Kart, Palet, Y, useTema } from './ui';

function PuanKutusu({ skor, acabilir }) {
  const { t } = useTema();
  const s = useRef(new Animated.Value(1)).current;
  const w = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(s, { toValue: 1.12, duration: 120, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, useNativeDriver: true }),
    ]).start();
    Animated.timing(w, { toValue: Math.min(skor / 101, 1), duration: 600, useNativeDriver: false }).start();
  }, [skor]);
  const renk = acabilir ? t.iyi : t.kotu;
  return (
    <View>
      <Animated.View style={{ transform: [{ scale: s }], alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'flex-end' }}>
        <Y w="b" boy={44} renk={renk} style={{ lineHeight: 52 }}>{skor}</Y>
        <Y w="m" boy={16} soluk style={{ marginBottom: 8, marginLeft: 6 }}>puan</Y>
      </Animated.View>
      <View style={{ height: 10, borderRadius: 6, backgroundColor: t.kenar, overflow: 'hidden', marginTop: 4 }}>
        <Animated.View
          style={{ height: 10, borderRadius: 6, backgroundColor: acabilir ? t.iyi : t.uyari, width: w.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 }}>
        <Y boy={11} soluk>0</Y>
        <Y boy={11} soluk>101</Y>
      </View>
    </View>
  );
}

function Yukleniyor() {
  const { t } = useTema();
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const d = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 700, useNativeDriver: true }),
      ])
    );
    d.start();
    return () => d.stop();
  }, []);
  return (
    <Animated.View style={{ alignItems: 'center', paddingVertical: 14, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }}>
      <ActivityIndicator size="large" color={t.vurgu} />
      <Y w="m" boy={14} style={{ marginTop: 8 }}>Taşlar okunuyor...</Y>
    </Animated.View>
  );
}

export default function Tara({ okey, setOkey, el, setEl, gecmis, gecmiseKaydet, oyuncular, puanAktar, modelDurum }) {
  const { t } = useTema();
  const [kameraAcik, setKameraAcik] = useState(false);
  const [yukleniyor, setYukleniyor] = useState(false);
  const [mesaj, setMesaj] = useState('');
  const [aktarAcik, setAktarAcik] = useState(false);
  const [kaydedildi, setKaydedildi] = useState(false);
  const sonuc = useMemo(() => (el.length >= 3 ? hesapla(el) : null), [el]);
  const onceki = gecmis && gecmis[0];

  useEffect(() => { setKaydedildi(false); }, [el]);

  function ekle(c, n) {
    if (okey && c === okey.c && n === okey.n) {
      if (el.filter((x) => x.k === 'j').length < 2) setEl([...el, { k: 'j' }]);
    } else if (el.filter((x) => x.k !== 'j' && x.c === c && x.n === n).length < 2) {
      setEl([...el, { k: 't', c, n }]);
    }
  }
  function sahteEkle() {
    if (el.filter((x) => x.k === 'f').length < 2) setEl([...el, { k: 'f', c: okey.c, n: okey.n }]);
  }

  async function fotoIsle(foto) {
    setKameraAcik(false);
    gecmiseKaydet(el, okey); // önceki taramayı otomatik sakla
    setYukleniyor(true);
    setMesaj('');
    try {
      const { taslar, bilgi } = await tani(foto.uri, foto.width, foto.height, foto.kirp);
      const yeni = [];
      const sayac = {};
      let jokerSayisi = 0;
      taslar.sort((a, b) => b.skor - a.skor);
      for (const x of taslar) {
        const c = Math.floor(x.cls / 13);
        const n = (x.cls % 13) + 1;
        if (c === okey.c && n === okey.n) {
          if (jokerSayisi < 2) { yeni.push({ k: 'j', skor: x.skor }); jokerSayisi++; }
        } else {
          sayac[x.cls] = (sayac[x.cls] || 0) + 1;
          if (sayac[x.cls] <= 2) yeni.push({ k: 't', c, n, skor: x.skor });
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

  async function galeri() {
    const r = await ImagePicker.launchImageLibraryAsync({ quality: 1 });
    if (!r.canceled && r.assets && r.assets[0]) fotoIsle({ uri: r.assets[0].uri, width: r.assets[0].width, height: r.assets[0].height, kirp: null });
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Y w="r" boy={12} soluk style={{ marginBottom: 8 }}>{modelDurum}</Y>

      {!okey ? (
        <Kart>
          <Y w="b" boy={17}>1) Okey taşını seç</Y>
          <Y boy={12} soluk style={{ marginTop: 2, marginBottom: 6 }}>
            Gösterge değil, okey (joker) olan taşı seç. Gösterge taşının bir üstü okeydir (13'ün üstü 1).
          </Y>
          <Palet onSec={(c, n) => setOkey({ c, n })} okey={null} />
        </Kart>
      ) : (
        <Kart>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View>
              <Y boy={12} soluk>Okey taşı (joker)</Y>
              <Y w="b" boy={20}>★ {RENK_ADLARI[okey.c]} {okey.n}</Y>
            </View>
            <Dugme kucuk yazi="Değiştir" onPress={() => { setOkey(null); setEl([]); setMesaj(''); }} />
          </View>
        </Kart>
      )}

      {okey ? (
        <View>
          <Kart gecikme={60}>
            <Y w="b" boy={17}>2) Istakayı tara</Y>
            <Y boy={12} soluk style={{ marginTop: 2 }}>Çerçeveye sığdır, düz tut, taşlar yüzü yukarı olsun.</Y>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <Dugme tur="ana" yazi="📷 Kamerayı aç" onPress={() => setKameraAcik(true)} disabled={yukleniyor} />
              <Dugme yazi="🖼️ Galeriden seç" onPress={galeri} disabled={yukleniyor} />
            </View>
            {yukleniyor ? <Yukleniyor /> : null}
            {mesaj ? <Y boy={11} soluk style={{ marginTop: 8 }}>{mesaj}</Y> : null}
            {onceki ? (
              <View style={{ marginTop: 10, flexDirection: 'row', alignItems: 'center' }}>
                <Y boy={12} soluk>Önceki tarama: </Y>
                <Y w="b" boy={13} renk={onceki.acabilir ? t.iyi : t.kotu}>{onceki.skor} puan</Y>
              </View>
            ) : null}
          </Kart>

          <Kart gecikme={120}>
            <Y w="b" boy={17}>Elin ({el.length} taş)</Y>
            <Y boy={12} soluk style={{ marginBottom: 8 }}>Silmek için taşa dokun</Y>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {el.length === 0 ? <Y boy={13} soluk>Henüz taş yok</Y> : null}
              {el.map((x, i) => (
                <Chip
                  key={i + '-' + x.k + x.c + x.n} c={x.c} n={x.n} j={x.k === 'j'}
                  alt={x.k === 'j' ? 'joker' : x.k === 'f' ? 'sahte' : ''}
                  uyari={x.skor !== undefined && x.skor < 0.5}
                  onPress={() => setEl(el.filter((_, k) => k !== i))}
                />
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              <Dugme kucuk yazi="+ Sahte okey" onPress={sahteEkle} />
              <Dugme kucuk yazi="Elimi temizle" onPress={() => { setEl([]); setMesaj(''); }} />
            </View>
          </Kart>

          <Kart gecikme={180}>
            <Y w="b" boy={17}>Taş ekle</Y>
            <Y boy={12} soluk style={{ marginBottom: 4 }}>Eksik ya da yanlış okunanlar için</Y>
            <Palet onSec={ekle} okey={okey} />
          </Kart>

          <Kart gecikme={240}>
            {!sonuc ? (
              <Y boy={13} soluk>Sonuç, en az 3 taş girince burada görünür.</Y>
            ) : (
              <View>
                <PuanKutusu skor={sonuc.skor} acabilir={sonuc.acabilir} />
                <Y w="m" boy={14} style={{ marginTop: 8 }}>
                  {sonuc.acabilir ? '✅ 101 ile per/seri açabilirsin' : `❌ Per/seri ile açamazsın (${101 - sonuc.skor} puan eksik)`}
                </Y>
                <Y w="m" boy={14} style={{ marginTop: 4 }}>
                  {sonuc.cift >= 5 ? '✅' : '❌'} Çift açma: {sonuc.cift} çift (en az 5 gerekir)
                </Y>
                {sonuc.melds.map((m, i) => (
                  <Giris key={i} gecikme={i * 70} style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', marginTop: 10 }}>
                    <Y w="b" boy={13} style={{ minWidth: 40, marginRight: 4 }}>{m.t}</Y>
                    {m.tiles.map((x, k) => <Chip key={k} c={x.c} n={x.n} j={x.j} alt={x.j ? `joker = ${x.n}` : ''} />)}
                    <Y boy={12} soluk style={{ marginLeft: 'auto' }}>
                      {m.sc} → {Math.floor(m.sc / 3)}{m.sc % 3 ? ` yan ${m.sc % 3}` : ''}
                    </Y>
                  </Giris>
                ))}
                <Y w="m" boy={13} style={{ marginTop: 12, marginBottom: 6 }}>Dizilemeyen taşlar (toplam {sonuc.kalanPuan} puan):</Y>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {sonuc.kalan.map((i, k) => <Chip key={'k' + k} c={Math.floor(i / 13)} n={(i % 13) + 1} />)}
                  {Array.from({ length: sonuc.serbestJoker }, (_, k) => <Chip key={'j' + k} j alt="joker" />)}
                  {sonuc.kalan.length === 0 && sonuc.serbestJoker === 0 ? <Y boy={13} soluk>Yok, elin tamamen dizildi 🎉</Y> : null}
                </View>
                <Y w="m" boy={14} style={{ marginTop: 12 }}>🎯 Toplam orta değeri: {sonuc.ortaDeger}{sonuc.yan ? ` yan ${sonuc.yan}` : ''}</Y>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 4 }}>
                  <Dugme
                    kucuk tur={kaydedildi ? 'ikincil' : 'ana'} yazi={kaydedildi ? '✓ Kaydedildi' : '💾 Geçmişe kaydet'}
                    disabled={kaydedildi}
                    onPress={() => { gecmiseKaydet(el, okey); setKaydedildi(true); }}
                  />
                  <Dugme kucuk yazi="📝 Yazboza ekle" onPress={() => setAktarAcik(true)} />
                </View>
                <Y boy={11} soluk style={{ marginTop: 8 }}>
                  Not: 12-13-1 geçerli değil. Joker, serinin altında ya da üstünde en çok puan getireceği yere konur.
                </Y>
              </View>
            )}
          </Kart>
        </View>
      ) : null}

      <KameraEkrani gorunur={kameraAcik} onKapat={() => setKameraAcik(false)} onBitti={fotoIsle} />

      <Modal visible={aktarAcik} transparent animationType="fade" onRequestClose={() => setAktarAcik(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
          <View style={{ backgroundColor: t.kart, borderRadius: 20, padding: 18 }}>
            <Y w="b" boy={17}>Kimin yazbozuna eklensin?</Y>
            <Y boy={12} soluk style={{ marginBottom: 8 }}>Dizilemeyen taşların puanı ({sonuc ? sonuc.kalanPuan : 0}) yazılır.</Y>
            {oyuncular.map((ad, i) => (
              <Dugme
                key={i} yazi={ad || `Oyuncu ${i + 1}`}
                onPress={() => { puanAktar(i, sonuc ? sonuc.kalanPuan : 0); setAktarAcik(false); Alert.alert('Eklendi', `${ad || 'Oyuncu ' + (i + 1)} için yazboza yazıldı.`); }}
              />
            ))}
            <Dugme kucuk yazi="Vazgeç" onPress={() => setAktarAcik(false)} />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
