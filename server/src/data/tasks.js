// The 15 rotating eco tasks. Each day, 5 are chosen deterministically from this
// pool (see routes/tasks.js). Categories: su (water), tullanti (waste),
// tebiet (nature), neqliyyat (transport), enerji (energy), qida (food).
export const ECO_TASKS = [
  { id: 't01', title: 'Diş fırçalayarkən suyu bağla', category: 'su', icon: '💧', points: 20, coins: 2 },
  { id: 't02', title: 'Yenidən istifadə olunan su şüşəsi işlət', category: 'su', icon: '🚰', points: 30, coins: 3 },
  { id: 't03', title: '5 ədəd plastik tullantını təsnif et', category: 'tullanti', icon: '♻️', points: 40, coins: 4 },
  { id: 't04', title: 'Küçədən 3 zibil topla və at', category: 'tullanti', icon: '🗑️', points: 50, coins: 5 },
  { id: 't05', title: 'Bir ağac və ya bitki sula', category: 'tebiet', icon: '🌳', points: 30, coins: 3 },
  { id: 't06', title: 'Balkonda və ya həyətdə toxum ək', category: 'tebiet', icon: '🌱', points: 60, coins: 6 },
  { id: 't07', title: 'İşə/məktəbə piyada və ya velosipedlə get', category: 'neqliyyat', icon: '🚲', points: 70, coins: 7 },
  { id: 't08', title: 'İctimai nəqliyyatdan istifadə et', category: 'neqliyyat', icon: '🚌', points: 40, coins: 4 },
  { id: 't09', title: 'Otaqdan çıxarkən işıqları söndür', category: 'enerji', icon: '💡', points: 20, coins: 2 },
  { id: 't10', title: 'İşlənməyən cihazları rozetkadan çıxar', category: 'enerji', icon: '🔌', points: 30, coins: 3 },
  { id: 't11', title: 'Bu gün ət yemədən keç (bir öyün)', category: 'qida', icon: '🥗', points: 50, coins: 5 },
  { id: 't12', title: 'Yerli və mövsümi məhsul al', category: 'qida', icon: '🥕', points: 40, coins: 4 },
  { id: 't13', title: 'Alış-verişə parça torba apar', category: 'tullanti', icon: '🛍️', points: 30, coins: 3 },
  { id: 't14', title: 'Köhnə paltarı ver və ya təkrar işlət', category: 'tullanti', icon: '👕', points: 60, coins: 6 },
  { id: 't15', title: 'Bir ekoloji faktı dostunla paylaş', category: 'tebiet', icon: '📢', points: 100, coins: 10 },
];

export const WHEELS = {
  yasil: {
    name: 'Bürünc Çarx',
    color: '#b45309',
    cost: 500,
    prizes: [
      { label: 'Toxum paketi', weight: 30 },
      { label: 'Eko sabun', weight: 25 },
      { label: 'Su filtri tableti', weight: 20 },
      { label: 'Yenidən cəhd — boş', weight: 25 },
    ],
  },
  mavi: {
    name: 'Gümüş Çarx',
    color: '#64748b',
    cost: 1000,
    prizes: [
      { label: 'Eko su şüşəsi', weight: 25 },
      { label: 'Eko torba', weight: 25 },
      { label: 'Bitki dəsti', weight: 20 },
      { label: 'LED lampa', weight: 15 },
      { label: 'Yenidən cəhd — boş', weight: 15 },
    ],
  },
  qizil: {
    name: 'Qızıl Çarx',
    color: '#eab308',
    cost: 10000,
    prizes: [
      { label: 'Adına ağac əkilir', weight: 20 },
      { label: 'Solar powerbank', weight: 25 },
      { label: 'Eko hoodie', weight: 20 },
      { label: 'Yenidən cəhd — boş', weight: 35 },
    ],
  },
};

export function pickPrize(prizes) {
  const total = prizes.reduce((s, p) => s + p.weight, 0);
  let r = Math.random() * total;
  for (const p of prizes) {
    r -= p.weight;
    if (r <= 0) return p.label;
  }
  return prizes[prizes.length - 1].label;
}
