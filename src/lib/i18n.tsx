import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export const LANGUAGES = [
  { code: "en", label: "ENGLISH" },
  { code: "fr", label: "FRANÇAIS" },
  { code: "es", label: "ESPAÑOL" },
  { code: "pt", label: "PORTUGUÊS" },
  { code: "ar", label: "العربية" },
  { code: "hi", label: "हिन्दी" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

type Dict = Record<string, string>;

const EN: Dict = {
  "nav.language": "LANGUAGE",
  "cta.calibrate": "Open Calibrator",
  "cta.premium": "Get Premium",
  "cta.bypass": "BYPASS PREMIUM",
  "cta.haveKey": "I have an access key",
  "premium.title": "PREMIUM ACCESS",
  "premium.subtitle": "Access is granted by the DRAG X admin after payment is confirmed.",
  "premium.buy": "Buy on WhatsApp",
  "premium.instructions": "PAYMENT INSTRUCTIONS",
  "premium.bank": "BANK DETAILS",
  "premium.links": "PAYMENT LINKS",
  "locked.title": "PREMIUM ACCESS REQUIRED",
  "locked.expired": "PREMIUM ACCESS EXPIRED",
  "locked.body": "The DRAG X calibration engine is available to premium members only.",
  "locked.expiredBody": "Your premium access has ended. The engine is locked until you renew.",
  "key.title": "ACCESS KEY",
  "key.body": "Enter the access key you received to unlock the calibration engine.",
  "key.placeholder": "DX-XXXX-XXXX-XXXX",
  "key.unlock": "Unlock Access",
  "social.title": "SOCIAL MEDIA ACCESS",
  "social.body": "Join one of the official DRAG X channels to receive an access key.",
  "social.verifying": "VERIFYING ACCESS...",
  "calibrate.title": "DEVICE CALIBRATION",
  "calibrate.run": "Run Calibration",
  "calibrate.device": "Phone model",
  "calibrate.style": "Play style",
  "calibrate.fingers": "Finger setup",
  "calibrate.remaining": "REMAINING",
};

const OVERRIDES: Record<Exclude<LangCode, "en">, Dict> = {
  fr: {
    "nav.language": "LANGUE",
    "cta.calibrate": "Ouvrir le calibrateur",
    "cta.premium": "Obtenir Premium",
    "cta.bypass": "CONTOURNER PREMIUM",
    "cta.haveKey": "J'ai une clé d'accès",
    "premium.title": "ACCÈS PREMIUM",
    "premium.buy": "Acheter sur WhatsApp",
    "locked.title": "ACCÈS PREMIUM REQUIS",
    "key.title": "CLÉ D'ACCÈS",
    "key.unlock": "Débloquer l'accès",
    "social.verifying": "VÉRIFICATION DE L'ACCÈS...",
    "calibrate.run": "Lancer le calibrage",
  },
  es: {
    "nav.language": "IDIOMA",
    "cta.calibrate": "Abrir calibrador",
    "cta.premium": "Obtener Premium",
    "cta.bypass": "OMITIR PREMIUM",
    "cta.haveKey": "Tengo una clave de acceso",
    "premium.title": "ACCESO PREMIUM",
    "premium.buy": "Comprar por WhatsApp",
    "locked.title": "SE REQUIERE ACCESO PREMIUM",
    "key.title": "CLAVE DE ACCESO",
    "key.unlock": "Desbloquear acceso",
    "social.verifying": "VERIFICANDO ACCESO...",
    "calibrate.run": "Ejecutar calibración",
  },
  pt: {
    "nav.language": "IDIOMA",
    "cta.calibrate": "Abrir calibrador",
    "cta.premium": "Obter Premium",
    "cta.bypass": "IGNORAR PREMIUM",
    "cta.haveKey": "Tenho uma chave de acesso",
    "premium.title": "ACESSO PREMIUM",
    "premium.buy": "Comprar no WhatsApp",
    "locked.title": "ACESSO PREMIUM NECESSÁRIO",
    "key.title": "CHAVE DE ACESSO",
    "key.unlock": "Desbloquear acesso",
    "social.verifying": "VERIFICANDO ACESSO...",
    "calibrate.run": "Executar calibração",
  },
  ar: {
    "nav.language": "اللغة",
    "cta.calibrate": "افتح المعاير",
    "cta.premium": "احصل على بريميوم",
    "cta.bypass": "تجاوز بريميوم",
    "cta.haveKey": "لدي مفتاح وصول",
    "premium.title": "الوصول المميز",
    "premium.buy": "اشترِ عبر واتساب",
    "locked.title": "مطلوب وصول مميز",
    "key.title": "مفتاح الوصول",
    "key.unlock": "فتح الوصول",
    "social.verifying": "جارٍ التحقق من الوصول...",
    "calibrate.run": "ابدأ المعايرة",
  },
  hi: {
    "nav.language": "भाषा",
    "cta.calibrate": "कैलिब्रेटर खोलें",
    "cta.premium": "प्रीमियम लें",
    "cta.bypass": "प्रीमियम बायपास",
    "cta.haveKey": "मेरे पास एक्सेस की है",
    "premium.title": "प्रीमियम एक्सेस",
    "premium.buy": "व्हाट्सएप पर खरीदें",
    "locked.title": "प्रीमियम एक्सेस आवश्यक",
    "key.title": "एक्सेस की",
    "key.unlock": "एक्सेस अनलॉक करें",
    "social.verifying": "एक्सेस सत्यापित हो रहा है...",
    "calibrate.run": "कैलिब्रेशन चलाएँ",
  },
};

const STORAGE_KEY = "dragx.lang";

type Ctx = { lang: LangCode; setLang: (l: LangCode) => void; t: (key: string) => string };
const I18nContext = createContext<Ctx | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as LangCode | null;
    if (stored && LANGUAGES.some((l) => l.code === stored)) setLangState(stored);
  }, []);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
    document.documentElement.lang = l;
    document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  }, []);

  const t = useCallback(
    (key: string) => (lang === "en" ? EN[key] : (OVERRIDES[lang]?.[key] ?? EN[key])) ?? key,
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) return { lang: "en" as LangCode, setLang: () => {}, t: (k: string) => EN[k] ?? k };
  return ctx;
}

/** The only item in the public navigation menu. */
export function LanguageMenu() {
  const { lang, setLang, t } = useI18n();
  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">{t("nav.language")}</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value as LangCode)}
        className="display rounded-md border border-border bg-card px-3 py-2 text-[11px] tracking-widest text-muted-foreground uppercase outline-none focus:border-primary focus:text-primary"
        aria-label={t("nav.language")}
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
