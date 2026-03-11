import { useI18n } from "@/lib/i18n-context";

export function LanguageToggle() {
  const { lang, setLang } = useI18n();

  return (
    <div className="flex gap-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
      <button
        data-testid="lang-toggle-en"
        onClick={() => setLang("en")}
        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
          lang === "en"
            ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
        }`}
      >
        EN
      </button>
      <button
        data-testid="lang-toggle-de"
        onClick={() => setLang("de")}
        className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
          lang === "de"
            ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm"
            : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
        }`}
      >
        DE
      </button>
    </div>
  );
}
