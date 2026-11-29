import AsyncStorage from '@react-native-async-storage/async-storage';

export async function oku(anahtar, varsayilan) {
  try {
    const v = await AsyncStorage.getItem(anahtar);
    return v ? JSON.parse(v) : varsayilan;
  } catch (e) {
    return varsayilan;
  }
}

export async function yaz(anahtar, deger) {
  try {
    await AsyncStorage.setItem(anahtar, JSON.stringify(deger));
  } catch (e) {}
}
