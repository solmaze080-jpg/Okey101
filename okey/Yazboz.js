import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, ScrollView, TextInput, View } from 'react-native';
import { Dugme, Giris, Kart, Y, useTema } from './ui';
import { FONT } from './theme';

function Zar({ deger }) {
  const { t } = useTema();
  const s = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.timing(s, { toValue: 1.2, duration: 90, useNativeDriver: true }),
      Animated.spring(s, { toValue: 1, useNativeDriver: true, bounciness: 14 }),
    ]).start();
  }, [deger]);
  return (
    <Animated.View
      style={{
        transform: [{ scale: s }], width: 64, height: 64, borderRadius: 16, backgroundColor: t.tas,
        borderWidth: 2, borderColor: t.kenar, alignItems: 'center', justifyContent: 'center', marginRight: 12,
      }}
    >
      <Y w="b" boy={30}>{deger}</Y>
    </Animated.View>
  );
}

export default function Yazboz({ yazboz, setYazboz }) {
  const { t } = useTema();
  const { oyuncular, turlar, sinir } = yazboz;
  const [zarlar, setZarlar] = useState([1, 1]);
  const [baslayan, setBaslayan] = useState(null);
  const sayac = useRef(null);

  useEffect(() => () => clearInterval(sayac.current), []);

  const guncelle = (k) => setYazboz({ ...yazboz, ...k });

  function adDegis(i, v) {
    const o = oyuncular.slice(); o[i] = v; guncelle({ oyuncular: o });
  }
  function puanDegis(r, i, v) {
    const t2 = turlar.map((x) => x.slice()); t2[r][i] = v.replace(/[^0-9-]/g, ''); guncelle({ turlar: t2 });
  }
  function turEkle() {
    guncelle({ turlar: [...turlar, oyuncular.map(() => '')] });
  }
  function turSil(r) {
    guncelle({ turlar: turlar.filter((_, k) => k !== r) });
  }
  function sayiDegis(d) {
    if (d > 0 && oyuncular.length < 4) {
      guncelle({ oyuncular: [...oyuncular, `Oyuncu ${oyuncular.length + 1}`], turlar: turlar.map((x) => [...x, '']) });
    } else if (d < 0 && oyuncular.length > 2) {
      guncelle({ oyuncular: oyuncular.slice(0, -1), turlar: turlar.map((x) => x.slice(0, -1)) });
    }
  }
  function sifirla() {
    Alert.alert('Yazboz sıfırlansın mı?', 'Tüm turlar silinir, oyuncu adları kalır.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sıfırla', style: 'destructive', onPress: () => guncelle({ turlar: [oyuncular.map(() => '')] }) },
    ]);
  }

  const toplam = oyuncular.map((_, i) => turlar.reduce((a, r) => a + (parseInt(r[i], 10) || 0), 0));
  const puanVar = turlar.some((r) => r.some((v) => v !== '' && v !== undefined));
  const enAz = Math.min(...toplam);

  function zarAt() {
    clearInterval(sayac.current);
    let k = 0;
    sayac.current = setInterval(() => {
      setZarlar([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]);
      k++;
      if (k > 9) clearInterval(sayac.current);
    }, 90);
  }
  function kimBaslasin() {
    clearInterval(sayac.current);
    let k = 0;
    const hedef = Math.floor(Math.random() * oyuncular.length);
    sayac.current = setInterval(() => {
      k++;
      if (k > 12) { setBaslayan(hedef); clearInterval(sayac.current); } else setBaslayan(k % oyuncular.length);
    }, 110);
  }

  const girdi = {
    fontFamily: FONT.m, fontSize: 15, color: t.yazi, borderWidth: 1, borderColor: t.kenar, borderRadius: 10,
    paddingVertical: 6, paddingHorizontal: 4, textAlign: 'center', backgroundColor: t.tas,
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }} keyboardShouldPersistTaps="handled">
      <Kart>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Y w="b" boy={18}>📝 Yazboz</Y>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Dugme kucuk yazi="−" onPress={() => sayiDegis(-1)} style={{ marginTop: 0 }} />
            <Y w="b" boy={15} style={{ marginRight: 8 }}>{oyuncular.length} kişi</Y>
            <Dugme kucuk yazi="+" onPress={() => sayiDegis(1)} style={{ marginTop: 0, marginRight: 0 }} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', marginTop: 12 }}>
          <View style={{ width: 26 }} />
          {oyuncular.map((ad, i) => (
            <View key={i} style={{ flex: 1, paddingHorizontal: 2 }}>
              <TextInput
                value={ad} onChangeText={(v) => adDegis(i, v)} placeholder={`Oyuncu ${i + 1}`} placeholderTextColor={t.soluk}
                maxLength={12} style={[girdi, { fontFamily: FONT.b, fontSize: 13 }]}
              />
            </View>
          ))}
          <View style={{ width: 28 }} />
        </View>

        {turlar.map((r, ri) => (
          <Giris key={ri} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <Y boy={12} soluk style={{ width: 26 }}>{ri + 1}</Y>
            {oyuncular.map((_, i) => (
              <View key={i} style={{ flex: 1, paddingHorizontal: 2 }}>
                <TextInput
                  value={r[i] === undefined ? '' : String(r[i])} onChangeText={(v) => puanDegis(ri, i, v)}
                  keyboardType="numbers-and-punctuation" placeholder="-" placeholderTextColor={t.soluk} maxLength={5} style={girdi}
                />
              </View>
            ))}
            <Y boy={16} soluk style={{ width: 28, textAlign: 'center' }} onPress={() => turSil(ri)}>✕</Y>
          </Giris>
        ))}

        <View style={{ flexDirection: 'row', marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: t.kenar }}>
          <Y boy={12} soluk style={{ width: 26 }}>Σ</Y>
          {toplam.map((tp, i) => {
            const asti = sinir > 0 && tp >= sinir;
            const lider = puanVar && tp === enAz;
            return (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <Y w="b" boy={20} renk={asti ? t.kotu : lider ? t.iyi : t.yazi}>{tp}</Y>
                <Y boy={10} soluk>{asti ? '⚠ sınıra ulaştı' : lider ? '👑 önde' : ''}</Y>
              </View>
            );
          })}
          <View style={{ width: 28 }} />
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
          <Dugme tur="ana" kucuk yazi="+ Tur ekle" onPress={turEkle} />
          <Dugme kucuk yazi={sinir > 0 ? `Sınır: ${sinir} (açık)` : 'Sınır: kapalı'} onPress={() => guncelle({ sinir: sinir > 0 ? 0 : 101 })} />
          <Dugme kucuk yazi="Sıfırla" onPress={sifirla} />
        </View>
        <Y boy={11} soluk style={{ marginTop: 8 }}>
          Düşük puan öndedir. Eksi puan yazmak için "-" kullan (örn. -101). Sınır, oyunda elenme puanını işaretler.
        </Y>
      </Kart>

      <Kart gecikme={80}>
        <Y w="b" boy={17}>🎲 Zar at</Y>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 10 }}>
          <Zar deger={zarlar[0]} />
          <Zar deger={zarlar[1]} />
          <Y w="b" boy={20} style={{ marginRight: 12 }}>= {zarlar[0] + zarlar[1]}</Y>
          <Dugme kucuk yazi="At" tur="ana" onPress={zarAt} style={{ marginTop: 0 }} />
        </View>
      </Kart>

      <Kart gecikme={140}>
        <Y w="b" boy={17}>🎯 Kim başlasın?</Y>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10 }}>
          {oyuncular.map((ad, i) => (
            <View
              key={i}
              style={{
                paddingVertical: 8, paddingHorizontal: 14, borderRadius: 14, marginRight: 8, marginBottom: 8,
                backgroundColor: baslayan === i ? t.vurgu : t.tas, borderWidth: 1, borderColor: baslayan === i ? t.vurgu : t.kenar,
              }}
            >
              <Y w="m" boy={14} renk={baslayan === i ? t.vurguYazi : t.yazi}>{ad || `Oyuncu ${i + 1}`}</Y>
            </View>
          ))}
        </View>
        <Dugme kucuk yazi="Seç" tur="ana" onPress={kimBaslasin} />
      </Kart>
    </ScrollView>
  );
}
