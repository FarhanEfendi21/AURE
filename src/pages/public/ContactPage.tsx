import { Link } from 'react-router-dom';
import { ArrowUpRight, LogIn, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { buildWhatsAppGeneralUrl } from '@/lib/formatters';

export function ContactPage() {
  const { locale, t } = useLanguage();
  const { session, isLoading: authLoading } = useAuth();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  useDocumentMeta({
    title: `${t('contact.title')} — ${store.store_name}`,
    description: t('contact.subtitle'),
    canonicalPath: '/contact',
  });

  const isAuthenticated = Boolean(session);
  const waUrl = isAuthenticated
    ? buildWhatsAppGeneralUrl(store.whatsapp_number, store.store_name, locale)
    : '';

  return (
    <div className="mx-auto max-w-xl px-4 py-12 sm:px-6 sm:py-16 space-y-10">
      <header className="space-y-2.5 text-center">
        <h1 className="font-display-serif text-3xl sm:text-4xl font-normal text-[#18181B] dark:text-[#F4F4F5]">
          {t('contact.title')}
        </h1>
        <p className="text-sm text-[#6B6B73] dark:text-[#A1A1AA]">{t('contact.subtitle')}</p>
      </header>

      <div className="divide-y divide-[#EAE8E3] rounded-[14px] border border-[#EAE8E3] bg-white dark:divide-white/[0.08] dark:border-white/[0.08] dark:bg-[#141418]">
        {/* WhatsApp */}
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <MessageCircle
              className="h-4 w-4 shrink-0 text-[#15803D] dark:text-emerald-400"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <span className="block text-sm font-medium text-[#18181B] dark:text-[#F4F4F5]">
                {t('contact.waTitle')}
              </span>
              {!authLoading && !isAuthenticated && (
                <span className="block text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
                  {t('contact.waLoginNote')}
                </span>
              )}
            </div>
          </div>
          {authLoading ? (
            <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">…</span>
          ) : !isAuthenticated ? (
            <Link
              to="/login?redirect=%2Fcontact"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#18181B] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#27272A] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              <LogIn className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
              <span>{t('contact.waLoginCta')}</span>
            </Link>
          ) : waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[8px] bg-[#15803D] px-3.5 text-xs font-medium text-white transition-colors hover:bg-[#166534]"
            >
              <span>{t('contact.waCta')}</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.6} aria-hidden="true" />
            </a>
          ) : (
            <span className="text-xs text-[#71717A] dark:text-[#A1A1AA]">
              {t('contact.waMissing')}
            </span>
          )}
        </div>

        {/* Instagram */}
        {store.instagram_url && (
          <a
            href={store.instagram_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-4 px-5 py-4 text-sm transition-colors hover:bg-[#FAF9F7] dark:hover:bg-white/[0.03]"
          >
            <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">Instagram</span>
            <ArrowUpRight
              className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </a>
        )}

        {/* TikTok */}
        {store.tiktok_url && (
          <a
            href={store.tiktok_url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-4 px-5 py-4 text-sm transition-colors hover:bg-[#FAF9F7] dark:hover:bg-white/[0.03]"
          >
            <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">TikTok</span>
            <ArrowUpRight
              className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
              strokeWidth={1.5}
              aria-hidden="true"
            />
          </a>
        )}

        {/* Email */}
        {store.contact_email && (
          <a
            href={`mailto:${store.contact_email}`}
            className="flex items-center justify-between gap-4 px-5 py-4 text-sm transition-colors hover:bg-[#FAF9F7] dark:hover:bg-white/[0.03]"
          >
            <span className="inline-flex items-center gap-3 font-medium text-[#18181B] dark:text-[#F4F4F5]">
              <Mail
                className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>{t('contact.emailTitle')}</span>
            </span>
            <span className="truncate text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
              {store.contact_email}
            </span>
          </a>
        )}

        {/* Location */}
        {store.location_label && (
          <div className="flex items-center justify-between gap-4 px-5 py-4 text-sm">
            <span className="inline-flex items-center gap-3 font-medium text-[#18181B] dark:text-[#F4F4F5]">
              <MapPin
                className="h-4 w-4 text-[#71717A] dark:text-[#A1A1AA]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              <span>{t('contact.locationTitle')}</span>
            </span>
            <span className="truncate text-xs text-[#6B6B73] dark:text-[#A1A1AA]">
              {store.location_label}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
