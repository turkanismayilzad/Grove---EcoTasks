import { useI18n } from '../lib/i18n';

export default function LangToggle({ className = '' }: { className?: string }) {
  const { lang, toggle } = useI18n();
  return (
    <button
      onClick={toggle}
      className={`flex items-center gap-1 rounded-full border border-grove-300 bg-white px-3 py-1 text-xs font-bold text-grove-700 active:bg-grove-50 ${className}`}
      title="Change language"
    >
      🌐 {lang === 'az' ? 'AZ' : 'EN'}
    </button>
  );
}
