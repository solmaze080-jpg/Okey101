import React from 'react';
import { ScrollView, View } from 'react-native';
import { Dugme, Kart, Y, useTema } from './ui';

const KURALLAR = [
  ['Taşlar', '106 taş vardır: 4 renk × 1-13 sayıdan ikişer takım ve 2 sahte okey. Oyuncular 21, başlayan 22 taş alır.'],
  ['Okey (joker)', 'Yere açılan gösterge taşının bir üstü okeydir (13\'ün üstü 1). Okey, istediğin taşın yerine geçer. Sahte okey ise okey taşının yerine geçer.'],
  ['Per', 'Aynı sayıdan, farklı renklerde 3 ya da 4 taş. Örnek: kırmızı 7, sarı 7, mavi 7.'],
  ['Seri', 'Aynı renkte, ardışık en az 3 taş. Örnek: mavi 4-5-6. Bu uygulamada 12-13-1 geçerli değildir.'],
  ['Açma', 'Per ve serilerin sayı toplamı en az 101 olunca açabilirsin. Alternatif olarak 5 çift ile "çift açma" yapılır.'],
  ['Orta değer ve yan', 'Bir per ya da serinin toplamı 3\'e bölünür; bölüm orta değerdir, kalan "yan" olur. Örnek: 10-11-12-13 → 46 → 15 yan 1.'],
  ['Ceza', 'El bitince elde kalan taşların sayıları ceza puanı olur. Kurallar masadan masaya değişebilir, yazboza kendi kurallarınla yazarsın.'],
];

export default function Daha({ temaTercih, setTemaTercih }) {
  const { t } = useTema();
  const secenek = (k, ad) => (
    <Dugme kucuk tur={temaTercih === k ? 'ana' : 'ikincil'} yazi={ad} onPress={() => setTemaTercih(k)} />
  );
  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 30 }}>
      <Y w="b" boy={20} style={{ marginBottom: 10 }}>✨ Daha fazla</Y>

      <Kart>
        <Y w="b" boy={17}>🎨 Görünüm</Y>
        <Y boy={12} soluk style={{ marginTop: 2 }}>"Sistem" seçiliyken telefonunun gece/gündüz ayarı izlenir.</Y>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {secenek('sistem', '🌗 Sistem')}
          {secenek('gunduz', '☀️ Gündüz')}
          {secenek('gece', '🌙 Gece')}
        </View>
      </Kart>

      <Kart gecikme={80}>
        <Y w="b" boy={17}>📸 İyi tarama için</Y>
        {[
          'Istakanın tamamı kamera çerçevesinin içinde olsun.',
          'Tüm taşlar yüzü yukarı bakmalı, ters taş olmasın.',
          'Telefonu ıstakaya karşıdan, düz ve paralel tut.',
          'Parlama ve gölge olmasın, ışık yeterli olsun.',
          'Çerçevede ıstaka dışında taş ya da nesne bırakma.',
          'Sahte okey otomatik tanınmaz, "+ Sahte okey" ile ekle.',
        ].map((s, i) => (
          <Y key={i} boy={13} style={{ marginTop: 6 }}>• {s}</Y>
        ))}
      </Kart>

      <Y w="b" boy={17} style={{ marginVertical: 6 }}>📖 101 Okey rehberi</Y>
      {KURALLAR.map(([b, s], i) => (
        <Kart key={b} gecikme={Math.min(i, 5) * 40}>
          <Y w="b" boy={15} renk={t.vurgu}>{b}</Y>
          <Y boy={13} style={{ marginTop: 4 }}>{s}</Y>
        </Kart>
      ))}
    </ScrollView>
  );
}
