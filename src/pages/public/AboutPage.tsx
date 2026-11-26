import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { getConditionDescription, getConditionLabel } from '@/lib/formatters';

export function AboutPage() {
  const { locale, t } = useLanguage();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  useDocumentMeta({
    title: `${t('nav.about')} — ${store.store_name}`,
    description: `${store.store_name} — CURATED PRELOVED GOODS`,
    canonicalPath: '/about',
  });

  const steps = [t('about.step1'), t('about.step2'), t('about.step3')];

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16 space-y-12">
      <header className="space-y-2 text-center">
        <h1 className="font-display-serif text-3xl sm:text-4xl font-normal tracking-tight text-[#18181B] dark:text-[#F4F4F5]">
          {store.store_name}
        </h1>
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-[#71717A] dark:text-[#A1A1AA]">
          CURATED PRELOVED GOODS
        </p>
      </header>

      <section className="space-y-4">
        <h2 className="font-display-serif text-xl font-normal text-[#18181B] dark:text-[#F4F4F5]">
          {t('about.conditionGuideTitle')}
        </h2>
        <div className="divide-y divide-[#EAE8E3] rounded-[12px] border border-[#EAE8E3] bg-white dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-[#141418]">
          {(['like_new', 'good', 'fair'] as const).map((key) => (
            <div key={key} className="px-5 py-4 sm:grid sm:grid-cols-3 sm:gap-4">
              <h3 className="text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {getConditionLabel(key, locale)}
              </h3>
              <p className="mt-1 sm:mt-0 sm:col-span-2 text-sm text-[#6B6B73] dark:text-[#A1A1AA]">
                {getConditionDescription(key, locale)}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display-serif text-xl font-normal text-[#18181B] dark:text-[#F4F4F5]">
          {t('about.howToShop')}
        </h2>
        <ol className="divide-y divide-[#EAE8E3] border-y border-[#EAE8E3] dark:divide-white/[0.08] dark:border-white/[0.08]">
          {steps.map((text, idx) => (
            <li key={idx} className="flex items-baseline gap-4 py-3.5 text-sm">
              <span className="text-xs font-medium text-[#9C9A94] dark:text-[#71717A] tabular-nums">
                0{idx + 1}
              </span>
              <span className="text-[#374151] dark:text-[#D4D4D8]">{text}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="flex flex-col items-center gap-4 pt-2 text-center">
        <p className="max-w-md text-xs leading-relaxed text-[#71717A] dark:text-[#A1A1AA]">
          {t('about.policyNote')}
        </p>
        <Link
          to="/products"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#18181B] underline decoration-[#D4D1C9] underline-offset-4 transition-colors hover:decoration-[#18181B] dark:text-[#F4F4F5] dark:decoration-white/25 dark:hover:decoration-[#F4F4F5]"
        >
          <span>{t('about.startBrowsing')}</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}
