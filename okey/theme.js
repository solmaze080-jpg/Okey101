export const FONT = { r: 'Poppins-Regular', m: 'Poppins-Medium', b: 'Poppins-Bold' };

export const TEMALAR = {
  gunduz: {
    bg: '#F7F3EA', kart: '#FFFFFF', kenar: '#E4DDCC', yazi: '#1D1B16', soluk: '#8A8578',
    vurgu: '#0F766E', vurguYazi: '#FFFFFF', tas: '#FBF6E6', iyi: '#1B7F3B', kotu: '#B3261E', uyari: '#E8890C',
  },
  gece: {
    bg: '#12110F', kart: '#1E1C19', kenar: '#35322C', yazi: '#F3EFE6', soluk: '#A39E92',
    vurgu: '#2DD4BF', vurguYazi: '#0B1F1C', tas: '#2A2722', iyi: '#5AD17F', kotu: '#FF8A80', uyari: '#FFB454',
  },
};

export function tasRenkleri(gece) {
  return gece ? ['#FF6B5E', '#F5B82E', '#5EA1FF', '#E8E6DF'] : ['#D93025', '#D99200', '#1A6FE0', '#222222'];
}
