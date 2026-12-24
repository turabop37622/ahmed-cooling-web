'use client';

// Download page for the Android app: a banner that downloads the APK when tapped, and the install steps.
// The APK is a GitHub release asset of this repo; "latest" always points to the newest release, so a new APK only needs
// a new release (gh release create app-vX.Y.Z AhmedCooling.apk), never a change here.
import { Download, ShieldCheck, Smartphone, CalendarCheck, Wrench, Star } from 'lucide-react';
import { useTranslation } from '@/contexts/TranslationContext';

const APK_URL = 'https://github.com/turabop37622/ahmed-cooling-web/releases/latest/download/AhmedCooling.apk';
const VERSION = '1.2.1';
const SIZE_MB = 100;

const TEXT = {
  ar: {
    badge: 'تطبيق أندرويد',
    title: 'تطبيق ورشة أحمد للتبريد',
    sub: 'احجز صيانة المكيفات والثلاجات والغسالات في جدة ومكة خلال دقيقة، وتابع الفني حتى يصل إليك.',
    cta: 'حمّل التطبيق الآن',
    meta: `الإصدار ${VERSION} · ${SIZE_MB} ميجابايت · أندرويد`,
    features: ['احجز في دقيقة', 'فنيون معتمدون', 'تابع حالة طلبك', 'قيّم الخدمة'],
    stepsTitle: 'طريقة التثبيت',
    steps: [
      'اضغط «حمّل التطبيق الآن» وانتظر حتى يكتمل التحميل.',
      'افتح الملف AhmedCooling.apk من الإشعارات أو من مجلد التنزيلات.',
      'إذا ظهر لك «تثبيت تطبيقات غير معروفة»، اضغط «الإعدادات» وفعّل «السماح من هذا المصدر»، ثم ارجع.',
      'اضغط «تثبيت»، ثم «فتح». سجّل الدخول برقم جوالك وابدأ الحجز.',
    ],
    safe: 'التطبيق رسمي من ورشة أحمد للتبريد وموقّع بشهادتنا. حمّله فقط من هذه الصفحة.',
    iphone: 'مستخدمو آيفون: احجزوا من الموقع مباشرة.',
    bookWeb: 'احجز من الموقع',
  },
  en: {
    badge: 'Android app',
    title: 'Ahmed Cooling Workshop app',
    sub: 'Book AC, fridge and washing machine service in Jeddah and Makkah in a minute, and follow your technician until they arrive.',
    cta: 'Download the app',
    meta: `Version ${VERSION} · ${SIZE_MB} MB · Android`,
    features: ['Book in a minute', 'Verified technicians', 'Track your booking', 'Rate the service'],
    stepsTitle: 'How to install',
    steps: [
      'Tap "Download the app" and wait for the download to finish.',
      'Open AhmedCooling.apk from the notification or your Downloads folder.',
      'If you see "Install unknown apps", tap Settings, turn on "Allow from this source", then go back.',
      'Tap Install, then Open. Sign in with your mobile number and book.',
    ],
    safe: 'This is the official app of Ahmed Cooling Workshop, signed with our certificate. Download it only from this page.',
    iphone: 'iPhone users: book on the website.',
    bookWeb: 'Book on the website',
  },
};

const FEATURE_ICONS = [CalendarCheck, ShieldCheck, Smartphone, Star];

export default function DownloadPage() {
  const { isRTL, language } = useTranslation();
  const T = TEXT[language === 'en' ? 'en' : 'ar'];
  const logo = language === 'en' ? '/logo-en-white.png' : '/logo-ar-white.png';

  return (
    <div className="min-h-[60vh] bg-bg pb-16 dark:bg-slate-950" dir={isRTL ? 'rtl' : 'ltr'}>
      <div className="mx-auto max-w-4xl px-4 pt-8 sm:px-8 sm:pt-12">
        {/* The banner: the whole card is the download link */}
        <a
          href={APK_URL}
          download="AhmedCooling.apk"
          className="group relative block overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1437] via-[#13286b] to-[#1d4ed8] p-6 text-white shadow-2xl shadow-blue-900/30 outline-none ring-blue-400 transition-transform focus-visible:ring-4 sm:p-10"
          aria-label={T.cta}
        >
          <div aria-hidden className="pointer-events-none absolute -end-20 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-28 -start-16 h-72 w-72 rounded-full bg-blue-500/25 blur-3xl" />
          <div className="relative flex flex-col items-center gap-8 text-center sm:flex-row sm:items-center sm:text-start">
            <div className="flex-1">
              <img src={logo} alt="" className="mx-auto h-14 w-auto sm:mx-0 sm:h-16" />
              <span className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                <Smartphone className="h-3.5 w-3.5" aria-hidden />{T.badge}
              </span>
              <h1 className="mt-3 text-2xl font-bold leading-tight sm:text-4xl">{T.title}</h1>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-blue-100 sm:text-base">{T.sub}</p>
              <span className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-base font-bold text-[#0B1437] shadow-lg transition-colors group-hover:bg-cyan-50">
                <Download className="h-5 w-5" aria-hidden />{T.cta}
              </span>
              <p className="mt-3 text-xs text-blue-200" dir={isRTL ? 'rtl' : 'ltr'}>{T.meta}</p>
            </div>
            <ul className="grid w-full max-w-xs grid-cols-2 gap-3 sm:w-64">
              {T.features.map((f, i) => {
                const Icon = FEATURE_ICONS[i];
                return (
                  <li key={f} className="flex flex-col items-center gap-2 rounded-2xl bg-white/10 px-3 py-4 text-center text-xs font-semibold backdrop-blur">
                    <Icon className="h-6 w-6 text-cyan-300" aria-hidden />{f}
                  </li>
                );
              })}
            </ul>
          </div>
        </a>

        <section className="mt-10">
          <h2 className="border-b border-border pb-2 text-lg font-semibold text-text dark:border-slate-700 dark:text-white">{T.stepsTitle}</h2>
          <ol className="mt-4 space-y-3">
            {T.steps.map((s, i) => (
              <li key={s} className="flex gap-3 text-sm leading-relaxed text-sub dark:text-slate-300">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-white dark:bg-blue-600">{i + 1}</span>
                <span className="pt-0.5">{s}</span>
              </li>
            ))}
          </ol>
          <p className="mt-6 flex items-start gap-2 rounded-xl border border-border bg-white p-3 text-xs text-sub dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />{T.safe}
          </p>
          <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-sub dark:text-slate-300">
            <Wrench className="h-4 w-4 text-primary dark:text-blue-400" aria-hidden />{T.iphone}
            <a href="/services" className="font-semibold text-primary underline dark:text-blue-400">{T.bookWeb}</a>
          </p>
        </section>
      </div>
    </div>
  );
}
