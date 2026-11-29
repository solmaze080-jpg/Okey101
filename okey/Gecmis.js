import React from 'react';
import { Alert, ScrollView, View } from 'react-native';
import { Chip, Dugme, Kart, Y, useTema } from './ui';
import { RENK_ADLARI } from './engine';

function tarih(z) {
  const d = new Date(z);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}  ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export default function Gecmis({ gecmis, setGecmis, yukle }) {
  const { t } = useTema();

  function temizle() {
    Alert.alert('Geçmiş silinsin mi?', 'Tüm kayıtlı taramalar silinir.', [
      { text: 'Vazgeç', style: 'cancel' },
      { text: 'Sil', style: 'destructive', onPress: () => setGecmis([]) },
    ]);
  }

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <Y w="b" boy={20}>🕘 Geçmiş</Y>
        {gecmis.length > 0 ? <Dugme kucuk yazi="Temizle" onPress={temizle} style={{ marginTop: 0, marginRight: 0 }} /> : null}
      </View>

      {gecmis.length === 0 ? (
        <Kart>
          <Y boy={14} soluk>
            Henüz kayıt yok. Yeni bir tarama başlattığında önceki elin ve puanı burada otomatik saklanır. İstersen sonuç kartındaki
            "Geçmişe kaydet" düğmesiyle de ekleyebilirsin.
          </Y>
        </Kart>
      ) : null}

      {gecmis.map((g, i) => (
        <Kart key={g.id} gecikme={Math.min(i, 6) * 50}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View>
              <Y boy={11} soluk>{tarih(g.zaman)}</Y>
              <Y w="b" boy={30} renk={g.acabilir ? t.iyi : t.kotu} style={{ lineHeight: 38 }}>{g.skor} <Y boy={13} soluk>puan</Y></Y>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Y w="m" boy={12}>{g.acabilir ? '✅ 101 ile açılır' : '❌ açılamaz'}</Y>
              <Y boy={12} soluk>Kalan: {g.kalanPuan} • Çift: {g.cift}</Y>
              {g.okey ? <Y boy={11} soluk>Okey: {RENK_ADLARI[g.okey.c]} {g.okey.n}</Y> : null}
            </View>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {g.el.map((x, k) => <Chip key={k} c={x.c} n={x.n} j={x.k === 'j'} />)}
          </View>
          <View style={{ flexDirection: 'row' }}>
            <Dugme kucuk tur="ana" yazi="Bu eli aç" onPress={() => yukle(g)} />
            <Dugme kucuk yazi="Sil" onPress={() => setGecmis(gecmis.filter((x) => x.id !== g.id))} />
          </View>
        </Kart>
      ))}
    </ScrollView>
  );
}
