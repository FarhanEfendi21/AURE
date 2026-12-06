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
  size?: 'xs' | 'sm' | 'md' | 'lg';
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
          : size === 'lg'
            ? 'h-10 max-w-[200px]'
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

  const isDefaultAure = storeName.trim().toUpperCase() === 'AURE';

  if (isDefaultAure) {
    const svgHeightClass =
      size === 'xs'
        ? 'h-[15px]'
        : size === 'sm'
          ? 'h-5'
          : size === 'lg'
            ? 'h-8 sm:h-9'
            : 'h-6';

    return (
      <span
        translate="no"
        className={`inline-flex items-center text-[#111827] dark:text-[#F4F4F5] ${className}`}
      >
        <svg
          viewBox="0 0 206 48"
          fill="currentColor"
          fillRule="evenodd"
          aria-hidden="true"
          className={`${svgHeightClass} w-auto shrink-0 select-none`}
        >
          {/* A: crisp high-contrast serif with hairline crossbar */}
          <path d="M22.6 6h2.6l14.6 34.2q.7.3 3.7.3V42H30.8v-1.5q3 0 3.6-.3l-3.6-8.9h-16l-3.6 8.9q.6.3 3.3.3V42H4.5v-1.5q3 0 3.6-.3ZM22.9 12.2l-7.54 17.3h14.65Z" />
          {/* U: balanced asymmetric stems with circular bottom curve */}
          <path d="M53.5 6h13v1.4q-3.2.2-4 2.8v19c0 7 4.9 11 11.7 11s12-4 12-11v-19q-.6-2.6-3.5-2.8V6h9v1.4q-2.9.2-3.5 2.8v19c0 8.6-6.2 13.4-14.6 13.4-9 0-16.1-4.8-16.1-13.4v-19q-.8-2.6-4-2.8Z" />
          {/* R: poised serif bowl with sweeping forward tail */}
          <path d="M106.5 6h22c8.5 0 13.3 3.6 13.3 9 0 5.1-4.6 8.4-12.2 8.8 4.8 1 7.2 5.4 9.2 11 1.6 4.4 4 5.7 8.4 5.7V42H138c-2.8 0-4-2.8-5.6-7.2-1.8-5-4.4-10-8.9-10.8h-8v16.2q.7.3 4 .3V42h-13v-1.5q3.2 0 4-.3v-30q-.8-2.6-4-2.8ZM115.5 7.8v14.4h12.3c5.7 0 9-2.8 9-7.2s-3.3-7.2-9-7.2Z" />
          {/* E: bracketed editorial arms with optical base width */}
          <path d="M159.5 6h39l1 8h-1.7c-1.2-4.6-4-6.2-9.8-6.2h-19.5v15h16q3.7-.2 4.5-3.2h1.6v8.2H189q-.8-3-4.5-3.2h-16v15.6h21c6 0 8.9-1.6 10.1-6.8h1.8l-1 8.6h-40.9v-1.5q3.2 0 4-.3v-30q-.8-2.6-4-2.8Z" />
        </svg>
        <span className="sr-only">{storeName}</span>
      </span>
    );
  }

  const textSizeClass =
    size === 'xs'
      ? 'text-[15px] tracking-[0.08em]'
      : size === 'sm'
        ? 'text-xl tracking-[-0.01em]'
        : size === 'lg'
          ? 'text-3xl sm:text-4xl tracking-[-0.015em]'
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
