import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '@/hooks/language-context';

function getFallbackUtcOffset(date: Date): string {
  const offsetMinutes = -date.getTimezoneOffset();
  if (offsetMinutes === 0) return 'UTC';
  const sign = offsetMinutes > 0 ? '+' : '-';
  const absMinutes = Math.abs(offsetMinutes);
  const hours = Math.floor(absMinutes / 60);
  const minutes = absMinutes % 60;
  return minutes > 0
    ? `UTC${sign}${hours}:${String(minutes).padStart(2, '0')}`
    : `UTC${sign}${hours}`;
}

export function RealtimeClock() {
  const { locale, t } = useLanguage();
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    const scheduleTick = () => {
      const delay = 1000 - (Date.now() % 1000);
      timeoutId = setTimeout(() => {
        setNow(new Date());
        if (!document.hidden) {
          scheduleTick();
        }
      }, delay);
    };

    const handleVisibilityChange = () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
        timeoutId = undefined;
      }
      if (!document.hidden) {
        setNow(new Date());
        scheduleTick();
      }
    };

    if (!document.hidden) {
      scheduleTick();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const intlLocale = locale === 'en' ? 'en-US' : 'id-ID';

  const dateFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(intlLocale, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    [intlLocale],
  );

  const tzFormatter = useMemo(
    () =>
      new Intl.DateTimeFormat(intlLocale, {
        timeZoneName: 'short',
      }),
    [intlLocale],
  );

  const dateLabel = dateFormatter.format(now);
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  const tzLabel =
    tzFormatter.formatToParts(now).find((part) => part.type === 'timeZoneName')?.value ||
    getFallbackUtcOffset(now);

  return (
    <div
      role="group"
      aria-label={t('home.localTimeLabel')}
      className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 rounded-full border border-[#E7E5E0] bg-white/85 px-3 py-1 text-[11px] leading-tight shadow-[0_1px_2px_rgba(24,24,27,0.03)] backdrop-blur-[2px] dark:border-white/[0.08] dark:bg-[#131317]/90 dark:shadow-none sm:px-3.5 sm:text-xs"
    >
      <span className="relative flex h-1.5 w-1.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/50 motion-reduce:hidden dark:bg-emerald-400/45" />
        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-600 dark:bg-emerald-400" />
      </span>

      <time
        dateTime={now.toISOString()}
        className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 tabular-nums"
      >
        <span className="text-[#6B6860] dark:text-[#A1A1AA]">{dateLabel}</span>
        <span
          aria-hidden="true"
          className="h-2.5 w-px shrink-0 bg-[#DFDCD5] dark:bg-white/[0.12]"
        />
        <span className="sr-only"> · </span>
        <span className="inline-flex items-baseline gap-1 font-medium tracking-[0.02em] text-[#18181B] dark:text-[#F4F4F5]">
          <span>
            {hours}:{minutes}
            <span className="text-[#6B6860] dark:text-[#A1A1AA]">:{seconds}</span>
          </span>
          <span className="text-[10px] font-medium tracking-[0.08em] uppercase text-[#8C8880] dark:text-[#71717A]">
            {tzLabel}
          </span>
        </span>
      </time>
    </div>
  );
}
