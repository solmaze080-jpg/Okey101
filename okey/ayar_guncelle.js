const fs = require('fs');
const p = JSON.parse(fs.readFileSync('app.json', 'utf8'));
p.expo.version = '1.1.0';
p.expo.userInterfaceStyle = 'automatic';
p.expo.icon = './assets/icon.png';
p.expo.android = p.expo.android || {};
p.expo.android.adaptiveIcon = {
  foregroundImage: './assets/adaptive-icon-foreground.png',
  backgroundImage: './assets/adaptive-icon-background.png',
  monochromeImage: './assets/adaptive-icon-monochrome.png',
};
p.expo.plugins = [
  'react-native-fast-tflite',
  ['expo-camera', { cameraPermission: 'Istaka fotoğrafı çekmek için kamera izni gerekli.' }],
  ['expo-image-picker', { photosPermission: 'Galeriden ıstaka fotoğrafı seçmek için erişim gerekli.' }],
  ['expo-font', { fonts: ['./assets/Poppins-Regular.ttf', './assets/Poppins-Medium.ttf', './assets/Poppins-Bold.ttf'] }],
];
fs.writeFileSync('app.json', JSON.stringify(p, null, 2));
console.log('app.json güncellendi, proje kimliği korundu:', p.expo.extra && p.expo.extra.eas ? p.expo.extra.eas.projectId : 'YOK');
