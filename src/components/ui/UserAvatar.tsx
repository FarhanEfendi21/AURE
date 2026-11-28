import { useEffect, useState } from 'react';
import { User } from 'lucide-react';

const avatarCache = new Map<string, string>();

interface UserAvatarProps {
  seed: string;
  name?: string;
  alt?: string;
  textSizeClass?: string;
  iconSizeClass?: string;
  className?: string;
}

export function UserAvatar({
  seed,
  name = '',
  alt = '',
  textSizeClass = 'text-xl',
  iconSizeClass = 'h-5 w-5',
  className = '',
}: UserAvatarProps) {
  const normalizedSeed = seed.trim() || 'aure-member';
  const [dataUri, setDataUri] = useState<string | null>(
    () => avatarCache.get(normalizedSeed) ?? null,
  );

  useEffect(() => {
    const cached = avatarCache.get(normalizedSeed);
    if (cached) {
      setDataUri(cached);
      return;
    }

    let active = true;
    void import('@/lib/avatar-generator')
      .then(({ buildNotionistsAvatarDataUri }) => {
        const uri = buildNotionistsAvatarDataUri(normalizedSeed);
        avatarCache.set(normalizedSeed, uri);
        if (active) {
          setDataUri(uri);
        }
      })
      .catch(() => {
        // Keep monogram fallback if chunk fails to load
      });

    return () => {
      active = false;
    };
  }, [normalizedSeed]);

  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <span
      className={`inline-flex h-full w-full items-center justify-center overflow-hidden bg-[#F3F1EC] text-[#18181B] dark:bg-[#1A1A21] dark:text-[#F4F4F5] ${className}`}
    >
      {dataUri ? (
        <img
          src={dataUri}
          alt={alt}
          draggable={false}
          className="h-full w-full object-cover select-none"
        />
      ) : initial ? (
        <span className={`font-display-serif font-normal ${textSizeClass}`} aria-hidden="true">
          {initial}
        </span>
      ) : (
        <User className={iconSizeClass} strokeWidth={1.5} aria-hidden="true" />
      )}
    </span>
  );
}
