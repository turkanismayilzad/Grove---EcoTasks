import { create } from 'zustand';

export type Lang = 'az' | 'en';

type Dict = Record<string, { az: string; en: string }>;

const D: Dict = {
  // Login
  tagline: { az: 'Tapşırıq et · Problem bil · Həll et · Mükafat qazan', en: 'Do tasks · Report · Resolve · Earn rewards' },
  username: { az: 'İstifadəçi adı', en: 'Username' },
  password: { az: 'Şifrə', en: 'Password' },
  phoneOptional: { az: 'Telefon (opsional)', en: 'Phone (optional)' },
  login: { az: 'Daxil ol', en: 'Log in' },
  register: { az: 'Qeydiyyat', en: 'Sign up' },
  noAccount: { az: 'Hesabın yoxdur? Qeydiyyatdan keç', en: "No account? Sign up" },
  haveAccount: { az: 'Artıq hesabın var? Daxil ol', en: 'Already have an account? Log in' },
  demoHint: { az: 'Demo: aygun / grove123', en: 'Demo: aygun / grove123' },
  forgotPassword: { az: 'Şifrəni unutdum?', en: 'Forgot password?' },
  resetPassword: { az: 'Şifrəni yenilə', en: 'Reset password' },
  newPassword: { az: 'Yeni şifrə', en: 'New password' },
  phone: { az: 'Telefon nömrəsi', en: 'Phone number' },
  email: { az: 'E-poçt', en: 'Email' },
  sendCode: { az: 'Kod göndər', en: 'Send code' },
  otpCode: { az: '6 rəqəmli kod', en: '6-digit code' },
  otpSentInfo: { az: 'Kod e-poçtuna göndərildi. 10 dəqiqə ərzində etibarlıdır.', en: 'A code was sent to your email. Valid for 10 minutes.' },
  resendCode: { az: 'Kodu yenidən göndər', en: 'Resend code' },
  backToLogin: { az: '← Girişə qayıt', en: '← Back to login' },
  passwordRule: { az: 'Ən azı 8 simvol, 1 böyük hərf və ya xüsusi işarə', en: 'At least 8 chars, 1 uppercase or special character' },
  aboutTitle: { az: 'Grove nədir?', en: 'What is Grove?' },
  aboutBody: {
    az: 'Grove ekoloji vərdişləri oyuna çevirən platformadır. Gündəlik tapşırıqları tamamla, ətrafındakı ekoloji problemləri xəritədə bildir və həll et, xal və sikkə qazan, çarxı fırlat və mükafatlar qazan. Kiçik addımlar birlikdə böyük dəyişiklik yaradır. 🌿',
    en: 'Grove turns eco-friendly habits into a game. Complete daily tasks, report and resolve environmental problems on the map, earn points and coins, spin the wheel and win rewards. Small steps together make a big difference. 🌿',
  },

  // Nav
  navTasks: { az: 'Tapşırıq', en: 'Tasks' },
  navMap: { az: 'Xəritə', en: 'Map' },
  navFeed: { az: 'Lent', en: 'Feed' },
  navWheel: { az: 'Çarx', en: 'Wheel' },
  navRank: { az: 'Reytinq', en: 'Ranking' },
  navNotif: { az: 'Bildiriş', en: 'Alerts' },

  // Tasks
  dailyTasks: { az: 'Gündəlik Tapşırıqlar', en: 'Daily Tasks' },
  todayProgress: { az: 'Bu günün irəliləyişi', en: "Today's progress" },
  completed: { az: 'tamamlandı', en: 'completed' },
  monthlyStreak: { az: 'Aylıq Davamiyyət', en: 'Monthly Streak' },
  photo: { az: 'Foto', en: 'Photo' },
  alreadyDoneToday: { az: 'Bu tapşırığı bu gün artıq yerinə yetirmisən', en: 'You already completed this task today' },

  // categories
  cat_su: { az: 'Su', en: 'Water' },
  cat_tullanti: { az: 'Tullantı', en: 'Waste' },
  cat_tebiet: { az: 'Təbiət', en: 'Nature' },
  cat_neqliyyat: { az: 'Nəqliyyat', en: 'Transport' },
  cat_enerji: { az: 'Enerji', en: 'Energy' },
  cat_qida: { az: 'Qida', en: 'Food' },

  // Map
  problemMap: { az: 'Ekoloji Problem Xəritəsi', en: 'Eco Problem Map' },
  reportProblem: { az: 'Problem bildir', en: 'Report problem' },
  pickLocation: { az: 'Xəritəyə toxunaraq problemin yerini seç', en: 'Tap the map to pick the problem location' },
  pointPicked: { az: '📍 Nöqtə seçildi. Məlumatları doldur:', en: '📍 Location picked. Fill in the details:' },
  title: { az: 'Başlıq', en: 'Title' },
  description: { az: 'Təsvir', en: 'Description' },
  addPhotoRequired: { az: 'Foto əlavə et (mütləq)', en: 'Add photo (required)' },
  photoSelected: { az: 'Foto seçildi ✅', en: 'Photo selected ✅' },
  cancel: { az: 'Ləğv', en: 'Cancel' },
  send: { az: 'Göndər', en: 'Send' },
  claimIt: { az: 'Öz üzərimə götür', en: 'Take it on' },
  resolveWithPhoto: { az: '📷 Həll et (foto ilə)', en: '📷 Resolve (with photo)' },
  reporter: { az: 'Bildirən', en: 'Reporter' },
  solver: { az: 'Həll edən', en: 'Solver' },
  st_open: { az: '🔴 Açıq', en: '🔴 Open' },
  st_in_progress: { az: '🟡 İcrada', en: '🟡 In progress' },
  st_resolved: { az: '🟢 Həll edildi', en: '🟢 Resolved' },
  titlePhotoRequired: { az: 'Başlıq və foto tələb olunur', en: 'Title and photo are required' },
  problemReported: { az: 'Problem bildirildi ✅', en: 'Problem reported ✅' },
  claimed: { az: 'İcraya götürüldü 🟡', en: 'Taken into progress 🟡' },

  // Feed
  feed: { az: 'Lent', en: 'Feed' },
  shareStep: { az: 'Ekoloji addımını paylaş...', en: 'Share your eco step...' },
  image: { az: 'Şəkil', en: 'Image' },
  share: { az: 'Paylaş', en: 'Share' },
  delete: { az: 'Sil', en: 'Delete' },
  edit: { az: 'Redaktə et', en: 'Edit' },
  removeImage: { az: 'Şəkli sil', en: 'Remove image' },
  addImage: { az: 'Şəkil əlavə et', en: 'Add image' },
  invalidImageType: { az: 'Yalnız PNG, JPG və ya JPEG şəkilləri qəbul edilir', en: 'Only PNG, JPG or JPEG images are allowed' },
  feedEmpty: { az: 'Hələ paylaşım yoxdur. İzlədiyin insanların paylaşımları burada görünəcək.', en: 'No posts yet. Posts from people you follow will appear here.' },
  writeComment: { az: 'Şərh yaz...', en: 'Write a comment...' },

  // Wheel
  coinWheel: { az: 'Sikkə Çarxı', en: 'Coin Wheel' },
  coin: { az: 'sikkə', en: 'coins' },
  spin: { az: 'Fırlat', en: 'Spin' },
  spinning: { az: 'Fırlanır...', en: 'Spinning...' },
  notEnoughCoins: { az: 'Kifayət qədər sikkə yoxdur', en: 'Not enough coins' },

  // Leaderboard
  leaderboard: { az: 'Liderlik Cədvəli', en: 'Leaderboard' },
  yourRank: { az: 'Sənin sıran', en: 'Your rank' },
  pointsToNext: { az: 'Növbəti sıraya', en: 'points to next rank:' },
  pointsLeft: { az: '⭐ qalıb', en: '⭐' },

  // Search
  search: { az: 'Axtar', en: 'Search' },
  searchPlaceholder: { az: 'İstifadəçi adı axtar...', en: 'Search username...' },
  mapSearchPlaceholder: { az: 'Məkan axtar...', en: 'Search a place...' },
  placeNotFound: { az: 'Məkan tapılmadı', en: 'Place not found' },

  // Time (relative)
  justNow: { az: 'indicə', en: 'just now' },
  minutesAgo: { az: 'dəqiqə əvvəl', en: 'min ago' },
  hoursAgo: { az: 'saat əvvəl', en: 'h ago' },
  daysAgo: { az: 'gün əvvəl', en: 'd ago' },
  today: { az: 'Bu gün', en: 'Today' },

  // Profile
  profile: { az: 'Profil', en: 'Profile' },
  s_points: { az: 'Xal', en: 'Points' },
  s_tasks: { az: 'Tapşırıq', en: 'Tasks' },
  s_solved: { az: 'Həll', en: 'Solved' },
  s_followers: { az: 'İzləyici', en: 'Followers' },
  editProfile: { az: 'Profili redaktə et', en: 'Edit profile' },
  save: { az: 'Yadda saxla', en: 'Save' },
  bioLabel: { az: 'Biyouqrafiya', en: 'Bio' },
  changeUsername: { az: 'İstifadəçi adı', en: 'Username' },
  changePassword: { az: 'Yeni şifrə (dəyişmək istəmirsənsə boş burax)', en: 'New password (leave blank to keep)' },
  saved: { az: 'Yadda saxlanıldı ✅', en: 'Saved ✅' },
  private: { az: '🔒 Gizli', en: '🔒 Private' },
  public: { az: '🌍 Açıq', en: '🌍 Public' },
  follow: { az: 'İzlə', en: 'Follow' },
  unfollow: { az: 'İzləmədən çıx', en: 'Unfollow' },
  requested: { az: 'İstək göndərildi', en: 'Requested' },
  logout: { az: 'Çıxış', en: 'Log out' },
  posts: { az: 'Paylaşımlar', en: 'Posts' },
  accountPrivate: { az: '🔒 Bu hesab gizlidir', en: '🔒 This account is private' },
  noPosts: { az: 'Paylaşım yoxdur', en: 'No posts' },
  loading: { az: 'Yüklənir...', en: 'Loading...' },

  // Notifications
  notifications: { az: 'Bildirişlər', en: 'Notifications' },
  noNotifications: { az: 'Bildiriş yoxdur', en: 'No notifications' },
  accept: { az: 'Qəbul', en: 'Accept' },
  reject: { az: 'Rədd', en: 'Reject' },

  // Tiers
  tier_Yeni: { az: 'Yeni', en: 'Newcomer' },
  'tier_Könüllü': { az: 'Könüllü', en: 'Volunteer' },
  tier_Aktiv: { az: 'Aktiv', en: 'Active' },
  tier_Ekspert: { az: 'Ekspert', en: 'Expert' },
  'tier_Əfsanə': { az: 'Əfsanə', en: 'Legend' },
};

interface I18nState {
  lang: Lang;
  toggle: () => void;
  setLang: (l: Lang) => void;
}

export const useI18n = create<I18nState>((set, get) => ({
  lang: (localStorage.getItem('grove_lang') as Lang) || 'az',
  toggle: () => {
    const next: Lang = get().lang === 'az' ? 'en' : 'az';
    localStorage.setItem('grove_lang', next);
    set({ lang: next });
  },
  setLang: (l) => {
    localStorage.setItem('grove_lang', l);
    set({ lang: l });
  },
}));

// Hook returning a translate function bound to the current language.
export function useT() {
  const lang = useI18n((s) => s.lang);
  return (key: string) => D[key]?.[lang] ?? key;
}

// Translate a tier name coming from the backend (Azerbaijani).
export function tierKey(tier: string) {
  return `tier_${tier}`;
}

// Relative time like Instagram: "indicə", "20 dəqiqə əvvəl", "3 saat əvvəl".
export function timeAgo(dateStr: string, lang: Lang) {
  const then = new Date(dateStr).getTime();
  const min = Math.floor((Date.now() - then) / 60000);
  if (min < 1) return D.justNow[lang];
  if (min < 60) return `${min} ${D.minutesAgo[lang]}`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} ${D.hoursAgo[lang]}`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days} ${D.daysAgo[lang]}`;
  return new Date(dateStr).toLocaleDateString(lang === 'az' ? 'az' : 'en');
}

// Hook returning a relative-time formatter bound to the current language.
export function useTimeAgo() {
  const lang = useI18n((s) => s.lang);
  return (dateStr: string) => timeAgo(dateStr, lang);
}
