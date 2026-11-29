import React, { createContext, useContext, useEffect, useRef } from 'react';
import { Animated, Text, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { FONT } from './theme';
import { RENK_ADLARI } from './engine';

export const TemaContext = createContext(null);
export const useTema = () => useContext(TemaContext);

// Yazı
export function Y({ w = 'r', soluk, renk, boy = 14, style, children, ...p }) {
  const { t } = useTema();
  return (
    <Text {...p} style={[{ fontFamily: FONT[w], fontSize: boy, color: renk || (soluk ? t.soluk : t.yazi) }, style]}>
      {children}
    </Text>
  );
}

// Yumuşakça belirip yukarı kayan kutu
export function Giris({ children, gecikme = 0, style }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 380, delay: gecikme, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View
      style={[{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }, style]}
    >
      {children}
    </Animated.View>
  );
}

export function Kart({ children, gecikme = 0, style }) {
  const { t } = useTema();
  return (
    <Giris
      gecikme={gecikme}
      style={[
        { backgroundColor: t.kart, borderColor: t.kenar, borderWidth: 1, borderRadius: 20, padding: 14, marginBottom: 14, elevation: 2 },
        style,
      ]}
    >
      {children}
    </Giris>
  );
}

export function Dugme({ yazi, onPress, tur = 'ikincil', disabled, style, kucuk }) {
  const { t } = useTema();
  const s = useRef(new Animated.Value(1)).current;
  const ana = tur === 'ana';
  return (
    <TouchableWithoutFeedback
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => Animated.spring(s, { toValue: 0.94, useNativeDriver: true, speed: 40 }).start()}
      onPressOut={() => Animated.spring(s, { toValue: 1, useNativeDriver: true, speed: 20, bounciness: 12 }).start()}
    >
      <Animated.View
        style={[
          {
            transform: [{ scale: s }],
            backgroundColor: ana ? t.vurgu : t.kart,
            borderColor: ana ? t.vurgu : t.kenar,
            borderWidth: 1,
            borderRadius: 14,
            paddingVertical: kucuk ? 7 : 11,
            paddingHorizontal: kucuk ? 12 : 16,
            opacity: disabled ? 0.5 : 1,
            marginRight: 8,
            marginTop: 6,
          },
          style,
        ]}
      >
        <Y w="m" boy={kucuk ? 13 : 15} renk={ana ? t.vurguYazi : t.yazi} style={{ textAlign: 'center' }}>{yazi}</Y>
      </Animated.View>
    </TouchableWithoutFeedback>
  );
}

export function Chip({ c, n, j, alt, uyari, onPress }) {
  const { t, renkler } = useTema();
  const s = useRef(new Animated.Value(0.6)).current;
  useEffect(() => {
    Animated.spring(s, { toValue: 1, useNativeDriver: true, bounciness: 14 }).start();
  }, []);
  const ic = (
    <Animated.View
      style={{
        transform: [{ scale: s }],
        borderWidth: uyari ? 2 : 1,
        borderColor: uyari ? t.uyari : t.kenar,
        backgroundColor: t.tas,
        borderRadius: 10,
        minWidth: 38,
        paddingVertical: 5,
        paddingHorizontal: 5,
        marginRight: 5,
        marginBottom: 5,
        alignItems: 'center',
      }}
    >
      <Text style={{ fontFamily: FONT.b, fontSize: 17, color: j ? t.yazi : renkler[c] }}>{j ? '★' : n}</Text>
      {alt ? <Text style={{ fontFamily: FONT.r, fontSize: 9, color: t.soluk }}>{alt}</Text> : null}
    </Animated.View>
  );
  return onPress ? <TouchableWithoutFeedback onPress={onPress}>{ic}</TouchableWithoutFeedback> : ic;
}

export function Palet({ onSec, okey }) {
  const { t, renkler } = useTema();
  return (
    <View>
      {[0, 1, 2, 3].map((c) => (
        <View key={c}>
          <Y w="m" boy={12} renk={renkler[c]} style={{ marginTop: 6, marginBottom: 3 }}>{RENK_ADLARI[c]}</Y>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: 13 }, (_, i) => i + 1).map((n) => {
              const o = okey && okey.c === c && okey.n === n;
              return (
                <TouchableOpacity key={n} activeOpacity={0.6} style={{ width: '14.28%', padding: 2 }} onPress={() => onSec(c, n)}>
                  <View
                    style={{
                      borderWidth: 1, borderColor: o ? t.vurgu : t.kenar, backgroundColor: t.tas,
                      borderRadius: 10, paddingVertical: 8, alignItems: 'center',
                    }}
                  >
                    <Text style={{ fontFamily: FONT.b, fontSize: 16, color: renkler[c] }}>{o ? '★' : n}</Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}
