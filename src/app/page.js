'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Star,
  Shield,
  Zap,
  DollarSign,
  Clock,
  CheckCircle2,
  Award,
  HelpCircle,
  UserCheck,
  ChevronDown,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import { useTranslation } from '../contexts/TranslationContext';
import { useAuth } from '../contexts/AuthContext';
import { getServices, getPublicReviews } from '../lib/api';
import { FALLBACK_SERVICES, VISIT_FEE } from '../lib/servicesData';
import HeroCarousel from '../components/HeroCarousel';
import ServiceCard from '../components/ServiceCard';
import { pathForLang } from '../lib/lang';
import { areaSlug } from '../lib/areas';

// Same catalogue as the services and detail pages, so names and prices always match
const SERVICES_FALLBACK = FALLBACK_SERVICES;

// Brand logos in public/brands (Wikimedia Commons, or the brand's own website for York, General, Super General and
// Zamil). They sit on white tiles in dark mode too, since several logos are black.
const BRANDS = [
  { name: 'LG', file: 'lg.svg' }, { name: 'Samsung', file: 'samsung.svg' }, { name: 'Daikin', file: 'daikin.svg' },
  { name: 'Gree', file: 'gree.svg' }, { name: 'Carrier', file: 'carrier.svg' }, { name: 'Midea', file: 'midea.svg' },
  { name: 'York', file: 'york.png' }, { name: 'O General', file: 'ogeneral.png' }, { name: 'Hitachi', file: 'hitachi.svg' },
  { name: 'Panasonic', file: 'panasonic.svg' }, { name: 'Bosch', file: 'bosch.svg' }, { name: 'Whirlpool', file: 'whirlpool.svg' },
  { name: 'Ariston', file: 'ariston.svg' }, { name: 'Super General', file: 'supergeneral.png' }, { name: 'Zamil', file: 'zamil.svg' },
  { name: 'Toshiba', file: 'toshiba.svg' },
];

const REVIEWS_EN = [
  { name: 'Nasser Al-Harbi', city: 'Jeddah', rating: 5, text: 'Excellent AC repair service! The technician came on time and fixed the AC within an hour. Highly recommended!', timeAgo: '1 day ago' },
  { name: 'Ahmed Al-Harbi', city: 'Jeddah', rating: 5, text: 'The team was very professional and fixed my split AC quickly. Great service and fair pricing!', timeAgo: '2 days ago' },
  { name: 'Tariq Al-Shehri', city: 'Makkah', rating: 5, text: 'Great AC maintenance for our villa. Prompt response, clean work, and very professional team.', timeAgo: '3 days ago' },
  { name: 'Fatima Al-Zahrani', city: 'Makkah', rating: 5, text: 'Professional and fast service. They installed my new split AC perfectly. Very happy with the work!', timeAgo: '3 days ago' },
  { name: 'Mohammed Al-Ghamdi', city: 'Jeddah', rating: 5, text: 'Called them for an emergency fridge repair at night. Technician arrived in 30 minutes. Amazing service!', timeAgo: '5 days ago' },
  { name: 'Sara Al-Otaibi', city: 'Makkah', rating: 4, text: 'Good washing machine repair. The technician was knowledgeable and fixed the issue quickly. Fair prices.', timeAgo: '1 week ago' },
  { name: 'Khalid Al-Shehri', city: 'Jeddah', rating: 5, text: 'Best AC deep cleaning service! My AC is running like new now. Will definitely use again.', timeAgo: '1 week ago' },
  { name: 'Noura Al-Qahtani', city: 'Makkah', rating: 5, text: 'Very reliable company. They repaired my oven and microwave on the same visit. Great value!', timeAgo: '2 weeks ago' },
  { name: 'Omar Al-Dossari', city: 'Jeddah', rating: 5, text: 'Annual maintenance plan is worth it! They service all appliances regularly. Excellent team.', timeAgo: '2 weeks ago' },
  { name: 'Huda Al-Malki', city: 'Makkah', rating: 4, text: 'Freezer was leaking and they fixed it same day. Technician was very professional. Recommended!', timeAgo: '3 weeks ago' },
  { name: 'Yusuf Al-Rashidi', city: 'Jeddah', rating: 5, text: 'Called for electrical wiring fix. Fast response, clean work, and very affordable pricing.', timeAgo: '3 weeks ago' },
  { name: 'Maryam Al-Subaie', city: 'Makkah', rating: 5, text: 'They repaired my central AC system for the entire building. Professional and experienced team!', timeAgo: '1 month ago' },
];

const REVIEWS_AR = [
  { name: 'ناصر الحارثي', city: 'جدة (حي الروضة)', rating: 5, text: 'خدمة إصلاح مكيفات ممتازة بجدة! الفني وصل في الموعد لمنطقة الروضة وقام بحل مشكلة التبريد فوراً. احترافية عالية جداً!', timeAgo: 'منذ يوم' },
  { name: 'أحمد الحربي', city: 'جدة', rating: 5, text: 'خدمة إصلاح مكيفات ممتازة! جاء الفني في الوقت المحدد وأصلح المكيف خلال ساعة. أنصح بشدة!', timeAgo: 'منذ يومين' },
  { name: 'فيصل الغامدي', city: 'مكة المكرمة (حي العوالي)', rating: 5, text: 'صيانة دورية ممتازة لفيلا في العوالي شملت تنظيف مجاري الهواء (الدكت) والمكيفات. التزام كامل بالمواعيد وعمل متقن وفريق محترف.', timeAgo: 'منذ ٣ أيام' },
  { name: 'فاطمة الزهراني', city: 'مكة', rating: 5, text: 'خدمة احترافية وسريعة. ركبوا مكيف سبليت جديد بشكل مثالي. سعيدة جداً بالعمل!', timeAgo: 'منذ ٣ أيام' },
  { name: 'محمد الغامدي', city: 'جدة', rating: 5, text: 'اتصلت بهم لإصلاح ثلاجة طارئ بالليل. وصل الفني خلال ٣٠ دقيقة. خدمة مذهلة!', timeAgo: 'منذ ٥ أيام' },
  { name: 'سارة العتيبي', city: 'مكة', rating: 4, text: 'إصلاح غسالة جيد. الفني كان متخصص وأصلح المشكلة بسرعة. أسعار معقولة.', timeAgo: 'منذ أسبوع' },
  { name: 'خالد الشهري', city: 'جدة', rating: 5, text: 'أفضل خدمة تنظيف مكيفات! المكيف يعمل كالجديد الآن. سأستخدمهم مرة أخرى بالتأكيد.', timeAgo: 'منذ أسبوع' },
  { name: 'نورة القحطاني', city: 'مكة', rating: 5, text: 'شركة موثوقة جداً. أصلحوا الفرن والميكروويف في نفس الزيارة. قيمة ممتازة!', timeAgo: 'منذ أسبوعين' },
  { name: 'عمر الدوسري', city: 'جدة', rating: 5, text: 'خطة الصيانة السنوية تستحق! يقومون بصيانة جميع الأجهزة بانتظام. فريق ممتاز.', timeAgo: 'منذ أسبوعين' },
  { name: 'هدى المالكي', city: 'مكة', rating: 4, text: 'الفريزر كان يسرب ماء وأصلحوه في نفس اليوم. الفني كان محترف جداً. أنصح بهم!', timeAgo: 'منذ ٣ أسابيع' },
  { name: 'يوسف الرشيدي', city: 'جدة', rating: 5, text: 'اتصلت لإصلاح الأسلاك الكهربائية. استجابة سريعة، عمل نظيف، وأسعار معقولة.', timeAgo: 'منذ ٣ أسابيع' },
  { name: 'مريم السبيعي', city: 'مكة', rating: 5, text: 'أصلحوا نظام التكييف المركزي للمبنى بالكامل. فريق محترف وذو خبرة!', timeAgo: 'منذ شهر' },
];

const HOME_FAQS = [
  {
    qEn: 'How fast can a technician reach my home in Jeddah or Makkah?',
    qAr: 'ما هي سرعة وصول الفني إلى منزلي في جدة أو مكة؟',
    aEn: 'For regular bookings across Jeddah and Makkah, pick your preferred day and our technician will call you to agree on a time, often the same day. For emergency breakdowns (AC failure in summer, leakage), our mobile response team reaches you within 1.5 to 2 hours.',
    aAr: 'للحجوزات العادية في جدة ومكة، اختر اليوم المناسب وسيتصل بك الفني لتحديد الوقت، وغالباً في نفس اليوم. وللطوارئ الحادة (توقف التكييف بالصيف، تسريب مياه) يصل فريقنا المتنقل خلال ساعة ونصف إلى ساعتين.',
  },
  {
    qEn: 'Is there a visit fee?',
    qAr: 'هل هناك رسوم كشف وزيارة؟',
    aEn: 'Yes, a fixed technician visit fee of SAR 30 is added to the service price. It is shown on every service and in your booking total before you confirm, so there are no surprises. Care packages already include the visit fee.',
    aAr: 'نعم، تضاف رسوم زيارة ثابتة قدرها ٣٠ ريالاً إلى سعر الخدمة. وتظهر على كل خدمة وفي إجمالي الحجز قبل التأكيد، بدون أي مفاجآت. أما باقات الصيانة فهي شاملة رسوم الزيارة.',
  },
  {
    qEn: 'Which payment methods do you accept?',
    qAr: 'ما هي طرق الدفع المتاحة لديكم؟',
    aEn: 'You pay only after the repair is completed and tested. Payment is collected in cash once the work is done.',
    aAr: 'الدفع يتم فقط بعد إتمام الصيانة وفحص كفاءة الجهاز، نقداً عند انتهاء العمل.',
  },
];

const JEDDAH_AREAS = [
  'الروضة (Al Rawdah)', 'الصفا (Al Safa)', 'الزهراء (Al Zahra)', 'الحمراء (Al Hamra)',
  'الأندلس (Al Andalus)', 'السلامة (Al Salamah)', 'المروة (Al Marwah)', 'أبحر الشمالية (Abhur)',
  'البوادي (Al Bawadi)', 'الفيصلية (Al Faisaliyyah)', 'المحمدية (Al Muhammadiyah)', 'النعيم (Al Naim)',
];

const MAKKAH_AREAS = [
  'العوالي (Al Awali)', 'العزيزية (Al Aziziyah)', 'النسيم (Al Naseem)', 'الشوقية (Al Shoqiyah)',
  'الرصيفة (Al Rusayfah)', 'كدي (Kudai)', 'التنعيم (Al Taneem)', 'الهنداوية (Al Hindawiyyah)',
];


// Home category tabs. The ids match the service categories in the database and the /services?cat= filter.
const CATEGORY_TABS = [
  { id: 'all', en: 'All Services', ar: 'جميع الخدمات' },
  { id: 'ac', en: 'AC', ar: 'المكيفات' },
  { id: 'refrigerator', en: 'Refrigerators', ar: 'الثلاجات' },
  { id: 'washing-machine', en: 'Washing machines', ar: 'الغسالات' },
  { id: 'stove', en: 'Stoves', ar: 'الأفران والبوتاجاز' },
  { id: 'general', en: 'General', ar: 'عام' },
  { id: 'popular', en: 'Popular', ar: 'الأكثر طلباً' },
];

// Only the first few popular services get the "Popular" badge, so it still means something
const MAX_POPULAR_BADGES = 3;

// District landing page of a home-page area chip ("الصفا (Al Safa)" -> /areas/jeddah/al-safa)
const areaHref = (city, area, lang) => {
  const m = String(area).match(/\((.*)\)$/);
  return pathForLang(m ? `/areas/${city}/${areaSlug(m[1])}` : `/areas/${city}`, lang);
};
const AREA_CHIP_CLASS =
  'inline-flex items-center rounded-xl border border-slate-100 bg-slate-50 px-3 py-1.5 pointer-coarse:min-h-11 text-xs font-semibold text-slate-700 transition-colors hover:border-primary/40 hover:text-primary dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-blue-400';

// Area names are stored as "Arabic (English)"; show only the one for the current language
const areaLabel = (area, lang) => {
  const m = String(area).match(/^(.*?)\s*\((.*)\)$/);
  if (!m) return area;
  return lang === 'ar' ? m[1] : m[2];
};

export default function Home() {
  const router = useRouter();
  const { t, language, isRTL, formatPrice } = useTranslation();
  const { user } = useAuth();
  const [services, setServices] = useState(SERVICES_FALLBACK);
  const [apiReviews, setApiReviews] = useState([]); // approved reviews from real customers
  const [activeTab, setActiveTab] = useState('all');
  const [openFaq, setOpenFaq] = useState(null);
  const tabsRef = useRef(null);
  const [tabsMoreEnd, setTabsMoreEnd] = useState(false); // more tabs hidden past the end edge

  // Numbers in the current language (Arabic-Indic digits in Arabic mode)
  const num = (n, opts) => new Intl.NumberFormat(language === 'ar' ? 'ar-SA' : 'en-US', opts).format(n);

  // Show a fade on the tab row while more chips are hidden past the end (works for LTR and RTL)
  const updateTabsFade = useCallback(() => {
    const el = tabsRef.current;
    if (!el) return;
    setTabsMoreEnd(Math.abs(el.scrollLeft) + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateTabsFade();
    window.addEventListener('resize', updateTabsFade);
    return () => window.removeEventListener('resize', updateTabsFade);
  }, [updateTabsFade, language]);

  const PHONE = '+966544483745';

  // Load once. The language only changes which built-in reviews are shown, so it must not trigger new requests.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const svcRes = await getServices();
        const svcList = svcRes?.services || svcRes?.data || svcRes;
        if (!cancelled && Array.isArray(svcList) && svcList.length) setServices(svcList);
      } catch {
        // keep the built-in services
      }
      try {
        const revRes = await getPublicReviews();
        const list = revRes?.reviews || revRes?.data || [];
        if (!cancelled && Array.isArray(list)) {
          setApiReviews(list.filter((r) => r && r.rating && r.name).map((r) => ({ ...r, verified: true })));
        }
      } catch {
        // keep the built-in reviews
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const reviews = useMemo(() => {
    const fallback = language === 'ar' ? REVIEWS_AR : REVIEWS_EN;
    return [...apiReviews, ...fallback].filter(
      (r, i, arr) => arr.findIndex((x) => x.name === r.name && x.text === r.text) === i,
    );
  }, [apiReviews, language]);

  const handleBook = (service) => {
    router.push(`/book/${service._id || service.id}`);
  };

  const handleEmergency = () => {
    window.location.href = `tel:${PHONE}`;
  };

  // Ids of the services that get the "Popular" badge: the first few popular ones in catalogue order
  const popularBadgeIds = useMemo(
    () =>
      new Set(
        services
          .filter((s) => s.isPopular || s.popular)
          .slice(0, MAX_POPULAR_BADGES)
          .map((s) => s._id || s.id || s.name),
      ),
    [services],
  );

  // Filtered services for home page
  const filteredServices = useMemo(() => {
    if (activeTab === 'all') return services;
    if (activeTab === 'popular') return services.filter((s) => s.isPopular || s.popular);
    return services.filter((s) => {
      const cat = String(s.category || '').toLowerCase();
      if (activeTab === 'refrigerator') return cat === 'refrigerator' || cat.includes('fridge');
      if (activeTab === 'washing-machine') return cat === 'washing-machine' || cat.includes('wash');
      if (activeTab === 'stove') return cat === 'stove' || cat.includes('oven');
      return cat === activeTab;
    });
  }, [services, activeTab]);

  const howSteps = [
    {
      title: language === 'ar' ? 'حدد الخدمة واليوم' : 'Choose Service & Day',
      desc: language === 'ar' ? 'اختر الخدمة واليوم المناسب في دقيقة واحدة، وسيتصل بك الفني لتحديد الوقت.' : 'Pick your service and preferred day in 60 seconds. The technician calls you to agree on a time.',
    },
    {
      title: language === 'ar' ? 'وصول الفني المتخصص' : 'Certified Tech Arrives',
      desc: language === 'ar' ? 'يصلك فني معتمد مجهز بجميع أجهزة الفحص المتقدمة وقطع الغيار.' : 'Our vetted technician arrives with advanced diagnostic tools & parts.',
    },
    {
      title: language === 'ar' ? 'تسعير شفاف وإصلاح دقيق' : 'Upfront Quote & Fix',
      desc: language === 'ar' ? 'شرح سبب العطل وتكلفة واضحة مسبقة بدون أي مصاريف خفية.' : 'Clear explanation of root cause and transparent price before repair starts.',
    },
    {
      title: language === 'ar' ? 'فحص تشغيل بعد الإصلاح' : 'Post-Repair Testing',
      desc: language === 'ar' ? 'اختبار كفاءة الجهاز بعد الصيانة للتأكد من عمله بشكل سليم.' : 'Post-repair cooling performance test to confirm everything works properly.',
    },
  ];

  const whyItems = [
    {
      icon: <Shield className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'جودة في العمل' : 'Quality Workmanship',
      desc: language === 'ar' ? 'عمل متقن على يد فنيين مؤهلين مع فحص الجهاز قبل مغادرة الفني.' : 'Careful work by qualified technicians, with the appliance tested before we leave.',
    },
    {
      icon: <Zap className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'وصول سريع خلال ١٫٥–٢ ساعة' : 'Rapid Response in 1.5–2 Hours',
      desc: language === 'ar' ? 'أسطول فنيين متنقل وموزع في جميع أحياء جدة ومكة المكرمة.' : 'Distributed technician fleet ready to reach your home across Jeddah & Makkah.',
    },
    {
      icon: <UserCheck className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'فنيون محترفون ومعتمدون' : 'Certified & Background-Checked',
      desc: language === 'ar' ? 'فريق مدرب بخبرة تتجاوز ١٠ سنوات في صيانة المكيفات والأجهزة المنزلية.' : 'Skilled specialists with 10+ years of dedicated appliance experience.',
    },
    {
      icon: <DollarSign className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'تسعير واضح - الدفع بعد الفحص' : 'Pay After Work Is Completed',
      desc: language === 'ar' ? 'لا تدفع أي مبلغ حتى يتم إصلاح جهازك واختباره وتأكدك من التبريد التام.' : 'No upfront payment. Inspect and test your appliance before you pay a single riyal.',
    },
    {
      icon: <Award className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'قطع غيار أصلية ١٠٠٪' : '100% Genuine Spare Parts',
      desc: language === 'ar' ? 'نستخدم قطع غيار وكالة مطابقة للمواصفات القياسية لضمان عمر أطول للجهاز.' : 'Manufacturer-approved replacement components for optimal lifespan and efficiency.',
    },
    {
      icon: <Clock className="h-7 w-7 text-primary dark:text-blue-400" />,
      title: language === 'ar' ? 'طوارئ ٢٤/٧ على مدار الساعة' : '24/7 Emergency Support',
      desc: language === 'ar' ? 'جاهزون دائماً لخدمتك في فترات الصيف الحار وعطلات نهاية الأسبوع.' : 'Always on standby for severe summer heatwaves and weekend emergencies.',
    },
  ];



  return (
    <div className="bg-bg dark:bg-slate-950" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ═══ 1. HERO SECTION ═══ */}
      <section className="relative w-full overflow-hidden bg-[#0A1640]">
        {/* Background behind the banners: navy gradient with soft glows */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A1640] via-[#10298A] to-[#1D4ED8]" />
        <div className="pointer-events-none absolute -top-40 -end-40 h-[32rem] w-[32rem] rounded-full bg-blue-500/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-48 -start-32 h-[28rem] w-[28rem] rounded-full bg-cyan-400/15 blur-3xl" />

        {/* Full-width banners, starting right below the fixed navbar */}
        <div className="relative pt-16">
          {/* The banners carry their own headline; this keeps one real <h1> for screen readers and search */}
          <h1 className="sr-only">{String(t.heroTitle || '').split(String.fromCharCode(10)).join(' - ')}</h1>
          <HeroCarousel />
        </div>
      </section>

      {/* ═══ 3. OUR SERVICES: 3 IN A ROW (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 pt-16 pb-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4 scroll-reveal">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="h-6 w-1 rounded-full bg-primary" />
              <span className="text-xs font-semibold uppercase text-primary dark:text-blue-400">
                {language === 'ar' ? 'خدماتنا المعتمدة' : 'Verified Services'}
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
              {t.ourServices}
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
              {language === 'ar'
                ? 'اختر الخدمة للاطلاع على التفاصيل الكاملة أو الحجز الفوري في منزلك'
                : 'Browse our complete range of certified appliance repair & installation solutions'}
            </p>
          </div>

          <Link
            href={pathForLang('/services', language)}
            className="inline-flex min-h-11 items-center py-2 text-sm font-semibold text-primary dark:text-blue-300 hover:text-primary-dark transition-colors self-start sm:self-auto"
          >
            <span>{t.seeAll}</span>
          </Link>
        </div>

        {/* Category Tabs (scroll sideways on phones; the fade at the end shows there is more) */}
        <div className="relative mb-8 scroll-reveal delay-100">
          <div
            ref={tabsRef}
            onScroll={updateTabsFade}
            className="flex gap-2 overflow-x-auto pb-2 scrollbar-none no-scrollbar [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
          {CATEGORY_TABS.map((c) => ({ id: c.id, label: language === 'ar' ? c.ar : c.en })).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              aria-pressed={activeTab === tab.id}
              className={`shrink-0 rounded-2xl px-5 py-2.5 pointer-coarse:min-h-11 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-md shadow-primary/25'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 bottom-2 end-0 w-14 bg-gradient-to-l from-bg to-transparent transition-opacity duration-200 rtl:bg-gradient-to-r dark:from-slate-950 ${
              tabsMoreEnd ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* 3 CARDS PER ROW, MATCHING max-w-[1560px] */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {filteredServices.slice(0, 6).map((svc, idx) => (
            <ServiceCard
              key={svc._id || svc.name}
              service={svc}
              onBook={handleBook}
              index={idx}
              showPopularBadge={popularBadgeIds.has(svc._id || svc.id || svc.name)}
            />
          ))}
        </div>

        {/* Pricing Terms & VAT Banner */}
        <div className="mt-8 rounded-2xl border border-blue-100 bg-blue-50/70 p-4 text-xs font-semibold text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 scroll-reveal delay-150">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-start">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
              <span>
                {language === 'ar'
                  ? `جميع الأسعار تشمل ضريبة القيمة المضافة ${num(0.15, { style: 'percent' })} • تضاف رسوم زيارة ${formatPrice(VISIT_FEE)} • قطع الغيار غير مشمولة وتُحدد حسب الحاجة`
                  : `All prices include 15% VAT • ${formatPrice(VISIT_FEE)} visit fee added • Spare parts are not included and quoted separately`}
              </span>
            </div>
            <p className="font-semibold text-primary dark:text-blue-400">
              {language === 'ar'
                ? 'الأسعار تبدأ من المبلغ المذكور وقد تختلف بعد المعاينة.'
                : 'Prices start from the listed amount and may vary after inspection.'}
            </p>
          </div>
        </div>

        {/* Bottom Explorer CTA */}
        <div className="mt-8 text-center scroll-reveal delay-200">
          <Link
            href={pathForLang('/services', language)}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-primary/30 bg-primary-light px-8 py-4 text-sm font-semibold text-primary hover:bg-primary hover:text-white transition-all shadow-sm"
          >
            <span>{language === 'ar' ? 'عرض جميع الخدمات وقائمة الأسعار' : 'Explore All Services & Price List'}</span>
          </Link>
        </div>
      </section>

      {/* ═══ 4. BRANDS WE SERVICE (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="border-y border-slate-200/80 bg-white py-14 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 text-center">
          <div className="scroll-reveal">
            <span className="inline-block rounded-xl bg-blue-50 px-3 py-1 text-xs font-semibold text-primary dark:bg-blue-950/60 dark:text-blue-300">
              {language === 'ar' ? 'وكالات وماركات معتمدة' : 'Factory-Grade Spare Parts'}
            </span>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
              {language === 'ar' ? 'نصلح جميع الماركات العالمية والمحلية' : 'Brands We Expertly Service & Repair'}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-400">
              {language === 'ar'
                ? 'نستخدم قطع غيار أصلية موثوقة ومطابقة لمواصفات الشركة المصنعة لضمان أفضل أداء لجهازك'
                : 'Our certified engineers are trained on all major international and GCC appliance brands'}
            </p>
          </div>

          {/* 16 logos: 8 + 8 on wide screens, rows of 4 on tablets and laptops, 3 a row on phones (a short last row is centred) */}
          <ul className="mx-auto mt-8 flex flex-wrap justify-center gap-3 sm:gap-4 scroll-reveal-scale delay-150">
            {BRANDS.map((brand) => (
              <li
                key={brand.name}
                className="flex h-16 basis-[calc((100%-1.5rem)/3)] items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-3 shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md sm:h-20 sm:basis-[calc((100%-3rem)/4)] sm:px-4 xl:basis-[calc((100%-7rem)/8)] dark:border-slate-700"
              >
                <img
                  src={`/brands/${brand.file}`}
                  alt={brand.name}
                  title={brand.name}
                  loading="lazy"
                  decoding="async"
                  className="max-h-8 w-auto max-w-[88%] object-contain sm:max-h-10"
                />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ═══ 5. HOW IT WORKS (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12 scroll-reveal">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">
              {t.howItWorks}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
            {language === 'ar' ? 'كيف تتم خدمة الصيانة في ٤ خطوات؟' : 'How It Works In 4 Easy Steps'}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {language === 'ar' ? 'تجربة حجز مريحة وشفافة من البداية وحتى إتمام الإصلاح' : 'Smooth, transparent, and completely stress-free appliance repair'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {howSteps.map((item, i) => (
            <div
              key={i}
              className={`relative flex flex-col rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900 scroll-reveal ${
                i === 1 ? 'delay-100' : i === 2 ? 'delay-200' : i === 3 ? 'delay-300' : ''
              }`}
            >
              <div className="mb-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-base font-semibold text-white shadow-md shadow-primary/20">
                  {num(i + 1, { minimumIntegerDigits: 2 })}
                </span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ 6. SEASONAL MAINTENANCE & CARE PACKAGES (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="bg-slate-100/60 py-16 dark:bg-slate-900/50">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12 scroll-reveal">
            <span className="inline-block rounded-xl bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-800 dark:bg-blue-900/40 dark:text-blue-300">
              {language === 'ar' ? 'باقات توفير العائلات' : 'Smart Care Packages'}
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
              {language === 'ar' ? 'باقات الصيانة الدورية والتنظيف' : 'Seasonal Maintenance & Care Plans'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {language === 'ar' ? 'وفر تكاليف الأعطال الكبيرة وحافظ على عمر أجهزتك وكفاءة التبريد' : 'Avoid costly sudden breakdowns with our proactive seasonal service packages'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 md:gap-6 lg:gap-8">
            {/* Package 1 */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col scroll-reveal-left delay-100">
              <span className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">{language === 'ar' ? 'كشف وزيارة فردية' : 'Single Issue Visit'}</span>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'فحص وتشخيص عطل' : 'Diagnostic Repair Visit'}</h3>
              <div className="mt-4 mb-6">
                <span className="text-3xl font-semibold text-slate-900 dark:text-white">{formatPrice(150)}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ms-1">{language === 'ar' ? '/ زيارة' : '/ visit'}</span>
                <span className="mt-1 block text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {language === 'ar' ? 'يشمل الزيارة والتشخيص، رسوم الزيارة مشمولة' : 'Visit + diagnosis, visit fee included'}
                </span>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-8 flex-1">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> {language === 'ar' ? 'تقرير تشخيص كامل للعطل بالمنزل' : 'Full on-site diagnostic report'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> {language === 'ar' ? 'تسعير مسبق قبل البدء' : 'Upfront written quote'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" /> {language === 'ar' ? 'فحص تشغيل بعد الإصلاح' : 'Post-repair testing'}</li>
              </ul>
              <Link href="/book/pkg_diagnostic" className="block w-full rounded-2xl border border-slate-200 py-3.5 text-center text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 transition">
                {language === 'ar' ? 'طلب زيارة كشف' : 'Book Diagnostic'}
              </Link>
            </div>

            {/* Package 2 - Featured */}
            <div className="relative rounded-3xl border-2 border-primary bg-white p-8 shadow-xl dark:bg-slate-900 flex flex-col scroll-reveal-scale delay-200">
              <span className="absolute -top-3.5 inset-x-0 mx-auto w-fit max-w-[calc(100%-2rem)] whitespace-nowrap rounded-full bg-primary px-4 py-1 text-xs font-semibold text-white shadow-md">
                <Star className="me-1 inline h-3 w-3 fill-current align-[-1px]" aria-hidden="true" />
                {language === 'ar' ? 'الأكثر طلباً بالصيف' : 'Most Popular'}
              </span>
              <span className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">{language === 'ar' ? 'باقة التبريد المثالي' : 'Summer AC Prep'}</span>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'غسيل عميق + شحن فريون' : 'Deep Wash + Gas Top-up'}</h3>
              <div className="mt-4 mb-6">
                <span className="text-3xl font-semibold text-primary dark:text-blue-400">{formatPrice(280)}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ms-1">{language === 'ar' ? '/ مكيف' : '/ unit'}</span>
                <span className="mt-1 block text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {language === 'ar' ? 'شامل رسوم الزيارة' : 'Visit fee included'}
                </span>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-8 flex-1">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> {language === 'ar' ? 'غسيل ضغط عالي للمبخر والمروحة' : 'High pressure coil & blower wash'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> {language === 'ar' ? 'شحن فحص ضغط غاز الفريون' : 'Refrigerant pressure top-up'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> {language === 'ar' ? 'تعقيم ومكافحة البكتيريا والروائح' : 'Antimicrobial sanitization'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> {language === 'ar' ? 'فحص تسليك مجرى التصريف' : 'Drain pipe clearing & safety test'}</li>
              </ul>
              <Link href="/book/pkg_summer" className="block w-full rounded-2xl bg-primary py-3.5 text-center text-xs font-semibold text-white shadow-md hover:bg-primary-dark transition">
                {language === 'ar' ? 'احجز باقة الصيف' : 'Book Summer Package'}
              </Link>
            </div>

            {/* Package 3 */}
            <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col scroll-reveal-right delay-300 md:col-span-2 md:mx-auto md:w-full md:max-w-md lg:col-span-1 lg:max-w-none">
              <span className="text-xs font-semibold uppercase text-purple-700 dark:text-purple-300">{language === 'ar' ? 'رعاية سنوية للفلل' : 'Annual Villa Care'}</span>
              <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">{language === 'ar' ? 'عقد صيانة منزلية كامل' : 'Full Home Maintenance'}</h3>
              <div className="mt-4 mb-6">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                  {language === 'ar' ? 'يبدأ من' : 'Starting from'}
                </span>
                <span className="text-3xl font-semibold text-slate-900 dark:text-white">{formatPrice(1200)}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ms-1">{language === 'ar' ? '/ سنة' : '/ year'}</span>
                <span className="mt-1 block text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {language === 'ar' ? 'شامل رسوم الزيارة' : 'Visit fee included'}
                </span>
              </div>
              <ul className="space-y-3 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 mb-8 flex-1">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-purple-500 shrink-0" /> {language === 'ar' ? '٤ زيارات فحص دوري للمكيفات' : '4 seasonal AC maintenance visits'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-purple-500 shrink-0" /> {language === 'ar' ? 'صيانة طوارئ ذات أولوية قصوى' : 'VIP Priority 24/7 hotline dispatch'}</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-purple-500 shrink-0" /> {language === 'ar' ? 'خصم ٢٠٪ على كافة قطع الغيار' : '20% off all spare parts'}</li>
              </ul>
              <div className="space-y-2">
                <Link href="/book/pkg_villa" className="block w-full rounded-2xl bg-purple-600 hover:bg-purple-700 text-white py-3.5 text-center text-xs font-semibold transition shadow-md">
                  {language === 'ar' ? 'حجز عقد صيانة الفلل' : 'Book Villa Care Plan'}
                </Link>
                <a
                  href={`https://wa.me/966544483745?text=${encodeURIComponent(
                    language === 'ar'
                      ? 'مرحباً ورشة أحمد للتبريد، أود الاستفسار عن باقة الرعاية السنوية للفلل (Annual Villa Care Plan)'
                      : 'Hello Ahmed Cooling, I would like to inquire about the Annual Villa Care Plan'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-2xl border border-purple-200 py-2.5 text-center text-xs font-semibold text-purple-700 hover:bg-purple-50 dark:border-purple-800 dark:text-purple-300 transition"
                >
                  {language === 'ar' ? 'استفسر عبر واتساب' : 'Inquire via WhatsApp'}
                </a>
              </div>
            </div>
          </div>

          {/* Pricing Terms & Disclaimer for Packages */}
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white/80 p-4 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 text-center sm:text-start flex flex-col sm:flex-row items-center justify-between gap-3">
            <p>
              {language === 'ar'
                ? `أسعار الباقات تشمل ضريبة القيمة المضافة ${num(0.15, { style: 'percent' })} ورسوم الزيارة • قطع الغيار غير مشمولة وتُحدد بشكل منفصل عند الحاجة.`
                : 'Package prices include 15% VAT and the visit fee • Spare parts are not included and quoted separately if required.'}
            </p>
            <p className="font-semibold text-primary dark:text-blue-400 shrink-0">
              {language === 'ar'
                ? 'الأسعار تبدأ من المبلغ المذكور وقد تختلف بعد المعاينة.'
                : 'Prices start from the listed amount and may vary after inspection.'}
            </p>
          </div>
        </div>
      </section>

      {/* ═══ 7. WHY CHOOSE US (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12 scroll-reveal">
          <div className="inline-flex items-center gap-2 mb-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">
              {t.whyChooseUs}
            </span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
            {language === 'ar' ? `لماذا يعتمد علينا ${num(487)} عميلاً في جدة ومكة؟` : `Why ${num(487)} Saudi Households Trust Us`}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {whyItems.map((item, i) => (
            <div
              key={i}
              className={`rounded-3xl border border-slate-200/80 bg-white p-7 shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-1 dark:border-slate-800 dark:bg-slate-900 scroll-reveal ${
                i % 3 === 1 ? 'delay-100' : i % 3 === 2 ? 'delay-200' : ''
              }`}
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 dark:bg-slate-800">
                {item.icon}
              </div>
              <h3 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
                {item.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-400">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══ 8. CUSTOMER REVIEWS (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="py-14 overflow-hidden border-y border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 mb-8 scroll-reveal">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">4.9 / 5.0 RATING</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
                {t.customerReviews}
              </h2>
            </div>
            <Link
              href="/rate"
              className="inline-flex items-center gap-1.5 rounded-2xl border border-blue-200 bg-primary-light px-4 py-2 text-xs font-semibold text-primary hover:bg-blue-100 transition-colors dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400 dark:hover:bg-slate-700 shadow-sm"
            >
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>{language === 'ar' ? 'أضف تقييمك' : 'Leave a Review'}</span>
            </Link>
          </div>
        </div>

        <div className="relative">
          <div className="flex w-max animate-marquee gap-5 px-4 hover:[animation-play-state:paused]">
            {[...reviews, ...reviews].map((r, i) => (
              <div
                key={i}
                aria-hidden={i >= reviews.length ? 'true' : undefined}
                className="w-80 shrink-0 rounded-3xl border border-slate-200/80 bg-slate-50/80 p-6 shadow-sm dark:border-slate-800 dark:bg-slate-800/60 sm:w-96"
              >
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary text-xs font-semibold text-white">
                    {r.name
                      ?.split(' ')
                      .map((w) => w[0])
                      .join('')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {r.name}
                    </p>
                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      <MapPin className="me-1 inline h-3 w-3 align-[-1px]" aria-hidden="true" />{r.city}{r.verified && (<> • <span className="font-semibold text-emerald-700 dark:text-emerald-400">{language === 'ar' ? 'عميل موثق' : 'Verified'}</span></>)}
                    </p>
                  </div>
                  <div className="flex gap-0.5 text-amber-400" aria-label={`${r.rating || 5} / 5`}>
                    {Array.from({ length: r.rating || 5 }).map((_, n) => (
                      <Star key={n} className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    ))}
                  </div>
                </div>
                <p className="line-clamp-3 text-xs sm:text-sm font-medium leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{r.text}&rdquo;
                </p>
                {r.verified && r.timeAgo && (
                  <p className="mt-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {r.timeAgo}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 9. SERVICE AREAS (mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10 scroll-reveal">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700 mb-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>{language === 'ar' ? 'فنيون متواجدون الآن بالقرب منك' : 'Technicians Available Now'}</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-white">
            {t.serviceAreas}
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            {language === 'ar' ? 'نغطي أحياء جدة ومكة المكرمة بفنيين متنقلين مجهزين بالكامل' : 'Fast mobile technician coverage across Jeddah & Makkah'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Jeddah */}
          <div className="scroll-reveal-left delay-100 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white"><Link href={pathForLang('/areas/jeddah', language)} className="hover:text-primary transition-colors">{t.cityJeddah}</Link></h3>
                </div>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{language === 'ar' ? 'تغطية شاملة لكافة الأحياء' : 'Full city coverage'}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {JEDDAH_AREAS.map((area, idx) => (
                <Link key={idx} href={areaHref('jeddah', area, language)} className={AREA_CHIP_CLASS}>
                  {areaLabel(area, language)}
                </Link>
              ))}
            </div>
          </div>

          {/* Makkah */}
          <div className="scroll-reveal-right delay-200 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3 mb-5">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white"><Link href={pathForLang('/areas/makkah', language)} className="hover:text-primary transition-colors">{t.cityMakkah}</Link></h3>
                </div>
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">{language === 'ar' ? 'خدمة سريعة في كافة المناطق' : 'Rapid dispatch across all zones'}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {MAKKAH_AREAS.map((area, idx) => (
                <Link key={idx} href={areaHref('makkah', area, language)} className={AREA_CHIP_CLASS}>
                  {areaLabel(area, language)}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-6 text-center">
          <Link
            href={pathForLang('/areas', language)}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary hover:underline dark:text-blue-400"
          >
            {language === 'ar' ? 'جميع المناطق والأحياء التي نخدمها' : 'All areas and districts we serve'}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        </div>
      </section>

      {/* ═══ 10. FREQUENTLY ASKED QUESTIONS (FAQS - mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8) ═══ */}
      <section className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-8 py-16 border-t border-slate-200/80 dark:border-slate-800">
        <div className="text-center mb-10 scroll-reveal">
          <span className="text-xs font-semibold uppercase text-blue-700 dark:text-blue-300">{language === 'ar' ? 'الأسئلة الشائعة' : 'FAQs'}</span>
          <h2 className="mt-1 text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
            {language === 'ar' ? 'الأسئلة الأكثر تكراراً' : 'Frequently Asked Questions'}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {HOME_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            const staggerDelay = idx % 2 === 0 ? 'delay-100' : 'delay-200';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setOpenFaq(isOpen ? null : idx)}
                className={`scroll-reveal ${staggerDelay} rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 text-start transition-all hover:shadow-md cursor-pointer w-full`}
              >
                <div className="flex items-center gap-3">
                  <HelpCircle className="h-5 w-5 text-primary shrink-0" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white flex-1">
                    {language === 'ar' ? faq.qAr : faq.qEn}
                  </h3>
                  <ChevronDown className={`h-4 w-4 text-slate-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
                </div>
                <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-40 mt-3 opacity-100' : 'max-h-0 opacity-0'}`}>
                  <p className="text-xs sm:text-sm font-medium leading-relaxed text-slate-600 dark:text-slate-300 ps-8">
                    {language === 'ar' ? faq.aAr : faq.aEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trust Footer line */}
      <div className="scroll-reveal-fade flex items-center justify-center gap-2 pb-24 sm:pb-10">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
          {t.trustedFooter}
        </p>
      </div>
    </div>
  );
}
