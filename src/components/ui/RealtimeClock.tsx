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
      className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-0.5 leading-tight"
    >
      <time
        dateTime={now.toISOString()}
        className="inline-flex flex-wrap items-baseline justify-center gap-x-2 gap-y-0.5 tabular-nums"
      >
        <span className="font-display-serif text-xs sm:text-[13px] font-normal tracking-[0.015em] text-[#7A7770] dark:text-[#8E8E98]">
          {dateLabel}
        </span>
        <span aria-hidden="true" className="text-xs text-[#C8C4BC] dark:text-white/25">
          ·
        </span>
        <span className="sr-only"> · </span>
        <span className="inline-flex items-baseline gap-1.5">
          <span className="font-display-serif text-xs sm:text-[13px] font-normal tracking-[0.04em] text-[#27272A] dark:text-[#E4E4E7]">
            {hours}:{minutes}
            <span className="text-[#8A8780] dark:text-[#71717A]">:{seconds}</span>
          </span>
          <span className="text-[10px] font-normal tracking-[0.14em] uppercase text-[#9A968E] dark:text-[#71717A]">
            {tzLabel}
          </span>
        </span>
      </time>
    </div>
  );
}
