import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Globe, Check } from "lucide-react";
import { localizePublicDom } from "@/lib/public-localizer";

export const LANGUAGES = [
  { code: "en", label: "English", short: "EN" },
  { code: "fr", label: "Français", short: "FR" },
  { code: "es", label: "Español", short: "ES" },
  { code: "pt", label: "Português", short: "PT" },
  { code: "ar", label: "العربية", short: "AR" },
  { code: "hi", label: "हिन्दी", short: "HI" },
] as const;

export type LangCode = (typeof LANGUAGES)[number]["code"];

type Dict = Record<string, string>;

const EN: Dict = {
  "nav.language": "Language",

  "cta.bypass": "BYPASS PREMIUM",
  "cta.calibrate": "Open Calibrator",
  "cta.premium": "Premium Access",
  "cta.haveKey": "I have an access code",
  "cta.start": "Start Calibration",
  "cta.learn": "How It Works",
  "cta.back": "Back",

  "hero.kicker": "Device-aware calibration engine",
  "hero.tagline": "Precision Starts With Calibration.",
  "hero.body":
    "DRAG X generates sensitivity recommendations from your device characteristics, device response, performance level, playstyle, finger setup and your own calibration feedback.",

  "why.title": "WHY DRAG X?",
  "why.f1.title": "DEVICE-AWARE CALIBRATION",
  "why.f1.body": "DRAG X does not treat every phone the same. Every device gets its own Device Response Score.",
  "why.f2.title": "ADAPTIVE SENSITIVITY",
  "why.f2.body": "Sensitivity is generated from device response patterns, not random values.",
  "why.f3.title": "WEAPON CALIBRATION",
  "why.f3.body": "Test M1887, M1014, UMP and Desert Eagle and refine your configuration from real feedback.",
  "why.f4.title": "CONTINUOUS REFINEMENT",
  "why.f4.body": "Calibration feedback improves the final recommendation and raises calibration confidence.",
  "why.f5.title": "PERFORMANCE ENVIRONMENT",
  "why.f5.body": "Recommendations include FPS mode, aim precision, experimental frame rate and smallest width.",
  "why.f6.title": "SERVER VERIFIED ACCESS",
  "why.f6.body": "Access and expiry are validated on the backend using server time, never in the browser.",

  "how.title": "HOW IT WORKS",
  "how.s1": "Open the access flow from BYPASS PREMIUM",
  "how.s2": "Join the official DRAG X channel",
  "how.s3": "Enter your access code",
  "how.s4": "Enter your device and playstyle",
  "how.s5": "Run the DRAG X calibration test",
  "how.s6": "Get your final calibration result",

  "disclaimer":
    "DRAG X provides an optimized starting calibration based on device characteristics and calibration feedback. It does not guarantee headshots and it does not modify the game.",

  "premium.title": "PREMIUM ACCESS",
  "premium.subtitle": "Access is granted by the DRAG X admin after payment is confirmed.",
  "premium.buy": "Buy on WhatsApp",
  "premium.instructions": "PAYMENT INSTRUCTIONS",
  "premium.bank": "BANK DETAILS",
  "premium.links": "PAYMENT LINKS",

  "locked.title": "ACCESS CODE REQUIRED",
  "locked.expired": "ACCESS EXPIRED",
  "locked.body": "The DRAG X calibration engine requires a valid access code.",
  "locked.expiredBody": "Your access has ended. The engine is locked until you renew.",

  "key.title": "ACCESS CODE",
  "key.body": "Enter the access code you received to unlock the calibration engine.",
  "key.placeholder": "DX-XXXX-XXXX-XXXX",
  "key.unlock": "Unlock Access",
  "key.invalid": "Invalid access code.",
  "key.expiredMsg": "Access code has expired.",
  "key.cancelled": "This access code is no longer active.",

  "social.title": "SOCIAL MEDIA ACCESS",
  "social.body": "Join one of the official DRAG X channels to receive an access code.",
  "social.verifying": "VERIFYING ACCESS",
  "social.wait": "Please wait, do not close this page.",
  "social.none": "No social channel is configured yet. Please check back soon.",

  "calibrate.title": "DEVICE CALIBRATION",
  "calibrate.run": "Run Calibration",
  "calibrate.device": "Phone model",
  "calibrate.style": "Play style",
  "calibrate.fingers": "Finger setup",
  "calibrate.remaining": "REMAINING",
  "calibrate.result": "DRAG X CALIBRATION RESULT",
  "calibrate.env": "RECOMMENDED ENVIRONMENT",
  "calibrate.confidence": "Calibration Confidence",

  "audio.enable": "Enable sound",
  "audio.mute": "Mute music",
  "audio.unmute": "Unmute music",

  "error.network": "Unable to connect. Please check your connection and try again.",
  "loading": "Loading…",
};

const OVERRIDES: Record<Exclude<LangCode, "en">, Dict> = {
  fr: {
    "nav.language": "Langue",
    "cta.bypass": "CONTOURNER PREMIUM",
    "cta.calibrate": "Ouvrir le calibrateur",
    "cta.premium": "Accès Premium",
    "cta.haveKey": "J'ai un code d'accès",
    "cta.start": "Démarrer le calibrage",
    "cta.learn": "Comment ça marche",
    "cta.back": "Retour",
    "hero.kicker": "Moteur de calibrage adapté à l'appareil",
    "hero.tagline": "La précision commence par le calibrage.",
    "hero.body":
      "DRAG X génère des recommandations de sensibilité à partir des caractéristiques de votre appareil, de sa réactivité, de son niveau de performance, de votre style de jeu, de votre configuration de doigts et de vos retours de calibrage.",
    "why.title": "POURQUOI DRAG X ?",
    "why.f1.title": "CALIBRAGE ADAPTÉ À L'APPAREIL",
    "why.f1.body": "DRAG X ne traite pas tous les téléphones de la même façon.",
    "why.f2.title": "SENSIBILITÉ ADAPTATIVE",
    "why.f2.body": "La sensibilité est générée à partir des schémas de réponse de l'appareil.",
    "why.f3.title": "CALIBRAGE D'ARMES",
    "why.f3.body": "Testez M1887, M1014, UMP et Desert Eagle pour affiner votre configuration.",
    "why.f4.title": "AFFINAGE CONTINU",
    "why.f4.body": "Vos retours améliorent la recommandation finale.",
    "why.f5.title": "ENVIRONNEMENT DE PERFORMANCE",
    "why.f5.body": "Mode FPS, précision de visée, fréquence expérimentale et largeur minimale.",
    "why.f6.title": "ACCÈS VÉRIFIÉ CÔTÉ SERVEUR",
    "why.f6.body": "L'accès et l'expiration sont validés par le serveur.",
    "how.title": "COMMENT ÇA MARCHE",
    "how.s1": "Ouvrez l'accès via CONTOURNER PREMIUM",
    "how.s2": "Rejoignez le canal officiel DRAG X",
    "how.s3": "Saisissez votre code d'accès",
    "how.s4": "Indiquez votre appareil et votre style",
    "how.s5": "Lancez le test de calibrage DRAG X",
    "how.s6": "Obtenez votre résultat final",
    disclaimer:
      "DRAG X fournit un calibrage de départ optimisé basé sur les caractéristiques de l'appareil et vos retours. Aucune garantie de headshot.",
    "premium.title": "ACCÈS PREMIUM",
    "premium.subtitle": "L'accès est accordé par l'administrateur après confirmation du paiement.",
    "premium.buy": "Acheter sur WhatsApp",
    "premium.instructions": "INSTRUCTIONS DE PAIEMENT",
    "premium.bank": "COORDONNÉES BANCAIRES",
    "premium.links": "LIENS DE PAIEMENT",
    "locked.title": "CODE D'ACCÈS REQUIS",
    "locked.expired": "ACCÈS EXPIRÉ",
    "locked.body": "Le moteur de calibrage DRAG X nécessite un code d'accès valide.",
    "locked.expiredBody": "Votre accès a pris fin. Le moteur est verrouillé.",
    "key.title": "CODE D'ACCÈS",
    "key.body": "Saisissez le code reçu pour débloquer le moteur de calibrage.",
    "key.unlock": "Débloquer l'accès",
    "key.invalid": "Code d'accès invalide.",
    "key.expiredMsg": "Le code d'accès a expiré.",
    "key.cancelled": "Ce code d'accès n'est plus actif.",
    "social.title": "ACCÈS VIA RÉSEAUX SOCIAUX",
    "social.body": "Rejoignez un canal officiel DRAG X pour recevoir un code d'accès.",
    "social.verifying": "VÉRIFICATION DE L'ACCÈS",
    "social.wait": "Veuillez patienter, ne fermez pas cette page.",
    "social.none": "Aucun canal social n'est configuré pour le moment.",
    "calibrate.title": "CALIBRAGE DE L'APPAREIL",
    "calibrate.run": "Lancer le calibrage",
    "calibrate.device": "Modèle du téléphone",
    "calibrate.style": "Style de jeu",
    "calibrate.fingers": "Configuration des doigts",
    "calibrate.remaining": "RESTANT",
    "calibrate.result": "RÉSULTAT DE CALIBRAGE DRAG X",
    "calibrate.env": "ENVIRONNEMENT RECOMMANDÉ",
    "calibrate.confidence": "Confiance du calibrage",
    "audio.enable": "Activer le son",
    "audio.mute": "Couper la musique",
    "audio.unmute": "Activer la musique",
    "error.network": "Connexion impossible. Réessayez.",
    loading: "Chargement…",
  },
  es: {
    "nav.language": "Idioma",
    "cta.bypass": "OMITIR PREMIUM",
    "cta.calibrate": "Abrir calibrador",
    "cta.premium": "Acceso Premium",
    "cta.haveKey": "Tengo un código de acceso",
    "cta.start": "Iniciar calibración",
    "cta.learn": "Cómo funciona",
    "cta.back": "Volver",
    "hero.kicker": "Motor de calibración según el dispositivo",
    "hero.tagline": "La precisión empieza con la calibración.",
    "hero.body":
      "DRAG X genera recomendaciones de sensibilidad según las características de tu dispositivo, su respuesta, su rendimiento, tu estilo de juego, tus dedos y tus comentarios de calibración.",
    "why.title": "¿POR QUÉ DRAG X?",
    "why.f1.title": "CALIBRACIÓN SEGÚN EL DISPOSITIVO",
    "why.f1.body": "DRAG X no trata todos los teléfonos igual.",
    "why.f2.title": "SENSIBILIDAD ADAPTATIVA",
    "why.f2.body": "La sensibilidad se genera con patrones de respuesta del dispositivo.",
    "why.f3.title": "CALIBRACIÓN DE ARMAS",
    "why.f3.body": "Prueba M1887, M1014, UMP y Desert Eagle.",
    "why.f4.title": "REFINAMIENTO CONTINUO",
    "why.f4.body": "Tus comentarios mejoran la recomendación final.",
    "why.f5.title": "ENTORNO DE RENDIMIENTO",
    "why.f5.body": "Modo FPS, precisión de puntería, tasa experimental y ancho mínimo.",
    "why.f6.title": "ACCESO VERIFICADO EN SERVIDOR",
    "why.f6.body": "El acceso y la expiración se validan en el servidor.",
    "how.title": "CÓMO FUNCIONA",
    "how.s1": "Abre el acceso con OMITIR PREMIUM",
    "how.s2": "Únete al canal oficial de DRAG X",
    "how.s3": "Introduce tu código de acceso",
    "how.s4": "Indica tu dispositivo y estilo",
    "how.s5": "Ejecuta la prueba de calibración",
    "how.s6": "Obtén tu resultado final",
    disclaimer:
      "DRAG X ofrece una calibración inicial optimizada según las características del dispositivo y tus comentarios. No garantiza headshots.",
    "premium.title": "ACCESO PREMIUM",
    "premium.subtitle": "El administrador concede el acceso tras confirmar el pago.",
    "premium.buy": "Comprar por WhatsApp",
    "premium.instructions": "INSTRUCCIONES DE PAGO",
    "premium.bank": "DATOS BANCARIOS",
    "premium.links": "ENLACES DE PAGO",
    "locked.title": "SE REQUIERE CÓDIGO DE ACCESO",
    "locked.expired": "ACCESO EXPIRADO",
    "locked.body": "El motor de calibración requiere un código válido.",
    "locked.expiredBody": "Tu acceso ha terminado. El motor está bloqueado.",
    "key.title": "CÓDIGO DE ACCESO",
    "key.body": "Introduce el código que recibiste para desbloquear el motor.",
    "key.unlock": "Desbloquear acceso",
    "key.invalid": "Código de acceso inválido.",
    "key.expiredMsg": "El código de acceso ha expirado.",
    "key.cancelled": "Este código ya no está activo.",
    "social.title": "ACCESO POR REDES SOCIALES",
    "social.body": "Únete a un canal oficial de DRAG X para recibir un código.",
    "social.verifying": "VERIFICANDO ACCESO",
    "social.wait": "Espera, no cierres esta página.",
    "social.none": "Todavía no hay ningún canal configurado.",
    "calibrate.title": "CALIBRACIÓN DEL DISPOSITIVO",
    "calibrate.run": "Ejecutar calibración",
    "calibrate.device": "Modelo del teléfono",
    "calibrate.style": "Estilo de juego",
    "calibrate.fingers": "Configuración de dedos",
    "calibrate.remaining": "RESTANTE",
    "calibrate.result": "RESULTADO DE CALIBRACIÓN DRAG X",
    "calibrate.env": "ENTORNO RECOMENDADO",
    "calibrate.confidence": "Confianza de calibración",
    "audio.enable": "Activar sonido",
    "audio.mute": "Silenciar música",
    "audio.unmute": "Activar música",
    "error.network": "No se pudo conectar. Inténtalo de nuevo.",
    loading: "Cargando…",
  },
  pt: {
    "nav.language": "Idioma",
    "cta.bypass": "IGNORAR PREMIUM",
    "cta.calibrate": "Abrir calibrador",
    "cta.premium": "Acesso Premium",
    "cta.haveKey": "Tenho um código de acesso",
    "cta.start": "Iniciar calibração",
    "cta.learn": "Como funciona",
    "cta.back": "Voltar",
    "hero.kicker": "Motor de calibração ciente do dispositivo",
    "hero.tagline": "A precisão começa com a calibração.",
    "hero.body":
      "O DRAG X gera recomendações de sensibilidade com base nas características do seu aparelho, na resposta do dispositivo, no desempenho, no seu estilo de jogo, nos dedos usados e no seu feedback de calibração.",
    "why.title": "POR QUE DRAG X?",
    "why.f1.title": "CALIBRAÇÃO CIENTE DO APARELHO",
    "why.f1.body": "O DRAG X não trata todos os celulares da mesma forma.",
    "why.f2.title": "SENSIBILIDADE ADAPTATIVA",
    "why.f2.body": "A sensibilidade vem dos padrões de resposta do aparelho.",
    "why.f3.title": "CALIBRAÇÃO DE ARMAS",
    "why.f3.body": "Teste M1887, M1014, UMP e Desert Eagle.",
    "why.f4.title": "REFINAMENTO CONTÍNUO",
    "why.f4.body": "Seu feedback melhora a recomendação final.",
    "why.f5.title": "AMBIENTE DE DESEMPENHO",
    "why.f5.body": "Modo FPS, precisão de mira, taxa experimental e largura mínima.",
    "why.f6.title": "ACESSO VERIFICADO NO SERVIDOR",
    "why.f6.body": "Acesso e expiração são validados no servidor.",
    "how.title": "COMO FUNCIONA",
    "how.s1": "Abra o acesso em IGNORAR PREMIUM",
    "how.s2": "Entre no canal oficial DRAG X",
    "how.s3": "Digite seu código de acesso",
    "how.s4": "Informe aparelho e estilo",
    "how.s5": "Rode o teste de calibração",
    "how.s6": "Receba seu resultado final",
    disclaimer:
      "O DRAG X fornece uma calibração inicial otimizada com base nas características do aparelho e no feedback. Não garante headshots.",
    "premium.title": "ACESSO PREMIUM",
    "premium.subtitle": "O acesso é liberado pelo admin após a confirmação do pagamento.",
    "premium.buy": "Comprar no WhatsApp",
    "premium.instructions": "INSTRUÇÕES DE PAGAMENTO",
    "premium.bank": "DADOS BANCÁRIOS",
    "premium.links": "LINKS DE PAGAMENTO",
    "locked.title": "CÓDIGO DE ACESSO NECESSÁRIO",
    "locked.expired": "ACESSO EXPIRADO",
    "locked.body": "O motor de calibração exige um código válido.",
    "locked.expiredBody": "Seu acesso terminou. O motor está bloqueado.",
    "key.title": "CÓDIGO DE ACESSO",
    "key.body": "Digite o código recebido para desbloquear o motor.",
    "key.unlock": "Desbloquear acesso",
    "key.invalid": "Código de acesso inválido.",
    "key.expiredMsg": "O código de acesso expirou.",
    "key.cancelled": "Este código não está mais ativo.",
    "social.title": "ACESSO POR REDES SOCIAIS",
    "social.body": "Entre em um canal oficial DRAG X para receber um código.",
    "social.verifying": "VERIFICANDO ACESSO",
    "social.wait": "Aguarde, não feche esta página.",
    "social.none": "Nenhum canal social configurado ainda.",
    "calibrate.title": "CALIBRAÇÃO DO APARELHO",
    "calibrate.run": "Executar calibração",
    "calibrate.device": "Modelo do celular",
    "calibrate.style": "Estilo de jogo",
    "calibrate.fingers": "Configuração de dedos",
    "calibrate.remaining": "RESTANTE",
    "calibrate.result": "RESULTADO DE CALIBRAÇÃO DRAG X",
    "calibrate.env": "AMBIENTE RECOMENDADO",
    "calibrate.confidence": "Confiança da calibração",
    "audio.enable": "Ativar som",
    "audio.mute": "Silenciar música",
    "audio.unmute": "Ativar música",
    "error.network": "Não foi possível conectar. Tente novamente.",
    loading: "Carregando…",
  },
  ar: {
    "nav.language": "اللغة",
    "cta.bypass": "تجاوز بريميوم",
    "cta.calibrate": "افتح المعاير",
    "cta.premium": "الوصول المميز",
    "cta.haveKey": "لدي رمز وصول",
    "cta.start": "ابدأ المعايرة",
    "cta.learn": "كيف يعمل",
    "cta.back": "رجوع",
    "hero.kicker": "محرك معايرة يراعي الجهاز",
    "hero.tagline": "الدقة تبدأ بالمعايرة.",
    "hero.body":
      "يولّد DRAG X توصيات الحساسية بناءً على خصائص جهازك واستجابته ومستوى أدائه وأسلوب لعبك وعدد أصابعك وملاحظات المعايرة.",
    "why.title": "لماذا DRAG X؟",
    "why.f1.title": "معايرة حسب الجهاز",
    "why.f1.body": "لا يتعامل DRAG X مع كل الهواتف بنفس الطريقة.",
    "why.f2.title": "حساسية تكيفية",
    "why.f2.body": "تُولّد الحساسية من أنماط استجابة الجهاز.",
    "why.f3.title": "معايرة الأسلحة",
    "why.f3.body": "جرّب M1887 و M1014 و UMP و Desert Eagle.",
    "why.f4.title": "تحسين مستمر",
    "why.f4.body": "ملاحظاتك تحسّن التوصية النهائية.",
    "why.f5.title": "بيئة الأداء",
    "why.f5.body": "وضع FPS ودقة التصويب ومعدل الإطارات التجريبي وأصغر عرض.",
    "why.f6.title": "وصول موثّق من الخادم",
    "why.f6.body": "يتم التحقق من الوصول والانتهاء على الخادم.",
    "how.title": "كيف يعمل",
    "how.s1": "افتح الوصول من زر تجاوز بريميوم",
    "how.s2": "انضم إلى قناة DRAG X الرسمية",
    "how.s3": "أدخل رمز الوصول",
    "how.s4": "أدخل جهازك وأسلوب لعبك",
    "how.s5": "شغّل اختبار المعايرة",
    "how.s6": "احصل على نتيجتك النهائية",
    disclaimer: "يوفّر DRAG X معايرة بداية محسّنة بناءً على خصائص الجهاز والملاحظات. لا يضمن إصابات الرأس.",
    "premium.title": "الوصول المميز",
    "premium.subtitle": "يمنح المشرف الوصول بعد تأكيد الدفع.",
    "premium.buy": "اشترِ عبر واتساب",
    "premium.instructions": "تعليمات الدفع",
    "premium.bank": "تفاصيل البنك",
    "premium.links": "روابط الدفع",
    "locked.title": "مطلوب رمز وصول",
    "locked.expired": "انتهى الوصول",
    "locked.body": "يتطلب محرك المعايرة رمز وصول صالح.",
    "locked.expiredBody": "انتهى وصولك. المحرك مقفل.",
    "key.title": "رمز الوصول",
    "key.body": "أدخل الرمز الذي استلمته لفتح المحرك.",
    "key.unlock": "فتح الوصول",
    "key.invalid": "رمز وصول غير صالح.",
    "key.expiredMsg": "انتهت صلاحية رمز الوصول.",
    "key.cancelled": "هذا الرمز لم يعد نشطًا.",
    "social.title": "الوصول عبر وسائل التواصل",
    "social.body": "انضم إلى إحدى قنوات DRAG X الرسمية للحصول على رمز.",
    "social.verifying": "جارٍ التحقق من الوصول",
    "social.wait": "يرجى الانتظار، لا تغلق الصفحة.",
    "social.none": "لا توجد قناة مهيأة بعد.",
    "calibrate.title": "معايرة الجهاز",
    "calibrate.run": "ابدأ المعايرة",
    "calibrate.device": "طراز الهاتف",
    "calibrate.style": "أسلوب اللعب",
    "calibrate.fingers": "إعداد الأصابع",
    "calibrate.remaining": "المتبقي",
    "calibrate.result": "نتيجة معايرة DRAG X",
    "calibrate.env": "البيئة الموصى بها",
    "calibrate.confidence": "ثقة المعايرة",
    "audio.enable": "تفعيل الصوت",
    "audio.mute": "كتم الموسيقى",
    "audio.unmute": "تشغيل الموسيقى",
    "error.network": "تعذر الاتصال. حاول مرة أخرى.",
    loading: "جارٍ التحميل…",
  },
  hi: {
    "nav.language": "भाषा",
    "cta.bypass": "प्रीमियम बायपास",
    "cta.calibrate": "कैलिब्रेटर खोलें",
    "cta.premium": "प्रीमियम एक्सेस",
    "cta.haveKey": "मेरे पास एक्सेस कोड है",
    "cta.start": "कैलिब्रेशन शुरू करें",
    "cta.learn": "यह कैसे काम करता है",
    "cta.back": "वापस",
    "hero.kicker": "डिवाइस-आधारित कैलिब्रेशन इंजन",
    "hero.tagline": "सटीकता कैलिब्रेशन से शुरू होती है।",
    "hero.body":
      "DRAG X आपके डिवाइस की विशेषताओं, रिस्पॉन्स, प्रदर्शन स्तर, प्लेस्टाइल, फिंगर सेटअप और कैलिब्रेशन फीडबैक से सेंसिटिविटी सुझाव बनाता है।",
    "why.title": "DRAG X क्यों?",
    "why.f1.title": "डिवाइस-आधारित कैलिब्रेशन",
    "why.f1.body": "DRAG X हर फोन को एक जैसा नहीं मानता।",
    "why.f2.title": "अनुकूली सेंसिटिविटी",
    "why.f2.body": "सेंसिटिविटी डिवाइस रिस्पॉन्स पैटर्न से बनती है।",
    "why.f3.title": "वेपन कैलिब्रेशन",
    "why.f3.body": "M1887, M1014, UMP और Desert Eagle टेस्ट करें।",
    "why.f4.title": "निरंतर सुधार",
    "why.f4.body": "आपका फीडबैक अंतिम सुझाव को बेहतर बनाता है।",
    "why.f5.title": "परफ़ॉर्मेंस एनवायरनमेंट",
    "why.f5.body": "FPS मोड, एम प्रिसिजन, एक्सपेरिमेंटल फ्रेम रेट और स्मॉलेस्ट विड्थ।",
    "why.f6.title": "सर्वर-सत्यापित एक्सेस",
    "why.f6.body": "एक्सेस और समाप्ति सर्वर पर जांची जाती है।",
    "how.title": "यह कैसे काम करता है",
    "how.s1": "प्रीमियम बायपास से एक्सेस खोलें",
    "how.s2": "आधिकारिक DRAG X चैनल जॉइन करें",
    "how.s3": "अपना एक्सेस कोड डालें",
    "how.s4": "डिवाइस और प्लेस्टाइल चुनें",
    "how.s5": "DRAG X कैलिब्रेशन टेस्ट चलाएँ",
    "how.s6": "अंतिम परिणाम प्राप्त करें",
    disclaimer:
      "DRAG X डिवाइस विशेषताओं और फीडबैक के आधार पर अनुकूलित शुरुआती कैलिब्रेशन देता है। हेडशॉट की गारंटी नहीं।",
    "premium.title": "प्रीमियम एक्सेस",
    "premium.subtitle": "भुगतान की पुष्टि के बाद एडमिन एक्सेस देता है।",
    "premium.buy": "व्हाट्सएप पर खरीदें",
    "premium.instructions": "भुगतान निर्देश",
    "premium.bank": "बैंक विवरण",
    "premium.links": "भुगतान लिंक",
    "locked.title": "एक्सेस कोड आवश्यक",
    "locked.expired": "एक्सेस समाप्त",
    "locked.body": "कैलिब्रेशन इंजन के लिए वैध एक्सेस कोड चाहिए।",
    "locked.expiredBody": "आपका एक्सेस समाप्त हो गया है।",
    "key.title": "एक्सेस कोड",
    "key.body": "इंजन अनलॉक करने के लिए प्राप्त कोड डालें।",
    "key.unlock": "एक्सेस अनलॉक करें",
    "key.invalid": "अमान्य एक्सेस कोड।",
    "key.expiredMsg": "एक्सेस कोड समाप्त हो गया है।",
    "key.cancelled": "यह एक्सेस कोड अब सक्रिय नहीं है।",
    "social.title": "सोशल मीडिया एक्सेस",
    "social.body": "एक्सेस कोड पाने के लिए आधिकारिक चैनल जॉइन करें।",
    "social.verifying": "एक्सेस सत्यापित हो रहा है",
    "social.wait": "कृपया प्रतीक्षा करें, पेज बंद न करें।",
    "social.none": "अभी कोई चैनल कॉन्फ़िगर नहीं है।",
    "calibrate.title": "डिवाइस कैलिब्रेशन",
    "calibrate.run": "कैलिब्रेशन चलाएँ",
    "calibrate.device": "फोन मॉडल",
    "calibrate.style": "प्लेस्टाइल",
    "calibrate.fingers": "फिंगर सेटअप",
    "calibrate.remaining": "शेष",
    "calibrate.result": "DRAG X कैलिब्रेशन परिणाम",
    "calibrate.env": "अनुशंसित एनवायरनमेंट",
    "calibrate.confidence": "कैलिब्रेशन कॉन्फिडेंस",
    "audio.enable": "ध्वनि चालू करें",
    "audio.mute": "संगीत म्यूट करें",
    "audio.unmute": "संगीत चालू करें",
    "error.network": "कनेक्ट नहीं हो सका। पुनः प्रयास करें।",
    loading: "लोड हो रहा है…",
  },
};

const STORAGE_KEY = "dragx_language";

type Ctx = { lang: LangCode; setLang: (l: LangCode) => void; t: (key: string) => string };
const I18nContext = createContext<Ctx | null>(null);

function isSupported(code: string): code is LangCode {
  return LANGUAGES.some((l) => l.code === code);
}

function applyDocumentLang(l: LangCode) {
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<LangCode>("en");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored && isSupported(stored)) {
      setLangState(stored);
      applyDocumentLang(stored);
      return;
    }
    const detected = (navigator.language || "en").slice(0, 2).toLowerCase();
    if (isSupported(detected)) {
      setLangState(detected);
      applyDocumentLang(detected);
    }
  }, []);

  useEffect(() => localizePublicDom(lang), [lang]);

  const setLang = useCallback((l: LangCode) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
    applyDocumentLang(l);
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

/** Top-right language selector. Always clickable above the Matrix canvas. */
export function LanguageMenu({ className }: { className?: string }) {
  const { lang, setLang, t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const current = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className={`relative z-50 ${className ?? ""}`} style={{ pointerEvents: "auto" }}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("nav.language")}
        className="display flex items-center gap-2 rounded-md border border-border bg-card/90 px-3 py-2 text-[11px] tracking-widest text-muted-foreground uppercase transition-colors hover:border-primary/70 hover:text-primary"
      >
        <Globe className="h-4 w-4 text-primary" />
        <span>{current.short}</span>
        <span className="text-[9px]">▾</span>
      </button>

      {open ? (
        <ul
          role="listbox"
          dir="ltr"
          className="absolute end-0 z-50 mt-2 w-44 overflow-hidden rounded-md border border-primary/40 bg-popover/98 py-1 shadow-[0_0_30px_-8px_rgba(255,122,0,0.6)] backdrop-blur"
        >
          {LANGUAGES.map((l) => (
            <li key={l.code}>
              <button
                type="button"
                role="option"
                aria-selected={l.code === lang}
                onClick={() => {
                  setLang(l.code);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm transition-colors hover:bg-accent/40 ${
                  l.code === lang ? "text-primary" : "text-foreground"
                }`}
              >
                <span>{l.label}</span>
                {l.code === lang ? <Check className="h-4 w-4" /> : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
