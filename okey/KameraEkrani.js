import React, { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Modal, StatusBar, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { FONT } from './theme';

const IPUCLARI = [
  '📐 Istakayı çerçevenin içine sığdır',
  '🔼 Tüm taşlar yüzü yukarı bakmalı',
  '🚫 Ters çevrilmiş taş olmasın',
  '📱 Telefonu ıstakaya paralel ve düz tut',
  '💡 Işık yeterli olsun, parlama ve gölge olmasın',
  '🧹 Çerçevede ıstaka dışında taş ya da nesne kalmasın',
  '🔍 Sayılar net ve okunur görünsün',
];

export default function KameraEkrani({ gorunur, onBitti, onKapat }) {
  const [izin, izinIste] = useCameraPermissions();
  const kamera = useRef(null);
  const [boyut, setBoyut] = useState({ w: 0, h: 0 });
  const [fener, setFener] = useState(false);
  const [mesgul, setMesgul] = useState(false);
  const [ipucu, setIpucu] = useState(0);
  const op = useRef(new Animated.Value(1)).current;
  const nabiz = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!gorunur) return undefined;
    const id = setInterval(() => {
      Animated.timing(op, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        setIpucu((i) => (i + 1) % IPUCLARI.length);
        Animated.timing(op, { toValue: 1, duration: 250, useNativeDriver: true }).start();
      });
    }, 3200);
    return () => clearInterval(id);
  }, [gorunur]);

  useEffect(() => {
    const dongu = Animated.loop(
      Animated.sequence([
        Animated.timing(nabiz, { toValue: 1, duration: 1100, useNativeDriver: true }),
        Animated.timing(nabiz, { toValue: 0, duration: 1100, useNativeDriver: true }),
      ])
    );
    dongu.start();
    return () => dongu.stop();
  }, []);

  const W = boyut.w, H = boyut.h;
  const fw = W * 0.94, fh = fw * 0.42;
  const fx = (W - fw) / 2, fy = (H - fh) / 2 - H * 0.05;

  async function cek() {
    if (mesgul || !kamera.current) return;
    setMesgul(true);
    try {
      const foto = await kamera.current.takePictureAsync({ quality: 1 });
      let sonuc = { uri: foto.uri, width: foto.width, height: foto.height, kirp: null };
      try {
        // Ekrandaki çerçevenin fotoğraftaki karşılığını (0-1 arası oran olarak) bul
        const sc = Math.max(W / foto.width, H / foto.height);
        const ox = (foto.width * sc - W) / 2, oy = (foto.height * sc - H) / 2;
        const x0 = Math.max(0, (fx + ox) / sc / foto.width);
        const y0 = Math.max(0, (fy + oy) / sc / foto.height);
        const x1 = Math.min(1, (fx + fw + ox) / sc / foto.width);
        const y1 = Math.min(1, (fy + fh + oy) / sc / foto.height);
        if (x1 - x0 > 0.1 && y1 - y0 > 0.03) sonuc.kirp = { x0, y0, x1, y1 };
      } catch (e) {
        // hesaplanamazsa tüm fotoğraf kullanılır
      }
      onBitti(sonuc);
    } catch (e) {
      Alert.alert('Fotoğraf çekilemedi', String(e && e.message ? e.message : e));
    }
    setMesgul(false);
  }

  return (
    <Modal visible={gorunur} animationType="slide" onRequestClose={onKapat} statusBarTranslucent>
      <StatusBar hidden />
      <View style={{ flex: 1, backgroundColor: '#000' }} onLayout={(e) => setBoyut({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
        {izin && izin.granted ? (
          <CameraView ref={kamera} style={StyleSheet.absoluteFill} facing="back" enableTorch={fener} />
        ) : (
          <View style={st.izinKutu}>
            <Text style={st.izinYazi}>Istakayı taramak için kamera izni gerekli</Text>
            <TouchableOpacity style={st.izinDugme} onPress={izinIste}>
              <Text style={st.izinDugmeYazi}>İzin ver</Text>
            </TouchableOpacity>
          </View>
        )}

        {W > 0 && izin && izin.granted ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={[st.maske, { top: 0, left: 0, right: 0, height: fy }]} />
            <View style={[st.maske, { top: fy + fh, left: 0, right: 0, bottom: 0 }]} />
            <View style={[st.maske, { top: fy, left: 0, width: fx, height: fh }]} />
            <View style={[st.maske, { top: fy, right: 0, width: fx, height: fh }]} />
            <Animated.View
              style={{
                position: 'absolute', left: fx, top: fy, width: fw, height: fh, borderRadius: 18,
                borderWidth: 3, borderColor: '#2DD4BF',
                opacity: nabiz.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
              }}
            />
            <Text style={[st.etiket, { top: fy - 34, width: W }]}>Istakanın tamamı çerçevenin içinde olsun</Text>
            <Text style={[st.etiketKucuk, { top: fy + fh + 8, width: W }]}>İki sıra taş da görünmeli</Text>
          </View>
        ) : null}

        <TouchableOpacity style={st.kapat} onPress={onKapat}>
          <Text style={st.kapatYazi}>✕</Text>
        </TouchableOpacity>

        <View style={st.alt}>
          <Animated.View style={[st.ipucuKutu, { opacity: op }]}>
            <Text style={st.ipucuYazi}>{IPUCLARI[ipucu]}</Text>
          </Animated.View>
          <View style={st.dugmeSatir}>
            <TouchableOpacity style={st.yanDugme} onPress={() => setFener(!fener)}>
              <Text style={{ fontSize: 22 }}>{fener ? '🔦' : '💡'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={st.obtur} onPress={cek} disabled={mesgul} activeOpacity={0.7}>
              <View style={[st.obturIc, mesgul && { opacity: 0.4 }]} />
            </TouchableOpacity>
            <View style={st.yanDugme} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  maske: { position: 'absolute', backgroundColor: 'rgba(0,0,0,0.58)' },
  etiket: { position: 'absolute', textAlign: 'center', color: '#fff', fontFamily: FONT.m, fontSize: 14 },
  etiketKucuk: { position: 'absolute', textAlign: 'center', color: '#E5E7EB', fontFamily: FONT.r, fontSize: 12 },
  kapat: { position: 'absolute', top: 40, left: 18, width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  kapatYazi: { color: '#fff', fontSize: 18, fontFamily: FONT.b },
  alt: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 34, alignItems: 'center' },
  ipucuKutu: { backgroundColor: 'rgba(0,0,0,0.62)', borderRadius: 18, paddingVertical: 10, paddingHorizontal: 16, marginHorizontal: 16, marginBottom: 18 },
  ipucuYazi: { color: '#fff', fontFamily: FONT.m, fontSize: 14, textAlign: 'center' },
  dugmeSatir: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '70%' },
  yanDugme: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center' },
  obtur: { width: 78, height: 78, borderRadius: 39, borderWidth: 4, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  obturIc: { width: 60, height: 60, borderRadius: 30, backgroundColor: '#fff' },
  izinKutu: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  izinYazi: { color: '#fff', fontFamily: FONT.m, fontSize: 16, textAlign: 'center', marginBottom: 16 },
  izinDugme: { backgroundColor: '#2DD4BF', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 26 },
  izinDugmeYazi: { color: '#0B1F1C', fontFamily: FONT.b, fontSize: 16 },
});
