import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, StatusBar, TouchableOpacity, View, useColorScheme } from 'react-native';
import { TemaContext, Y } from './ui';
import { TEMALAR, tasRenkleri } from './theme';
import { oku, yaz } from './depo';
import { hesapla } from './engine';
import { modeliYukle } from './detect';
import Tara from './Tara';
import Yazboz from './Yazboz';
import Gecmis from './Gecmis';
import Daha from './Daha';

const SEKMELER = [
  { ad: 'Tara', ik: '📷' },
  { ad: 'Yazboz', ik: '📝' },
  { ad: 'Geçmiş', ik: '🕘' },
  { ad: 'Daha', ik: '✨' },
];
const VARSAYILAN_YAZBOZ = { oyuncular: ['Oyuncu 1', 'Oyuncu 2', 'Oyuncu 3', 'Oyuncu 4'], turlar: [['', '', '', '']], sinir: 101 };
const TEMA_IKON = { sistem: '🌗', gunduz: '☀️', gece: '🌙' };
const TEMA_SIRA = ['sistem', 'gunduz', 'gece'];

function SekmeTus({ aktif, ad, ik, onPress, t }) {
  const s = useRef(new Animated.Value(aktif ? 1.15 : 1)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: aktif ? 1.18 : 1, useNativeDriver: true, bounciness: 14 }).start();
  }, [aktif]);
  return (
    <TouchableOpacity style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }} onPress={onPress} activeOpacity={0.7}>
      <Animated.Text style={{ fontSize: 22, transform: [{ scale: s }], opacity: aktif ? 1 : 0.55 }}>{ik}</Animated.Text>
      <Y w={aktif ? 'b' : 'm'} boy={11} renk={aktif ? t.vurgu : t.soluk}>{ad}</Y>
      <View style={{ height: 3, width: 22, borderRadius: 2, marginTop: 3, backgroundColor: aktif ? t.vurgu : 'transparent' }} />
    </TouchableOpacity>
  );
}

export default function App() {
  const sistemSemasi = useColorScheme();
  const [temaTercih, setTemaTercih] = useState('sistem');
  const [sekme, setSekme] = useState(0);
  const [okey, setOkey] = useState(null);
  const [el, setEl] = useState([]);
  const [gecmis, setGecmis] = useState([]);
  const [yazboz, setYazboz] = useState(VARSAYILAN_YAZBOZ);
  const [yuklendi, setYuklendi] = useState(false);
  const [modelDurum, setModelDurum] = useState('Model hazırlanıyor... (ilk açılışta internet gerekir, sadece bir kez)');
  const icerik = useRef(new Animated.Value(1)).current;

  const gece = temaTercih === 'gece' || (temaTercih === 'sistem' && sistemSemasi === 'dark');
  const tema = useMemo(() => ({ t: gece ? TEMALAR.gece : TEMALAR.gunduz, gece, renkler: tasRenkleri(gece) }), [gece]);
  const t = tema.t;

  // Kayıtlı verileri yükle
  useEffect(() => {
    (async () => {
      const [tp, gc, yz, ok, e] = await Promise.all([
        oku('tema', 'sistem'), oku('gecmis', []), oku('yazboz', VARSAYILAN_YAZBOZ), oku('okey', null), oku('el', []),
      ]);
      setTemaTercih(tp); setGecmis(gc); setYazboz(yz); setOkey(ok); setEl(e);
      setYuklendi(true);
    })();
  }, []);
  useEffect(() => { if (yuklendi) yaz('tema', temaTercih); }, [temaTercih, yuklendi]);
  useEffect(() => { if (yuklendi) yaz('gecmis', gecmis); }, [gecmis, yuklendi]);
  useEffect(() => { if (yuklendi) yaz('yazboz', yazboz); }, [yazboz, yuklendi]);
  useEffect(() => { if (yuklendi) yaz('okey', okey); }, [okey, yuklendi]);
  useEffect(() => { if (yuklendi) yaz('el', el.map(({ k, c, n }) => ({ k, c, n }))); }, [el, yuklendi]);

  useEffect(() => {
    modeliYukle()
      .then(() => setModelDurum('✅ Model hazır (internetsiz çalışır)'))
      .catch((e) => setModelDurum('❌ Model yüklenemedi: ' + (e && e.message ? e.message : String(e))));
  }, []);

  function sekmeDegis(i) {
    if (i === sekme) return;
    Animated.timing(icerik, { toValue: 0, duration: 110, useNativeDriver: true }).start(() => {
      setSekme(i);
      Animated.timing(icerik, { toValue: 1, duration: 220, useNativeDriver: true }).start();
    });
  }

  function gecmiseKaydet(elx, okeyx) {
    if (!elx || elx.length < 3) return false;
    const r = hesapla(elx);
    const imza = JSON.stringify(elx.map((x) => [x.k, x.c, x.n])) + JSON.stringify(okeyx);
    setGecmis((g) => {
      if (g[0] && g[0].imza === imza) return g;
      const yeni = {
        id: Date.now(), zaman: Date.now(), imza, okey: okeyx,
        el: elx.map(({ k, c, n }) => ({ k, c, n })),
        skor: r.skor, kalanPuan: r.kalanPuan, acabilir: r.acabilir, cift: r.cift,
      };
      return [yeni, ...g].slice(0, 40);
    });
    return true;
  }

  function gecmistenYukle(g) {
    setOkey(g.okey);
    setEl(g.el);
    sekmeDegis(0);
  }

  function puanAktar(i, puan) {
    const t2 = yazboz.turlar.map((r) => r.slice());
    let son = t2[t2.length - 1];
    if (!son || (son[i] !== '' && son[i] !== undefined)) {
      son = yazboz.oyuncular.map(() => '');
      t2.push(son);
    }
    son[i] = String(puan);
    setYazboz({ ...yazboz, turlar: t2 });
  }

  function temaDegistir() {
    setTemaTercih(TEMA_SIRA[(TEMA_SIRA.indexOf(temaTercih) + 1) % TEMA_SIRA.length]);
  }

  return (
    <TemaContext.Provider value={tema}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44 }}>
        <StatusBar barStyle={gece ? 'light-content' : 'dark-content'} backgroundColor={t.bg} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingTop: 6, paddingBottom: 4 }}>
          <View>
            <Y w="b" boy={22}>🀄 Okey 101</Y>
            <Y boy={11} soluk>Tara, hesapla, yaz</Y>
          </View>
          <TouchableOpacity
            onPress={temaDegistir} activeOpacity={0.7}
            style={{ backgroundColor: t.kart, borderColor: t.kenar, borderWidth: 1, borderRadius: 16, paddingVertical: 6, paddingHorizontal: 12, alignItems: 'center' }}
          >
            <Y boy={18}>{TEMA_IKON[temaTercih]}</Y>
            <Y boy={9} soluk>{temaTercih === 'sistem' ? 'Sistem' : temaTercih === 'gunduz' ? 'Gündüz' : 'Gece'}</Y>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={{ flex: 1, opacity: icerik, transform: [{ translateY: icerik.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }] }}
        >
          {sekme === 0 ? (
            <Tara
              okey={okey} setOkey={setOkey} el={el} setEl={setEl} gecmis={gecmis} gecmiseKaydet={gecmiseKaydet}
              oyuncular={yazboz.oyuncular} puanAktar={puanAktar} modelDurum={modelDurum}
            />
          ) : null}
          {sekme === 1 ? <Yazboz yazboz={yazboz} setYazboz={setYazboz} /> : null}
          {sekme === 2 ? <Gecmis gecmis={gecmis} setGecmis={setGecmis} yukle={gecmistenYukle} /> : null}
          {sekme === 3 ? <Daha temaTercih={temaTercih} setTemaTercih={setTemaTercih} /> : null}
        </Animated.View>

        <View style={{ flexDirection: 'row', backgroundColor: t.kart, borderTopWidth: 1, borderTopColor: t.kenar, paddingBottom: 6 }}>
          {SEKMELER.map((s, i) => (
            <SekmeTus key={s.ad} aktif={sekme === i} ad={s.ad} ik={s.ik} t={t} onPress={() => sekmeDegis(i)} />
          ))}
        </View>
      </View>
    </TemaContext.Provider>
  );
}
