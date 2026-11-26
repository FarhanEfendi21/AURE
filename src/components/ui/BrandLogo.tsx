import { useTheme } from '@/hooks/theme-context';

// Auto-discovers user-supplied logos placed inside src/assets/logo/ (zero 404 when empty)
const logoAssets = import.meta.glob<string>(
  '/src/assets/logo/logo{,-dark}.{svg,png,webp,jpg,jpeg}',
  { eager: true, import: 'default' },
);

const LIGHT_CANDIDATES = [
  '/src/assets/logo/logo.svg',
  '/src/assets/logo/logo.png',
  '/src/assets/logo/logo.webp',
  '/src/assets/logo/logo.jpg',
  '/src/assets/logo/logo.jpeg',
];

const DARK_CANDIDATES = [
  '/src/assets/logo/logo-dark.svg',
  '/src/assets/logo/logo-dark.png',
  '/src/assets/logo/logo-dark.webp',
  '/src/assets/logo/logo-dark.jpg',
  '/src/assets/logo/logo-dark.jpeg',
];

function findFirstAsset(candidates: string[]): string | null {
  for (const key of candidates) {
    if (logoAssets[key]) return logoAssets[key];
  }
  return null;
}

interface BrandLogoProps {
  storeName: string;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}

export function BrandLogo({ storeName, size = 'md', className = '' }: BrandLogoProps) {
  const { isDark } = useTheme();
  const lightSrc = findFirstAsset(LIGHT_CANDIDATES);
  const darkSrc = findFirstAsset(DARK_CANDIDATES);
  const activeSrc = isDark ? (darkSrc ?? lightSrc) : (lightSrc ?? darkSrc);

  if (activeSrc) {
    const imgSizeClass =
      size === 'xs'
        ? 'h-6 max-w-[60px]'
        : size === 'sm'
          ? 'h-7 max-w-[140px]'
          : 'h-8 max-w-[160px]';
    return (
      <img
        src={activeSrc}
        alt={storeName}
        width={128}
        height={32}
        className={`${imgSizeClass} w-auto object-contain ${className}`}
      />
    );
  }

  const textSizeClass =
    size === 'xs'
      ? 'text-[15px] tracking-[0.08em]'
      : size === 'sm'
        ? 'text-xl tracking-[-0.01em]'
        : 'text-2xl tracking-[-0.01em]';

  return (
    <span
      translate="no"
      className={`font-display-serif font-medium text-[#111827] dark:text-[#F4F4F5] ${textSizeClass} ${className}`}
    >
      {storeName}
    </span>
  );
}
