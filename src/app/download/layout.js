import { getRequestLang, ogLocale, OG_IMAGE } from '../../lib/seo';
import { langAlternates, absoluteUrl } from '../../lib/lang';

const META = {
  ar: {
    title: 'حمّل تطبيق أحمد للتبريد | أندرويد',
    description: 'حمّل تطبيق ورشة أحمد للتبريد لهواتف أندرويد: احجز صيانة المكيفات والثلاجات والغسالات في جدة ومكة بسهولة.',
  },
  en: {
    title: 'Download the Ahmed Cooling app | Android',
    description: 'Download the Ahmed Cooling Workshop app for Android: book AC, fridge and washing machine service in Jeddah and Makkah.',
  },
};

export async function generateMetadata() {
  const lang = await getRequestLang();
  const m = META[lang];
  return {
    title: { absolute: m.title },
    description: m.description,
    alternates: langAlternates('/download', lang),
    openGraph: {
      title: m.title,
      description: m.description,
      url: absoluteUrl('/download', lang),
      locale: ogLocale(lang),
      type: 'website',
      siteName: 'Ahmed Cooling Workshop - ورشة أحمد للتبريد',
      images: [OG_IMAGE[lang]],
    },
  };
}

export default function DownloadLayout({ children }) {
  return children;
}
