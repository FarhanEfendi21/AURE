import {
  useEffect,
  useMemo,
  useRef,
  type MouseEvent,
  type PointerEvent,
} from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Moon, Sun } from 'lucide-react';
import { useAuth } from '@/features/auth/auth-context';
import { useDocumentMeta } from '@/hooks/useDocumentMeta';
import { useLanguage } from '@/hooks/language-context';
import { useTheme } from '@/hooks/theme-context';
import { usePublicProducts, useStoreSettings } from '@/hooks/useStoreData';
import { DEFAULT_STORE_SETTINGS } from '@/services/store-settings.service';
import { formatRupiah, getCoverProductImage } from '@/lib/formatters';
import { getPublicImageUrl } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { LanguageSwitch } from '@/components/ui/LanguageSwitch';

const STORE_SLOGAN = 'CURATED PRELOVED GOODS';
const DECK_CARD_COUNT = 12;
const HERO_CARD_COUNT = 6;

const FALLBACK_TONES = [
  { bg: '#F2EDE6', accent: '#D8C7B6', ink: '#2B2825', label: 'LINEN' },
  { bg: '#EAE6DF', accent: '#C6BEB3', ink: '#252427', label: 'TAILORED' },
  { bg: '#F4ECE4', accent: '#DDAD95', ink: '#2B2623', label: 'OUTERWEAR' },
  { bg: '#E7E4E8', accent: '#B6B1C2', ink: '#23222A', label: 'ARCHIVE' },
  { bg: '#EFECE6', accent: '#CFC5B7', ink: '#292724', label: 'SILK' },
  { bg: '#E5E7E6', accent: '#A6B1B0', ink: '#1E2426', label: 'DENIM' },
  { bg: '#F1E8E4', accent: '#C9A8A2', ink: '#2B2324', label: 'KNITWEAR' },
  { bg: '#EBE8E1', accent: '#BFB8AA', ink: '#262420', label: 'ESSENTIAL' },
  { bg: '#ECEAE6', accent: '#C5D5DF', ink: '#222830', label: 'ATELIER' },
  { bg: '#F2EAE3', accent: '#EFCEBE', ink: '#2B2522', label: 'CURATED' },
  { bg: '#E9E7E2', accent: '#D6CFC7', ink: '#252422', label: 'VINTAGE' },
  { bg: '#EFEBE6', accent: '#E7D8C9', ink: '#282521', label: 'CAPSULE' },
];

// 6 minimalist AURE fashion pixel icons (9x9 grid) for the signature Hero icon-to-headline morph
const PIXEL_ICONS: readonly string[][] = [
  // Hanger
  [
    '....k....',
    '...k.k...',
    '....k....',
    '...kkk...',
    '..ksssk..',
    '.ksssssk.',
    'kkkkkkkkk',
    '.........',
    '.........',
  ],
  // Tee silhouette
  [
    '..kk.kk..',
    '.kkssskk.',
    'kkkssskkk',
    'k.ksssk.k',
    '..ksssk..',
    '..ksssk..',
    '..ksssk..',
    '..kkkkk..',
    '.........',
  ],
  // Tailored outerwear
  [
    '..kk.kk..',
    '.kkbwskk.',
    'kkbwwwskk',
    'k.kbwsk.k',
    'k.kbwsk.k',
    '..kbwsk..',
    '..kbwsk..',
    '..kk.kk..',
    '.........',
  ],
  // Archive garment tag
  [
    '...kkk...',
    '..klllk..',
    '.klkwklk.',
    '.klllllk.',
    '.klssslk.',
    '.klllllk.',
    '.klssslk.',
    '.kkkkkkk.',
    '.........',
  ],
  // Folded linen piece
  [
    '.........',
    '.kkkkkkk.',
    'kbbbbbbbk',
    'kbwwwwwbk',
    'kbbbbbbbk',
    'ksssssssk',
    'ksssssssk',
    '.kkkkkkk.',
    '.........',
  ],
  // Atelier sparkle
  [
    '....s....',
    '.s..k..s.',
    '...ksk...',
    '..ksssk..',
    'sksssssks',
    '..ksssk..',
    '...ksk...',
    '.s..k..s.',
    '....s....',
  ],
];

// Reference-inspired scatter coordinates (edges clear the center editorial statement)
const SCATTER_DESKTOP: readonly [number, number, number][] = [
  [0.07, 0.44, -18],
  [0.19, 0.85, -11],
  [0.81, 0.84, 13],
  [0.37, 1.03, -7],
  [0.93, 0.41, 16],
  [0.63, 1.03, 9],
  [0.96, 0.16, 22],
  [0.04, 0.16, -24],
  [0.86, 0.86, 11],
  [0.2, 1.09, -8],
  [0.5, 1.14, 4],
  [0.8, 1.14, 10],
];

const SCATTER_MOBILE: readonly [number, number, number][] = [
  [0.06, 0.63, -18],
  [0.48, 0.69, 10],
  [0.94, 0.63, 16],
  [0.2, 0.92, -13],
  [0.76, 0.94, 10],
  [0.5, 1.24, 0],
];

// Center-outward hero card entrance order & timings (snappy ~1s settle)
const HERO_CARD_ORDER = [2, 3, 1, 4, 0, 5] as const;
const HERO_CARD_START = [0.22, 0.28, 0.34, 0.4, 0.46, 0.52] as const;

// Smooth swooping flight path for the AURE folded-tag emblem landing on icon #0
const EMBLEM_PATH: readonly [number, number | null, number | null][] = [
  [0.12, -4, 68],
  [0.24, 6, 65],
  [0.36, 16, 56],
  [0.48, 26, 44],
  [0.58, 30, 46],
  [0.66, 24, 43],
  [0.76, null, null],
];

type Pose = [number, number, number, number, number]; // [x, y, rotDeg, scale, opacity]

interface LandingCardData {
  id: string;
  slug?: string;
  image: string;
  name?: string;
  price?: string;
}

interface ManifestoItem {
  id: string;
  kind: 'word' | 'sticker' | 'medallion' | 'spark';
  text?: string;
  muted?: boolean;
  noTranslate?: boolean;
  italic?: boolean;
  bg?: string;
  rot?: number;
  medallion?: 'hanger' | 'label' | 'button';
}

function buildEditorialFallbackSvg(index: number, isDark: boolean): string {
  const tone = FALLBACK_TONES[index % FALLBACK_TONES.length];
  const bg = isDark ? '%2317171E' : encodeURIComponent(tone.bg);
  const frame = isDark ? 'rgba(255,255,255,0.1)' : 'rgba(24,24,27,0.09)';
  const accent = isDark ? '%23262630' : encodeURIComponent(tone.accent);
  const ink = isDark ? '%23E4E4E7' : encodeURIComponent(tone.ink);
  const muted = isDark ? '%2371717A' : '%238C8880';
  const num = String(index + 1).padStart(2, '0');
  return `data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='600' viewBox='0 0 480 600'%3E%3Crect width='480' height='600' fill='${bg}'/%3E%3Crect x='22' y='22' width='436' height='556' rx='14' fill='none' stroke='${frame}' stroke-width='1.5'/%3E%3Ccircle cx='240' cy='260' r='92' fill='${accent}' fill-opacity='0.34'/%3E%3Cpath d='M240 194c10 0 18 7 18 16 0 7-5 13-11 15l-7 3v12l70 40c6 4 4 13-3 13H173c-7 0-9-9-3-13l70-40v-18' fill='none' stroke='${ink}' stroke-width='2.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ctext x='240' y='68' text-anchor='middle' font-family='sans-serif' font-size='12' letter-spacing='4' fill='${muted}'%3EARCHIVE ${num}%3C/text%3E%3Ctext x='240' y='442' text-anchor='middle' font-family='Georgia,serif' font-size='32' letter-spacing='7' fill='${ink}'%3EAURE%3C/text%3E%3Ctext x='240' y='476' text-anchor='middle' font-family='sans-serif' font-size='11' letter-spacing='4' fill='${muted}'%3E${tone.label}%3C/text%3E%3C/svg%3E`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function inv(a: number, b: number, v: number): number {
  if (b === a) return v >= b ? 1 : 0;
  return clamp((v - a) / (b - a), 0, 1);
}

function eOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function eInOut(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function eBack(t: number): number {
  const c = 1.15;
  const c3 = c + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
}

function eGlide(t: number): number {
  let x = t;
  let a = 0;
  let b = 1;
  for (let i = 0; i < 16; i += 1) {
    x = (a + b) / 2;
    const bx = 3 * (1 - x) * (1 - x) * x * 0.25 + 3 * (1 - x) * x * x * 0.2 + x * x * x;
    if (bx < t) a = x;
    else b = x;
  }
  return 3 * (1 - x) * (1 - x) * x * 0.75 + 3 * (1 - x) * x * x + x * x * x;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

function mixPose(a: Pose, b: Pose, t: number): Pose {
  return [
    lerp(a[0], b[0], t),
    lerp(a[1], b[1], t),
    lerp(a[2], b[2], t),
    lerp(a[3], b[3], t),
    lerp(a[4], b[4], t),
  ];
}

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;
}

function PixelFashionIcon({ matrix, isDark }: { matrix: readonly string[]; isDark: boolean }) {
  const palette: Record<string, string> = {
    k: isDark ? '#F4F4F5' : '#18181B',
    w: isDark ? '#141418' : '#FAF9F7',
    s: '#DDAD95',
    b: '#A8BFCE',
    l: '#D6CFC7',
  };
  return (
    <svg viewBox="0 0 9 9" className="block h-full w-full" style={{ shapeRendering: 'crispEdges' }} aria-hidden="true">
      {matrix.map((row, y) =>
        [...row].map((cell, x) =>
          palette[cell] ? (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1.02"
              height="1.02"
              fill={palette[cell]}
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

function FlyingSwallowEmblem() {
  return (
    <svg viewBox="0 0 48 48" className="h-full w-full drop-shadow-[0_6px_12px_rgba(24,24,27,0.18)]" aria-hidden="true">
      <path
        d="M5 24 L42 10 L30 24 L42 38 Z"
        fill="#DDAD95"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M42 10 L18 24 L30 24" fill="#EFEAE2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="15" cy="24" r="2" fill="currentColor" />
    </svg>
  );
}

function SparkleIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="block h-full w-full text-[#B88468] animate-sparkle-drift motion-reduce:animate-none dark:text-[#F4E3D3]"
      aria-hidden="true"
    >
      <path
        d="M10 0c.8 5.6 3.6 8.6 10 10-6.4 1.4-9.2 4.4-10 10-.8-5.6-3.6-8.6-10-10 6.4-1.4 9.2-4.4 10-10z"
        fill="currentColor"
      />
    </svg>
  );
}

function AtelierMedallion({ variant }: { variant: 'hanger' | 'label' | 'button' }) {
  if (variant === 'hanger') {
    return (
      <svg viewBox="0 0 48 48" className="block h-full w-full drop-shadow-[0_6px_14px_rgba(24,24,27,0.14)] dark:drop-shadow-[0_8px_18px_rgba(0,0,0,0.4)]" aria-hidden="true">
        <circle cx="24" cy="24" r="22" fill="#EFEAE2" stroke="#DDAD95" strokeWidth="1.6" />
        <path
          d="M24 14.5c2 0 3.4 1.3 3.4 3 0 1.4-1 2.4-2.2 2.8l-1.2.6V23l12.5 7.4c1.1.7.7 2.4-.6 2.4H12.1c-1.3 0-1.7-1.7-.6-2.4L24 23v-2.1"
          fill="none"
          stroke="#18181B"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (variant === 'label') {
    return (
      <svg viewBox="0 0 60 36" className="block h-full w-full drop-shadow-[0_6px_14px_rgba(24,24,27,0.14)] dark:drop-shadow-[0_8px_18px_rgba(0,0,0,0.4)]" aria-hidden="true">
        <rect x="2" y="2" width="56" height="32" rx="7" fill="#E7D8C9" stroke="#18181B" strokeWidth="1.5" />
        <rect x="6" y="6" width="48" height="24" rx="4" fill="none" stroke="#18181B" strokeOpacity="0.28" strokeDasharray="3 2.5" strokeWidth="1.2" />
        <text x="30" y="22" textAnchor="middle" fontFamily="Georgia,serif" fontSize="11" letterSpacing="2.4" fill="#18181B">
          AURE
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" className="block h-full w-full drop-shadow-[0_6px_14px_rgba(24,24,27,0.14)] dark:drop-shadow-[0_8px_18px_rgba(0,0,0,0.4)]" aria-hidden="true">
      <circle cx="22" cy="22" r="20" fill="#D6CFC7" stroke="#18181B" strokeOpacity="0.18" strokeWidth="1.5" />
      <circle cx="22" cy="22" r="14" fill="none" stroke="#18181B" strokeOpacity="0.28" strokeWidth="1.3" />
      <circle cx="17.5" cy="17.5" r="2.1" fill="#18181B" />
      <circle cx="26.5" cy="17.5" r="2.1" fill="#18181B" />
      <circle cx="17.5" cy="26.5" r="2.1" fill="#18181B" />
      <circle cx="26.5" cy="26.5" r="2.1" fill="#18181B" />
    </svg>
  );
}

export function LandingPage() {
  const { locale, t } = useLanguage();
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const { data: settings } = useStoreSettings();
  const store = settings ?? DEFAULT_STORE_SETTINGS;

  useDocumentMeta({
    title: `${store.store_name} — ${STORE_SLOGAN}`,
    description: store.short_description,
    canonicalPath: '/',
  });

  const { data: productsData } = usePublicProducts({
    includeSold: store.show_sold_products,
    pageSize: DECK_CARD_COUNT,
    sort: 'newest',
  });

  const deckCards = useMemo<LandingCardData[]>(() => {
    const liveItems = (productsData?.items ?? [])
      .map((product) => {
        const cover = getCoverProductImage(product.product_images);
        const image = cover ? getPublicImageUrl(cover.storage_path) : '';
        if (!image) return null;
        return {
          id: product.id,
          slug: product.slug,
          image,
          name: product.name,
          price: formatRupiah(product.price),
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    // Place 1st & 2nd live pieces squarely in the center of the 6-card hero fan (slots 2 & 3)
    const slots: LandingCardData[] = Array.from({ length: DECK_CARD_COUNT }, (_, idx) => ({
      id: `archive-${idx + 1}`,
      image: buildEditorialFallbackSvg(idx, isDark),
    }));

    const slotPriority = [2, 3, 1, 4, 0, 5, 6, 7, 8, 9, 10, 11];
    liveItems.forEach((item, idx) => {
      if (idx < slotPriority.length) {
        slots[slotPriority[idx]] = item;
      }
    });

    return slots;
  }, [productsData?.items, isDark]);

  const specimenItem = useMemo(() => {
    const firstLive = deckCards.find((card) => Boolean(card.name));
    return {
      isLive: Boolean(firstLive),
      image: firstLive?.image ?? buildEditorialFallbackSvg(2, isDark),
      title: firstLive?.name ?? t('landing.specimenFallbackTitle'),
      subtitle: firstLive?.price ?? t('landing.specimenFallbackSub'),
      href: firstLive?.slug ? `/products/${firstLive.slug}` : '/products',
    };
  }, [deckCards, isDark, t]);

  const heroTitle = t('landing.heroTitle');
  const heroChars = useMemo(() => [...heroTitle], [heroTitle]);
  const lastWordStartIndex = useMemo(() => {
    const trimmed = heroTitle.trimEnd();
    const lastSpace = trimmed.lastIndexOf(' ');
    return lastSpace >= 0 ? lastSpace + 1 : -1;
  }, [heroTitle]);

  const manifestoIntroLine1 = useMemo(
    () => [
      { text: t('landing.mIntro1a'), muted: true },
      { text: t('landing.mIntro1b'), muted: false },
    ],
    [t],
  );

  const manifestoIntroLine2 = useMemo(
    () => [
      { text: t('landing.mIntro2a'), muted: false },
      { text: t('landing.mIntro2b'), muted: true },
    ],
    [t],
  );

  const manifestoRibbonItems = useMemo<ManifestoItem[]>(() => {
    const MUTED_WORDS = new Set([
      'Di',
      'setiap',
      'satu',
      'per',
      'dan',
      'menghadirkan',
      'yang',
      'siap',
      'langsung',
      'lewat',
      'At',
      'each',
      'of',
      'is',
      'and',
      'bringing',
      'that',
      'feels',
      'ready',
      'to',
      'directly',
      'via',
    ]);

    const pushClause = (list: ManifestoItem[], prefix: string, phrase: string) => {
      phrase
        .trim()
        .split(/\s+/)
        .forEach((word, idx) => {
          const clean = word.replace(/[.,—]/g, '');
          list.push({
            id: `${prefix}-${idx}`,
            kind: 'word',
            text: word,
            muted: MUTED_WORDS.has(clean),
            noTranslate: clean === 'AURE',
            italic: clean === 'WhatsApp',
          });
        });
    };

    const items: ManifestoItem[] = [];
    items.push({ id: 'med-1', kind: 'medallion', medallion: 'hanger', rot: -6 });
    items.push({ id: 'sp-1', kind: 'spark', rot: 0 });
    pushClause(items, 'mc1', t('landing.mClause1'));
    items.push({ id: 'st-1', kind: 'sticker', text: t('landing.mPill1'), bg: '#EFCEBE', rot: -3 });
    pushClause(items, 'mc2', t('landing.mClause2'));
    items.push({ id: 'st-2', kind: 'sticker', text: t('landing.mPill2'), bg: '#E7D8C9', rot: 2.5 });
    pushClause(items, 'mc3', t('landing.mClause3'));
    items.push({ id: 'st-3', kind: 'sticker', text: t('landing.mPill3'), bg: '#D6CFC7', rot: -2.5 });
    items.push({ id: 'med-2', kind: 'medallion', medallion: 'label', rot: 3 });
    items.push({ id: 'sp-2', kind: 'spark', rot: 0 });
    items.push({ id: 'med-3', kind: 'medallion', medallion: 'button', rot: -5 });
    pushClause(items, 'mc4', t('landing.mClause4'));
    items.push({ id: 'st-4', kind: 'sticker', text: t('landing.mPill4'), bg: '#C5D5DF', rot: 2.5 });
    pushClause(items, 'mc5', t('landing.mClause5'));
    return items;
  }, [t]);

  // Core DOM refs (zero React re-renders inside 60/120fps choreography loop)
  const rootRef = useRef<HTMLDivElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  const storyRef = useRef<HTMLElement | null>(null);
  const heroHeaderRef = useRef<HTMLElement | null>(null);
  const heroBlockRef = useRef<HTMLDivElement | null>(null);
  const heroHeadRef = useRef<HTMLDivElement | null>(null);
  const heroWordRef = useRef<HTMLDivElement | null>(null);
  const heroCharRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const heroIconRefs = useRef<(HTMLDivElement | null)[]>([]);
  const emblemRef = useRef<HTMLDivElement | null>(null);
  const heroSubRef = useRef<HTMLDivElement | null>(null);
  const scrollCueRef = useRef<HTMLDivElement | null>(null);

  const procRef = useRef<HTMLDivElement | null>(null);
  const procWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const procDescRef = useRef<HTMLParagraphElement | null>(null);
  const procCtaRef = useRef<HTMLDivElement | null>(null);

  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const portalRef = useRef<HTMLDivElement | null>(null);
  const portalPlateRef = useRef<HTMLDivElement | null>(null);
  const specimenRef = useRef<HTMLDivElement | null>(null);
  const specimenSheenRef = useRef<HTMLDivElement | null>(null);
  const skyWordRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const skyMetaRef = useRef<HTMLDivElement | null>(null);
  const skyMobileMetaRef = useRef<HTMLDivElement | null>(null);
  const blackoutRef = useRef<HTMLDivElement | null>(null);

  const manifestoRef = useRef<HTMLElement | null>(null);
  const manifestoTrackRef = useRef<HTMLDivElement | null>(null);
  const manifestoProgressRef = useRef<HTMLDivElement | null>(null);
  const manifestoRevealRefs = useRef<(HTMLElement | null)[]>([]);
  const manifestoRevealMetaRef = useRef<{ kind: 'word' | 'sticker'; rot: number }[]>([]);

  const heroPointerRef = useRef({ x: 0, y: 0 });
  const specimenPointerRef = useRef({ x: 0, y: 0, active: false });
  const introCompletedOnceRef = useRef(false);

      // Main Reference-Faithful 60/120fps Kinetic Choreography Engine (Native Passive Scroll + Liquid Inertia)
      useEffect(() => {
        const root = rootRef.current;
        if (!root) return;

        const RM = prefersReducedMotion();
        const skipIntroMorph = RM || introCompletedOnceRef.current;
        const t0 = performance.now();

        let targetY = window.scrollY;
        let sy = window.scrollY;
        let smoothHeroX = 0;
        let smoothHeroY = 0;
        let smoothSpecX = 0;
        let smoothSpecY = 0;

        let W = window.innerWidth || 1280;
        let Hh = window.innerHeight || 800;
        let mob = W < 820 && W < Hh * 1.1;
        let cw = 184;
        let icw = 38;
        let gap = 7.6;
        let fullW = 320;
        let headW = W;
        let heroHeadOffsetLeft = 0;
        let heroHeadCenterY = Hh * 0.28;
        let fanCenterY = Hh * 0.72;
        let procCardCenterY = Hh * 0.72;
        let charBounds: { l: number; r: number }[] = [];

        const nonSpaceCount = heroChars.filter((c) => c !== ' ').length;

        // Stateful per-card inertia buffer
        const cardPoses: (Pose | null)[] = Array.from({ length: DECK_CARD_COUNT }, () => null);
        let procShown = RM;
        let procT = 0;
        let skyShown = RM;
        let skyT = 0;
        let skyP = RM ? 1 : 0;
        let prevEmblem: [number, number] | null = null;

        // Manifesto horizontal ribbon kinetic reveal timers
        const manifestoTimes: number[] = Array.from(
          { length: manifestoRevealMetaRef.current.length },
          () => 0,
        );

        const applyResponsiveMetrics = () => {
          W = window.innerWidth || 1280;
          Hh = window.innerHeight || 800;
          mob = W < 820 && W < Hh * 1.1;

          const hfs = mob
            ? clamp(Math.min(W * 0.112, Hh * 0.068), 38, 50)
            : clamp(Math.min(W * 0.056, Hh * 0.092), 52, 76);
          const pfs = mob
            ? clamp(Math.min(W * 0.076, Hh * 0.044), 26, 34)
            : clamp(Math.min(W * 0.032, Hh * 0.052), 34, 44);
          const sfs = mob
            ? clamp(Math.min(W * 0.08, Hh * 0.046), 28, 36)
            : clamp(Math.min(W * 0.036, Hh * 0.06), 36, 48);
          const mfs = mob
            ? clamp(Math.min(W * 0.105, Hh * 0.07), 36, 48)
            : clamp(Math.min(W * 0.045, Hh * 0.082), 46, 62);

          root.style.setProperty('--lp-hfs', `${hfs}px`);
          root.style.setProperty('--lp-ic', `${hfs * 0.62}px`);
          root.style.setProperty('--lp-pfs', `${pfs}px`);
          root.style.setProperty('--lp-sfs', `${sfs}px`);
          root.style.setProperty('--lp-mfs', `${mfs}px`);

          icw = hfs * 0.62;
          gap = icw * 0.22;

          // Dynamically measure Hero stack & Process statement bounds so cards fit the exact golden gap
          const heroBlockEl = heroBlockRef.current;
          const heroHeadEl = heroHeadRef.current;
          const headerEl = heroHeaderRef.current;
          const heroBottomY =
            heroBlockEl && heroBlockEl.offsetHeight > 0
              ? heroBlockEl.offsetTop + heroBlockEl.offsetHeight
              : Hh * 0.48;

          if (heroHeadEl) {
            headW = heroHeadEl.clientWidth || W;
            if (headerEl) {
              const hr = headerEl.getBoundingClientRect();
              const hhr = heroHeadEl.getBoundingClientRect();
              heroHeadOffsetLeft = hhr.left - hr.left;
              heroHeadCenterY = hhr.top - hr.top + hhr.height * 0.5;
            } else {
              heroHeadOffsetLeft = heroHeadEl.offsetLeft;
              heroHeadCenterY = heroHeadEl.offsetTop + heroHeadEl.offsetHeight * 0.5;
            }
          }

          const fanTop = heroBottomY + (mob ? 18 : 24);
          const fanBottom = Hh - (mob ? 54 : 58);
          const fanBandH = Math.max(150, fanBottom - fanTop);
          fanCenterY = fanTop + fanBandH * 0.47;

          const procEl = procRef.current;
          const procBottomY =
            procEl && procEl.offsetHeight > 0
              ? procEl.offsetTop + procEl.offsetHeight
              : Hh * (mob ? 0.42 : 0.44);
          const procBandTop = procBottomY + (mob ? 20 : 28);
          const procBandBottom = Hh - (mob ? 24 : 30);
          const procBandH = Math.max(150, procBandBottom - procBandTop);
          procCardCenterY = procBandTop + procBandH * 0.5;

          // Size cards generously while strictly preventing top/bottom clipping on any screen ratio
          const maxCardH = Math.min(fanBandH - (mob ? 26 : 38), procBandH - 22);
          cw = mob
            ? clamp(Math.min(W * 0.37, maxCardH / 1.28), 114, 150)
            : clamp(Math.min((W / 1440) * 184, maxCardH / 1.28), 130, 184);

          root.style.setProperty('--lp-cw', `${cw}px`);

          // Measure hero character geometry cleanly inside heroHeadRef
          const wordEl = heroWordRef.current;
          if (wordEl) {
            heroCharRefs.current.forEach((c) => {
              if (c) c.style.transform = '';
            });
            const wr = wordEl.getBoundingClientRect();
            fullW = wr.width || 300;
            charBounds = heroChars.map((_, idx) => {
              const el = heroCharRefs.current[idx];
              if (!el) return { l: 0, r: 0 };
              const r = el.getBoundingClientRect();
              return { l: r.left - wr.left, r: r.right - wr.left };
            });
          }
        };

        const iconsLeft = (k: number) => {
          let c = 0;
          for (let i = 0; i < k; i += 1) {
            if (heroChars[i] !== ' ') c += 1;
          }
          return Math.ceil((PIXEL_ICONS.length * Math.max(0, nonSpaceCount - c)) / Math.max(1, nonSpaceCount));
        };

        const groupLayout = (k: number) => {
          const m = iconsLeft(k);
          const lw = k > 0 && charBounds[k - 1] ? charBounds[k - 1].r : 0;
          const iw = m > 0 ? m * icw + (m - 1) * gap : 0;
          const gw = lw + (k > 0 && m > 0 ? gap * 1.4 : 0) + iw;
          const start = (headW - gw) / 2;
          const icx: number[] = [];
          for (let j = 0; j < m; j += 1) {
            icx.push(start + lw + (k > 0 && m > 0 ? gap * 1.4 : 0) + j * (icw + gap));
          }
          return { shift: start - (headW - fullW) / 2, icx, m };
        };

        const emblemAt = (t: number, land: [number, number]): [number, number] => {
          const pts = EMBLEM_PATH.map((p) =>
            p[1] === null || p[2] === null
              ? [p[0], land[0], land[1]]
              : [p[0], (p[1] / 100) * W, (p[2] / 100) * Hh],
          );
          let i = 0;
          while (i < pts.length - 2 && t > pts[i + 1][0]) i += 1;
          const a = pts[Math.max(0, i - 1)];
          const b = pts[i];
          const c = pts[i + 1];
          const d = pts[Math.min(pts.length - 1, i + 2)];
          const f = clamp((t - b[0]) / Math.max(0.001, c[0] - b[0]), 0, 1);
          return [catmull(a[1], b[1], c[1], d[1], f), catmull(a[2], b[2], c[2], d[2], f)];
        };

        // Card Pose Geometry (Dynamically framed inside measured viewport bands — zero clipping!)
        const gapStep = (R: number, cardGap = 1.07) =>
          (2 * Math.asin(Math.min(1, (cw * cardGap) / (2 * Math.max(1, R)))) * 180) / Math.PI;

        const fanPose = (i: number): Pose => {
          if (mob) {
            const R = W * 1.95;
            const ang = (i - 2.5) * gapStep(R, 1.09);
            const a = (ang * Math.PI) / 180;
            const cx = W * 0.5;
            const cy = fanCenterY + R;
            return [cx + R * Math.sin(a), cy - R * Math.cos(a), ang, 1, 1];
          }
          const R = 2050 * (W / 1440);
          const ang = (i - 2.5) * gapStep(R);
          const a = (ang * Math.PI) / 180;
          const cx = W * 0.5;
          const cy = fanCenterY + R;
          return [cx + R * Math.sin(a), cy - R * Math.cos(a), ang, 1, 1];
        };

        const scatPose = (i: number): Pose => {
          const s = mob && i < SCATTER_MOBILE.length ? SCATTER_MOBILE[i] : SCATTER_DESKTOP[i];
          return [s[0] * W, s[1] * Hh, s[2], 1, i < HERO_CARD_COUNT ? 1 : 0];
        };

        const pilePose = (i: number): Pose => [
          W * 0.5 + ((i % 3) - 1) * cw * 0.08,
          procCardCenterY + (((i * 7) % 5) - 2) * cw * 0.04,
          (i % 2 ? 1 : -1) * (3.5 + i * 1.05),
          1,
          1,
        ];

        const arcPose = (i: number, rot: number): Pose => {
          // Shift +3 so live center hero pieces (slots 2 & 3) open prominently in the middle of the Wheel Arc
          const slot = (((i + 3 + rot) % DECK_CARD_COUNT) + DECK_CARD_COUNT) % DECK_CARD_COUNT - 5.5;
          const R = mob ? W * 1.55 : 1120 * (W / 1440);
          const cx = W * 0.5;
          const cy = procCardCenterY + (mob ? 10 : 14) + R;
          const ang = slot * gapStep(R, mob ? 1.13 : 1.07);
          const a = (ang * Math.PI) / 180;
          const vis = Math.abs(ang) < 60 ? 1 : 0;
          return [cx + R * Math.sin(a), cy - R * Math.cos(a), ang, 1, vis];
        };

        const syncNavAndProgress = (y: number, p: number) => {
          const manEl = manifestoRef.current;
          const inManifesto =
            (!RM && p > 0.945) ||
            (manEl !== null && manEl.offsetTop > 0 && y + 72 >= manEl.offsetTop);

          const navLinks = navRef.current?.querySelectorAll<HTMLAnchorElement>('[data-section]');
          if (navLinks) {
            const activeSection = inManifesto
              ? 'manifesto'
              : !RM
                ? p >= 0.62
                  ? 'showcase'
                  : p >= 0.08
                    ? 'curation'
                    : 'top'
                : 'top';
            navLinks.forEach((link) => {
              link.dataset.active = link.dataset.section === activeSection ? 'true' : 'false';
            });
          }

          if (progressBarRef.current) {
            const maxScroll = Math.max(1, document.documentElement.scrollHeight - Hh);
            progressBarRef.current.style.transform = `scaleX(${clamp(y / maxScroll, 0, 1).toFixed(4)})`;
          }
        };

        applyResponsiveMetrics();

        if (RM) {
          // Static crisp end-state for prefers-reduced-motion
          heroCharRefs.current.forEach((c) => {
            if (c) {
              c.style.opacity = '1';
              c.style.clipPath = 'none';
              c.style.transform = '';
            }
          });
          heroIconRefs.current.forEach((el) => {
            if (el) el.style.opacity = '0';
          });
          if (emblemRef.current) emblemRef.current.style.opacity = '0';
          if (heroSubRef.current) heroSubRef.current.style.opacity = '1';

          const onReducedScroll = () => syncNavAndProgress(window.scrollY, 0);
          onReducedScroll();
          window.addEventListener('scroll', onReducedScroll, { passive: true });
          window.addEventListener('resize', applyResponsiveMetrics, { passive: true });
          return () => {
            window.removeEventListener('scroll', onReducedScroll);
            window.removeEventListener('resize', applyResponsiveMetrics);
          };
        }

        const onScroll = () => {
          targetY = window.scrollY;
        };

        const onResize = () => {
          targetY = window.scrollY;
          applyResponsiveMetrics();
        };

        let rafId = 0;
        let lastTime = performance.now();

        const MORPH0 = 0.85;
        const CHAR_STEP = Math.min(0.075, 0.92 / Math.max(1, heroChars.length));

        const tick = (now: number) => {
          rafId = 0;
          if (document.hidden) return;

          const dt = clamp(now - lastTime, 4, 48);
          lastTime = now;
          const frameScale = dt / 16.67;
          const timeSec = now / 1000;

          // Liquid scroll & pointer damping (native passive scroll — zero wheel hijack!)
          const yEase = 1 - Math.pow(1 - 0.088, frameScale);
          const yDiff = targetY - sy;
          sy = Math.abs(yDiff) < 0.2 ? targetY : sy + yDiff * yEase;

          const ptrEase = 1 - Math.pow(1 - 0.08, frameScale);
          smoothHeroX += (heroPointerRef.current.x - smoothHeroX) * ptrEase;
          smoothHeroY += (heroPointerRef.current.y - smoothHeroY) * ptrEase;

          const specPtrEase = 1 - Math.pow(1 - 0.11, frameScale);
          const sp = specimenPointerRef.current;
          smoothSpecX += ((sp.active ? sp.x : 0) - smoothSpecX) * specPtrEase;
          smoothSpecY += ((sp.active ? sp.y : 0) - smoothSpecY) * specPtrEase;

          const storyEl = storyRef.current;
          const manEl = manifestoRef.current;
          const sTop = storyEl?.offsetTop ?? 0;
          const sLen = Math.max(1, (storyEl?.offsetHeight ?? Hh * 6) - Hh);
          const p = clamp((sy - sTop) / sLen, 0, 1);

          syncNavAndProgress(sy, p);

          // Fast-forward intro gracefully if user starts scrolling immediately
          const introElapsed = skipIntroMorph || p > 0.025 ? 99 : (now - t0) / 1000;

          // --- ACT 1: SIGNATURE ICON-TO-HEADLINE MORPH + FLYING EMBLEM ---
          const morphEnd = MORPH0 + CHAR_STEP * heroChars.length;
          if (introElapsed > morphEnd + 0.35) {
            introCompletedOnceRef.current = true;
          }

          const k =
            introElapsed < MORPH0
              ? 0
              : Math.min(heroChars.length, Math.floor((introElapsed - MORPH0) / CHAR_STEP) + 1);
          const targetLayout = groupLayout(k);
          const morphDone = introElapsed >= morphEnd;
          const st = introElapsed < MORPH0 ? 0 : morphDone ? 1 : ((introElapsed - MORPH0) % CHAR_STEP) / CHAR_STEP;
          const prevLayout = groupLayout(Math.max(0, k - 1));
          const spGlide = k === 0 ? 1 : eGlide(clamp(st / 0.78, 0, 1));
          const shift = lerp(prevLayout.shift, targetLayout.shift, morphDone ? 1 : spGlide);

          heroCharRefs.current.forEach((charEl, i) => {
            if (!charEl) return;
            if (i < k - 1 || introElapsed > morphEnd + 0.12) {
              charEl.style.opacity = '1';
              charEl.style.clipPath = 'none';
            } else if (i === k - 1) {
              const q = clamp((introElapsed - MORPH0 - i * CHAR_STEP) / CHAR_STEP, 0, 1);
              const r = eOut(inv(0.22, 0.9, q));
              charEl.style.opacity = r > 0 ? '1' : '0';
              charEl.style.clipPath = `inset(0 ${(1 - r) * 100}% 0 0)`;
            } else {
              charEl.style.opacity = '0';
            }
            charEl.style.transform = `translate3d(${shift.toFixed(2)}px, 0, 0)`;
          });

          const consumedNow = PIXEL_ICONS.length - targetLayout.m;
          const consumedPrev = PIXEL_ICONS.length - prevLayout.m;
          heroIconRefs.current.forEach((iconEl, j) => {
            if (!iconEl) return;
            let op = 0;
            let tr = '';
            const landT = 0.72 + (j ? 0.02 + j * 0.04 : 0);
            if (introElapsed >= landT && introElapsed <= morphEnd + 0.2 && j >= consumedPrev) {
              const idx = j - consumedPrev;
              const fromX = prevLayout.icx[idx] ?? prevLayout.icx[prevLayout.icx.length - 1] ?? W * 0.5;
              if (j < consumedNow) {
                const q = clamp(st / 0.65, 0, 1);
                const sY = lerp(1, 0.16, eOut(clamp(q / 0.45, 0, 1)));
                const sX = lerp(1, 1.24, eOut(clamp(q / 0.45, 0, 1)));
                const rot =
                  lerp(0, -28, eOut(clamp(q / 0.45, 0, 1))) +
                  lerp(0, -58, eInOut(clamp((q - 0.45) / 0.55, 0, 1)));
                op = 1 - eOut(clamp((q - 0.52) / 0.48, 0, 1));
                tr = `translate3d(${fromX.toFixed(1)}px, 0, 0) rotate(${rot.toFixed(1)}deg) scale(${sX.toFixed(2)}, ${sY.toFixed(2)})`;
              } else {
                const toX = targetLayout.icx[j - consumedNow] ?? fromX;
                const x = lerp(fromX, toX, k === 0 ? 1 : spGlide);
                const pop = j === 0 ? 1 : eBack(clamp((introElapsed - landT) / 0.28, 0, 1));
                op = j === 0 ? 1 : clamp((introElapsed - landT) / 0.1, 0, 1);
                tr = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${pop.toFixed(3)})`;
              }
            }
            iconEl.style.opacity = op.toFixed(3);
            iconEl.style.transform = tr;
          });

          // Flying AURE folded-tag emblem lands cleanly on icon #0 inside heroHeadRef
          const emblemEl = emblemRef.current;
          if (emblemEl) {
            const land0X = heroHeadOffsetLeft + (groupLayout(0).icx[0] ?? headW * 0.35) + icw * 0.5;
            if (introElapsed >= 0.12 && introElapsed < 0.82) {
              const [ex, ey] = emblemAt(Math.min(introElapsed, 0.76), [land0X, heroHeadCenterY]);
              let ang = 0;
              if (prevEmblem) {
                ang = (Math.atan2(ey - prevEmblem[1], ex - prevEmblem[0]) * 180) / Math.PI;
              }
              prevEmblem = [ex, ey];
              const sc = introElapsed < 0.76 ? 1 : lerp(1, 0.55, inv(0.76, 0.82, introElapsed));
              emblemEl.style.opacity = (introElapsed < 0.76 ? 1 : 1 - inv(0.76, 0.82, introElapsed)).toFixed(3);
              emblemEl.style.transform = `translate3d(${ex.toFixed(1)}px, ${ey.toFixed(1)}px, 0) rotate(${(ang + 12).toFixed(1)}deg) scale(${sc.toFixed(3)})`;
            } else {
              emblemEl.style.opacity = '0';
            }
          }

          // Hero headline, subtitle + CTAs settle cleanly & fade before colliding with navbar on scroll
          const heroScrollFade = 1 - eOut(inv(0.005, 0.085, p));
          const subIntro = skipIntroMorph ? 1 : eOut(inv(morphEnd - 0.35, morphEnd + 0.2, introElapsed));

          if (heroHeadRef.current) {
            heroHeadRef.current.style.opacity = heroScrollFade.toFixed(3);
          }
          if (heroSubRef.current) {
            const op = subIntro * heroScrollFade;
            heroSubRef.current.style.opacity = op.toFixed(3);
            heroSubRef.current.style.transform = `translate3d(0, ${((1 - subIntro) * 14).toFixed(1)}px, 0)`;
            heroSubRef.current.style.pointerEvents = op > 0.35 ? 'auto' : 'none';
          }
          if (scrollCueRef.current) {
            const cueOp = subIntro * clamp(1 - sy / 64, 0, 1);
            scrollCueRef.current.style.opacity = cueOp.toFixed(3);
          }

          // --- ACT 2: CONTINUOUS CARD MORPH (FAN -> SCATTER -> PILE -> ROTATING WHEEL ARC) ---
          const pScat = eInOut(inv(0.005, 0.1, p));
          const pPile = eInOut(inv(0.22, 0.33, p));
          const pArc = eGlide(inv(0.33, 0.43, p));
          const pRot = eInOut(inv(0.43, 0.6, p));
          const pSkyRaw = eInOut(inv(0.62, 0.74, p));
          const pSpecYaw = inv(0.73, 0.88, p);
          const pZoomRaw = Math.pow(inv(0.88, 0.975, p), 1.45);

          // Process Editorial Statement (upper safe band — zero overlap with pile or wheel!)
          const procEl = procRef.current;
          if (procEl) {
            if (p > 0.085 && !procShown) {
              procShown = true;
              procT = now;
            }
            if (p < 0.045 && procShown) {
              procShown = false;
            }
            const procVisOpacity = inv(0.055, 0.095, p) * (1 - inv(0.62, 0.67, p));
            procEl.style.opacity = procVisOpacity.toFixed(3);
            procEl.style.pointerEvents = procVisOpacity > 0.45 ? 'auto' : 'none';

            const pt = procShown ? (now - procT) / 1000 : -1;
            procWordRefs.current.forEach((wordEl, idx) => {
              if (!wordEl) return;
              const q = eOut(inv(idx * 0.085, idx * 0.085 + 0.5, pt));
              wordEl.style.opacity = q.toFixed(3);
              wordEl.style.transform = `translate3d(0, ${((1 - q) * 0.35).toFixed(3)}em, 0)`;
              wordEl.style.filter = `blur(${((1 - q) * 6).toFixed(2)}px)`;
            });
            if (procDescRef.current) {
              const qp = eOut(inv(0.55, 1.0, pt));
              procDescRef.current.style.opacity = qp.toFixed(3);
              procDescRef.current.style.transform = `translate3d(0, ${((1 - qp) * 10).toFixed(1)}px, 0)`;
            }
            if (procCtaRef.current) {
              const qc = eOut(inv(0.68, 1.12, pt));
              procCtaRef.current.style.opacity = qc.toFixed(3);
              procCtaRef.current.style.transform = `translate3d(0, ${((1 - qc) * 10).toFixed(1)}px, 0)`;
            }
          }

          // Compute continuous poses + per-card physical inertia lag!
          const rotSteps = -pRot * 3.2;
          let cardLag = 0;

          cardRefs.current.forEach((cardEl, i) => {
            if (!cardEl) return;
            const isHero = i < HERO_CARD_COUNT;
            let fan: Pose = isHero ? fanPose(i) : [W * 0.5, Hh * 1.38, 0, 1, 0];

            if (isHero) {
              const ord = HERO_CARD_ORDER.indexOf(i as (typeof HERO_CARD_ORDER)[number]);
              const q = skipIntroMorph ? 1 : clamp((introElapsed - HERO_CARD_START[ord]) / 0.65, 0, 1);
              const e = eBack(q);
              // Calm ambient breathing + desktop cursor depth while sitting in Hero
              const idleWeight = 1 - clamp(pScat * 2.5, 0, 1);
              const floatY = Math.sin(timeSec * 1.2 + i * 1.05) * (mob ? 2.5 : 4) * idleWeight;
              const swayRot = Math.cos(timeSec * 0.9 + i * 1.05) * 0.45 * idleWeight;
              const depth = i === 2 || i === 3 ? 1 : i === 1 || i === 4 ? 0.65 : 0.38;
              const mx = mob ? 0 : smoothHeroX * 10 * depth * idleWeight;
              const my = mob ? 0 : smoothHeroY * 6 * depth * idleWeight;

              fan = [
                fan[0] + mx,
                lerp(Hh + cw * 1.15, fan[1], e) + floatY + my,
                fan[2] + (1 - e) * 7 + swayRot,
                1,
                q > 0 ? 1 : 0,
              ];
            }

            let pose: Pose = mixPose(fan, scatPose(i), pScat);
            if (pPile > 0) pose = mixPose(pose, pilePose(i), pPile);
            if (pArc > 0) {
              const aPose = arcPose(i, rotSteps);
              pose = mixPose(pose, aPose, pArc);
              pose[4] = pArc >= 1 ? aPose[4] : lerp(pose[4], 1, pArc);
            }
            if (pPile > 0 && i >= 6 && pArc === 0) {
              pose[4] = Math.max(pose[4], pPile);
            }

            const prev = cardPoses[i];
            if (prev) {
              cardLag = Math.max(
                cardLag,
                Math.hypot(prev[0] - pose[0], prev[1] - pose[1]),
                Math.abs(prev[2] - pose[2]) * 3,
              );
            }

            if (!prev || p < 0.0005) {
              cardPoses[i] = [...pose];
            } else {
              const weight = 0.068 + (i % 4) * 0.011;
              const kDamp = 1 - Math.pow(1 - weight, frameScale);
              cardPoses[i] = [
                prev[0] + (pose[0] - prev[0]) * kDamp,
                prev[1] + (pose[1] - prev[1]) * kDamp,
                prev[2] + (pose[2] - prev[2]) * kDamp,
                prev[3] + (pose[3] - prev[3]) * kDamp,
                prev[4] + (pose[4] - prev[4]) * kDamp,
              ];
            }

            const settled = cardPoses[i] ?? pose;
            cardEl.style.opacity = settled[4].toFixed(3);
            cardEl.style.transform = `translate3d(${settled[0].toFixed(1)}px, ${settled[1].toFixed(1)}px, 0) rotate(${settled[2].toFixed(2)}deg) scale(${settled[3].toFixed(3)})`;
          });

          // --- ACT 3: EXPANDING CENTER PORTAL -> FLOATING 3D SPECIMEN -> OBSIDIAN PUSH-IN ---
          const arcSettled = pRot >= 0.99 && cardLag < 10;
          const skyTarget = arcSettled || pSkyRaw > 0.15 ? pSkyRaw : 0;
          const skyDamp = 1 - Math.pow(1 - 0.11, frameScale);
          skyP += Math.abs(skyTarget - skyP) < 0.002 ? skyTarget - skyP : (skyTarget - skyP) * skyDamp;

          const portalEl = portalRef.current;
          if (portalEl) {
            if (skyP > 0.002) {
              portalEl.style.opacity = '1';
              portalEl.style.pointerEvents = skyP > 0.75 ? 'auto' : 'none';
              const w0 = mob ? 0.42 : 0.18;
              const h0 = mob ? 0.18 : 0.22;
              const cyo = mob ? -0.04 : -0.08;
              const ww = lerp(w0, 1, skyP);
              const hh = lerp(h0, 1, skyP);
              const oy = lerp(cyo, 0, skyP);
              const insX = ((1 - ww) / 2) * 100;
              const insT = ((1 - hh) / 2 + oy) * 100;
              const insB = ((1 - hh) / 2 - oy) * 100;
              portalEl.style.clipPath = `inset(${insT.toFixed(2)}% ${insX.toFixed(2)}% ${insB.toFixed(2)}% ${insX.toFixed(2)}% round ${lerp(18, 0, skyP).toFixed(1)}px)`;
              if (portalPlateRef.current) {
                portalPlateRef.current.style.transform = `scale(${lerp(1.12, 1, skyP).toFixed(4)})`;
              }
            } else {
              portalEl.style.opacity = '0';
              portalEl.style.clipPath = 'inset(50% 50% 50% 50% round 18px)';
              portalEl.style.pointerEvents = 'none';
            }
          }

          if (skyP >= 0.94 && !skyShown) {
            skyShown = true;
            skyT = now;
          }
          if (skyP < 0.2 && skyShown) {
            skyShown = false;
          }
          const ttSky = skyShown ? (now - skyT) / 1000 : -1;
          skyWordRefs.current.forEach((wordEl, idx) => {
            if (!wordEl) return;
            const d = idx < 3 ? idx * 0.1 : 0.36 + (idx - 3) * 0.1;
            const q = eOut(inv(d, d + 0.55, ttSky));
            wordEl.style.opacity = q.toFixed(3);
            wordEl.style.transform = `translate3d(0, ${((1 - q) * 0.3).toFixed(3)}em, 0)`;
            wordEl.style.filter = `blur(${((1 - q) * 6).toFixed(2)}px)`;
          });
          const qm = eOut(inv(0.55, 1.05, ttSky));
          if (skyMetaRef.current) {
            skyMetaRef.current.style.opacity = qm.toFixed(3);
            skyMetaRef.current.style.transform = `translate3d(0, ${((1 - qm) * 10).toFixed(1)}px, 0)`;
          }
          if (skyMobileMetaRef.current) {
            skyMobileMetaRef.current.style.opacity = qm.toFixed(3);
            skyMobileMetaRef.current.style.transform = `translate3d(0, ${((1 - qm) * 8).toFixed(1)}px, 0)`;
          }

          // Floating 3D Specimen Card: continuous levitation + scroll yaw + pointer 3D tilt + clean 2.35x push-in
          const pZoom = pZoomRaw * inv(0.85, 1, skyP);
          if (specimenRef.current) {
            const bob = Math.sin(timeSec * 1.55) * (mob ? 4.5 : 6) * (1 - pZoom);
            const yaw = lerp(-9.5, 9.5, eInOut(pSpecYaw)) + (mob ? 0 : smoothSpecX * 6 * (1 - pZoom));
            const pitch = mob ? 0 : -smoothSpecY * 5 * (1 - pZoom);
            const zs = (1 + pZoom * pZoom * 1.35) * lerp(0.62, 1, skyP);
            specimenRef.current.style.transform = `translate3d(0, ${bob.toFixed(2)}px, 0) perspective(1000px) rotateX(${pitch.toFixed(2)}deg) rotateY(${yaw.toFixed(2)}deg) scale(${zs.toFixed(4)})`;
          }
          if (specimenSheenRef.current) {
            specimenSheenRef.current.style.opacity = !mob && sp.active && pZoom < 0.2 ? '0.24' : '0';
            specimenSheenRef.current.style.transform = `translate3d(${(smoothSpecX * 28).toFixed(1)}%, ${(smoothSpecY * 28).toFixed(1)}%, 0)`;
          }
          if (blackoutRef.current) {
            blackoutRef.current.style.opacity = inv(0.28, 0.85, pZoom).toFixed(3);
          }

          // --- ACT 4: CONNECTED HORIZONTAL KINETIC MANIFESTO RIBBON ---
          if (manEl && manifestoTrackRef.current) {
            const mTop = manEl.offsetTop;
            const mLen = Math.max(1, manEl.offsetHeight - Hh);
            const mp = clamp((sy - mTop) / mLen, 0, 1);
            const tw = manifestoTrackRef.current.scrollWidth;
            const startX = W * 0.07;
            const endX = -(tw - W * 0.92);
            const x = lerp(startX, Math.min(startX, endX), mp);
            manifestoTrackRef.current.style.transform = `translate3d(${x.toFixed(1)}px, -50%, 0)`;

            if (manifestoProgressRef.current) {
              manifestoProgressRef.current.style.transform = `scaleX(${mp.toFixed(4)})`;
            }

            const enter = sy > mTop - Hh * 0.35;
            const resetManifesto = sy < mTop - Hh * 1.1;

            manifestoRevealMetaRef.current.forEach((meta, idx) => {
              const el = manifestoRevealRefs.current[idx];
              if (!el) return;

              if (resetManifesto) {
                manifestoTimes[idx] = 0;
              }

              const rect = el.getBoundingClientRect();
              const vis = enter && rect.left < W * 0.96;
              if (vis && manifestoTimes[idx] === 0) {
                manifestoTimes[idx] = now + (meta.kind === 'sticker' ? 85 : 0);
              }

              const tt = manifestoTimes[idx] > 0 ? (now - manifestoTimes[idx]) / 1000 : -1;
              if (meta.kind === 'word') {
                const children = el.children;
                for (let ci = 0; ci < children.length; ci += 1) {
                  const ch = children[ci] as HTMLElement;
                  const q = eOut(inv(ci * 0.028, ci * 0.028 + 0.44, tt));
                  ch.style.opacity = q.toFixed(3);
                  ch.style.transform = `translate3d(0, ${((1 - q) * 0.45).toFixed(3)}em, 0) rotate(${((1 - q) * 10).toFixed(1)}deg)`;
                }
              } else {
                const q = tt < 0 ? 0 : eBack(clamp(tt / 0.46, 0, 1));
                const rot = meta.rot * clamp(q, 0, 1.2) + (1 - clamp(q, 0, 1)) * -12;
                el.style.opacity = tt < 0 ? '0' : clamp(tt / 0.14, 0, 1).toFixed(3);
                el.style.transform = `scale(${Math.max(0, q).toFixed(3)}) rotate(${rot.toFixed(1)}deg)`;
              }
            });
          }

          rafId = window.requestAnimationFrame(tick);
        };

        const startLoop = () => {
          if (rafId === 0 && !document.hidden) {
            lastTime = performance.now();
            rafId = window.requestAnimationFrame(tick);
          }
        };

        const onVisibilityChange = () => {
          if (document.hidden) {
            if (rafId !== 0) {
              window.cancelAnimationFrame(rafId);
              rafId = 0;
            }
          } else {
            targetY = window.scrollY;
            sy = window.scrollY;
            startLoop();
          }
        };

        const fontReady = document.fonts?.ready;
        fontReady?.then(() => applyResponsiveMetrics()).catch(() => {});

        let resizeObserver: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(applyResponsiveMetrics);
          if (heroBlockRef.current) resizeObserver.observe(heroBlockRef.current);
          if (procRef.current) resizeObserver.observe(procRef.current);
        }

        startLoop();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onResize, { passive: true });
        document.addEventListener('visibilitychange', onVisibilityChange);

        return () => {
          if (rafId !== 0) window.cancelAnimationFrame(rafId);
          resizeObserver?.disconnect();
          window.removeEventListener('scroll', onScroll);
          window.removeEventListener('resize', onResize);
          document.removeEventListener('visibilitychange', onVisibilityChange);
        };
      }, [locale, heroChars]);

  const handleHeroPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    heroPointerRef.current = {
      x: clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1),
      y: clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1),
    };
  };

  const handleHeroPointerLeave = () => {
    heroPointerRef.current = { x: 0, y: 0 };
  };

  const handleSpecimenPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    specimenPointerRef.current = {
      x: clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1),
      y: clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1),
      active: true,
    };
  };

  const handleSpecimenPointerLeave = () => {
    specimenPointerRef.current = { x: 0, y: 0, active: false };
  };

  const handleSectionJump = (
    event: MouseEvent<HTMLAnchorElement>,
    section: 'top' | 'curation' | 'showcase' | 'manifesto',
  ) => {
    event.preventDefault();
    event.currentTarget.blur();
    const storyEl = storyRef.current;
    const manEl = manifestoRef.current;
    const sTop = storyEl?.offsetTop ?? 0;
    const sLen = Math.max(0, (storyEl?.offsetHeight ?? 0) - (window.innerHeight || 800));
    const targetMap = {
      top: 0,
      curation: Math.round(sTop + sLen * 0.16),
      showcase: Math.round(sTop + sLen * 0.77),
      manifesto: (manEl?.offsetTop ?? 0) + 12,
    };
    window.scrollTo({
      top: targetMap[section],
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  // Helper to cleanly register Manifesto horizontal kinetic reveal tokens
  let revealIdx = 0;
  manifestoRevealMetaRef.current = [];
  const registerReveal = (kind: 'word' | 'sticker', rot = 0) => {
    const idx = revealIdx;
    revealIdx += 1;
    manifestoRevealMetaRef.current[idx] = { kind, rot };
    return (el: HTMLElement | null) => {
      manifestoRevealRefs.current[idx] = el;
    };
  };

  return (
    <div
      ref={rootRef}
      className="relative min-h-dvh overflow-x-clip bg-[#FAF9F7] font-sans text-[#18181B] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]"
    >
      <a
        href="#landing-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[8px] focus:bg-[#18181B] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white dark:focus:bg-[#F4F4F5] dark:focus:text-[#0B0B0D]"
      >
        {t('common.skipToMain')}
      </a>

      {/* Fixed Minimalist Translucent Header (follows user's Light/Dark theme seamlessly) */}
      <nav
        ref={navRef}
        aria-label="Landing navigation"
        className="fixed inset-x-0 top-0 z-50 h-16 border-b border-[#18181B]/[0.08] bg-[#FAF9F7]/85 backdrop-blur-md transition-[background-color,border-color,color] duration-300 dark:border-white/[0.1] dark:bg-[#0B0B0D]/85"
      >
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
          <a
            href="#top"
            onClick={(e) => handleSectionJump(e, 'top')}
            aria-label={store.store_name}
            className="inline-flex shrink-0 items-center rounded-[8px] px-1 py-0.5 transition-opacity duration-200 hover:opacity-80"
          >
            <BrandLogo storeName={store.store_name} size="sm" />
          </a>

          <div className="hidden items-center gap-6 text-sm lg:flex">
            {[
              { id: 'curation' as const, label: t('landing.navCuration') },
              { id: 'showcase' as const, label: t('landing.navCraft') },
              { id: 'manifesto' as const, label: t('landing.navManifesto') },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                data-section={item.id}
                data-active="false"
                onClick={(e) => handleSectionJump(e, item.id)}
                className="relative rounded-[8px] px-2 py-1 text-[#6B6B73] transition-colors duration-200 after:absolute after:inset-x-2 after:bottom-0 after:h-[1.5px] after:origin-center after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#18181B] hover:after:scale-x-100 data-[active=true]:font-medium data-[active=true]:text-[#18181B] data-[active=true]:after:scale-x-100 dark:text-[#A1A1AA] dark:hover:text-white dark:data-[active=true]:text-white"
              >
                {item.label}
              </a>
            ))}
            <Link
              to="/about"
              className="relative rounded-[8px] px-2 py-1 text-[#6B6B73] transition-colors duration-200 after:absolute after:inset-x-2 after:bottom-0 after:h-[1.5px] after:origin-center after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-[cubic-bezier(0.22,1,0.36,1)] hover:text-[#18181B] hover:after:scale-x-100 dark:text-[#A1A1AA] dark:hover:text-white"
            >
              {t('nav.about')}
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitch />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? t('common.switchToLight') : t('common.switchToDark')}
              title={isDark ? t('common.lightMode') : t('common.darkMode')}
              aria-pressed={isDark}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border border-[#E5E7EB] bg-white text-[#18181B] transition-[background-color,border-color,color,transform] duration-200 hover:bg-[#F3F4F6] active:scale-[0.96] dark:border-white/[0.1] dark:bg-[#16161B] dark:text-[#F4F4F5] dark:hover:bg-[#1E1E24]"
            >
              {isDark ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>

            <Link
              to={user ? '/account' : '/login'}
              className="hidden h-9 items-center px-2.5 text-sm font-medium text-[#52525B] transition-colors duration-200 hover:text-[#18181B] md:inline-flex dark:text-[#A1A1AA] dark:hover:text-white"
            >
              {user ? t('nav.account') : t('auth.signIn')}
            </Link>

            <Link
              to="/home"
              className="group/cta inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#18181B] px-3.5 text-xs font-medium text-white transition-[background-color,color,transform] duration-200 hover:bg-[#27272A] active:scale-[0.98] sm:px-4 sm:text-sm dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
            >
              <span>{t('landing.enterStore')}</span>
              <ArrowRight
                className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover/cta:translate-x-0.5"
                strokeWidth={1.6}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>

        {/* Smooth GPU Scroll Progress Hairline */}
        <div
          ref={progressBarRef}
          aria-hidden="true"
          style={{ transform: 'scaleX(0)' }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-[#18181B]/70 transition-colors duration-300 will-change-transform dark:bg-[#F4F4F5]/75"
        />
      </nav>

      <main id="landing-main">
        {/* UNIFIED PINNED CINEMATIC STORY STAGE: Hero Morph -> Fan -> Scatter -> Process -> Pile -> Wheel Arc -> Atelier Portal -> 3D Specimen -> Blackout */}
        <section
          ref={storyRef}
          id="top"
          onPointerMove={handleHeroPointerMove}
          onPointerLeave={handleHeroPointerLeave}
          className="relative h-[580vh] sm:h-[680vh] motion-reduce:h-auto"
        >
          {/* Act 1 Hero Layer: cohesive editorial stack scrolling upward 1:1 above the pinned stage */}
          <header
            ref={heroHeaderRef}
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[100svh] overflow-visible motion-reduce:relative"
          >
            <div
              ref={heroBlockRef}
              className="mx-auto flex w-full max-w-2xl flex-col items-center px-5 pt-[100px] text-center sm:px-6 sm:pt-[118px] lg:pt-[128px]"
            >
              {/* Iconic Icon-to-Headline Morph Target */}
              <div
                ref={heroHeadRef}
                className="relative h-[1.24em] w-full font-display-serif text-[length:var(--lp-hfs,56px)] font-normal leading-none tracking-[-0.03em] text-[#18181B] will-change-[transform,opacity] dark:text-[#F4F4F5]"
              >
                <h1 aria-label={heroTitle} className="m-0 font-normal">
                  <div
                    ref={heroWordRef}
                    aria-hidden="true"
                    className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 whitespace-pre"
                  >
                    {heroChars.map((ch, idx) => (
                      <span
                        key={`${locale}-${idx}`}
                        ref={(el) => {
                          heroCharRefs.current[idx] = el;
                        }}
                        className={`inline-block opacity-0 will-change-[clip-path,opacity,transform] motion-reduce:opacity-100 ${
                          lastWordStartIndex >= 0 && idx >= lastWordStartIndex
                            ? 'font-display-italic italic tracking-normal'
                            : ''
                        }`}
                      >
                        {ch === ' ' ? '\u00A0' : ch}
                      </span>
                    ))}
                  </div>
                </h1>

                {/* 6 Custom AURE Minimalist Pixel Icons morphing cleanly into letters */}
                <div className="absolute inset-x-0 top-1/2 h-0" aria-hidden="true">
                  {PIXEL_ICONS.map((matrix, idx) => (
                    <div
                      key={`px-${idx}`}
                      ref={(el) => {
                        heroIconRefs.current[idx] = el;
                      }}
                      style={{
                        width: 'var(--lp-ic, 38px)',
                        height: 'var(--lp-ic, 38px)',
                        marginTop: 'calc(var(--lp-ic, 38px) * -0.5)',
                      }}
                      className="absolute top-0 opacity-0 will-change-[transform,opacity]"
                    >
                      <PixelFashionIcon matrix={matrix} isDark={isDark} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Hero Subtitle + Tidy Equal-Width Mobile / Inline Desktop Actions + Grounded 3-Pillar Strip */}
              <div
                ref={heroSubRef}
                className="pointer-events-auto mt-3.5 flex w-full flex-col items-center will-change-[transform,opacity] sm:mt-4"
              >
                <p className="max-w-[330px] text-balance text-[13.5px] leading-relaxed text-[#52525B] sm:max-w-lg sm:text-[15px] dark:text-[#A1A1AA]">
                  {t('landing.heroSubtitle')}
                </p>

                <div className="mt-5 grid w-full max-w-[350px] grid-cols-2 gap-2.5 sm:mt-6 sm:flex sm:w-auto sm:max-w-none sm:items-center sm:justify-center sm:gap-3">
                  <Link
                    to="/home"
                    className="group/btn inline-flex h-11 items-center justify-center gap-1.5 rounded-[10px] bg-[#18181B] px-3 text-[12.5px] font-medium text-white shadow-[0_6px_20px_-8px_rgba(24,24,27,0.45)] transition-[background-color,transform] duration-200 hover:bg-[#27272A] active:scale-[0.98] sm:gap-2 sm:px-5 sm:text-sm dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:shadow-none dark:hover:bg-white"
                  >
                    <span className="truncate">{t('landing.finalePrimaryCta')}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 shrink-0 transition-transform duration-200 group-hover/btn:translate-x-0.5 sm:h-4 sm:w-4"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </Link>
                  <Link
                    to="/products"
                    className="inline-flex h-11 items-center justify-center rounded-[10px] border border-[#E2DFD9] bg-white/90 px-3 text-[12.5px] font-medium text-[#18181B] backdrop-blur-sm transition-[background-color,border-color,transform] duration-200 hover:border-[#D4D1C9] hover:bg-[#F3F1EC] active:scale-[0.98] sm:px-5 sm:text-sm dark:border-white/[0.12] dark:bg-[#141418]/90 dark:text-[#F4F4F5] dark:hover:border-white/20 dark:hover:bg-[#1C1C23]"
                  >
                    <span className="truncate">{t('landing.exploreCta')}</span>
                  </Link>
                </div>

                {/* Grounded Editorial Trust Strip */}
                <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-[#18181B]/[0.07] pt-3.5 text-[11px] sm:mt-6 sm:gap-x-6 sm:pt-4 sm:text-xs dark:border-white/[0.08]">
                  {[
                    { num: '01', label: t('landing.pillar1Title') },
                    { num: '02', label: t('landing.pillar2Title') },
                    { num: '03', label: t('landing.pillar3Title') },
                  ].map((item) => (
                    <li key={item.num} className="inline-flex items-center gap-1.5">
                      <span className="font-medium tabular-nums text-[#9C968E] dark:text-[#71717A]">
                        {item.num}
                      </span>
                      <span className="font-medium text-[#52525B] dark:text-[#A1A1AA]">
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Swooping AURE Folded-Tag Emblem */}
            <div
              ref={emblemRef}
              aria-hidden="true"
              className="absolute left-0 top-0 z-30 -ml-6 -mt-6 h-12 w-12 text-[#18181B] opacity-0 will-change-[transform,opacity] dark:text-[#F4F4F5]"
            >
              <FlyingSwallowEmblem />
            </div>

            {/* Quiet Scroll Cue */}
            <div
              ref={scrollCueRef}
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-3.5 flex flex-col items-center gap-1.5 sm:bottom-4"
            >
              <span className="text-[10px] font-medium tracking-[0.16em] uppercase text-[#736E66] dark:text-[#8E8E98]">
                {t('landing.scrollHint')}
              </span>
              <span className="relative h-5 w-px overflow-hidden bg-[#18181B]/15 sm:h-6 dark:bg-white/15">
                <span className="absolute inset-x-0 top-0 h-3 animate-scroll-cue bg-[#18181B]/70 motion-reduce:animate-none dark:bg-[#F4F4F5]/75" />
              </span>
            </div>
          </header>

          {/* Pinned 100svh Kinetic Stage: Process Statement, Continuous 12-Card Deck, Expanding Atelier Portal & Blackout */}
          <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#FAF9F7] motion-reduce:relative motion-reduce:h-auto motion-reduce:overflow-visible dark:bg-[#0B0B0D]">
            {/* Act 2 Editorial Process Statement (Upper Safe Band: never collides with lower card pile or wheel!) */}
            <div
              ref={procRef}
              id="curation"
              className="pointer-events-none absolute inset-x-0 top-[84px] z-10 mx-auto max-w-3xl px-5 text-center opacity-0 sm:top-[12%] motion-reduce:relative motion-reduce:top-0 motion-reduce:py-20 motion-reduce:opacity-100 motion-reduce:pointer-events-auto"
            >
              <h2 className="font-display-serif text-[length:var(--lp-pfs,36px)] font-normal leading-[1.14] tracking-[-0.025em] text-[#18181B] dark:text-[#F4F4F5]">
                <span
                  ref={(el) => {
                    procWordRefs.current[0] = el;
                  }}
                  className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                >
                  {t('landing.procWord1')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[1] = el;
                  }}
                  className="inline-block"
                >
                  {t('landing.procWord2')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[2] = el;
                  }}
                  className="inline-block"
                >
                  <span
                    aria-hidden="true"
                    className="mx-[0.12em] inline-flex h-[0.94em] w-[1.14em] items-center justify-center overflow-hidden rounded-[0.2em] border border-[#18181B]/10 bg-[#F3F1EC] p-[0.07em] align-[-0.14em] shadow-[0_6px_14px_rgba(24,24,27,0.12)]"
                  >
                    <img
                      src={specimenItem.image}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className={`block h-full w-full ${
                        specimenItem.isLive ? 'object-contain mix-blend-multiply' : 'object-cover'
                      }`}
                    />
                  </span>
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[3] = el;
                  }}
                  className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                >
                  {t('landing.procWord3')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[4] = el;
                  }}
                  className="inline-block"
                >
                  {t('landing.procWord4')}
                </span>
                <br className="hidden sm:inline" />{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[5] = el;
                  }}
                  className="inline-block"
                >
                  {t('landing.procWord5')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[6] = el;
                  }}
                  className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                >
                  {t('landing.procWord6')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[7] = el;
                  }}
                  className="inline-block"
                >
                  {t('landing.procWord7')}
                </span>{' '}
                <span
                  ref={(el) => {
                    procWordRefs.current[8] = el;
                  }}
                  className="inline-block font-display-italic italic pr-[0.04em] tracking-normal"
                >
                  {t('landing.procWord8')}
                </span>
              </h2>

              <p
                ref={procDescRef}
                className="mx-auto mt-3.5 max-w-md text-balance text-xs leading-relaxed text-[#52525B] sm:mt-4 sm:text-sm dark:text-[#A1A1AA]"
              >
                {t('landing.procDesc')}
              </p>

              <div ref={procCtaRef} className="mt-5">
                <Link
                  to="/products"
                  className="group/btn inline-flex h-10 items-center gap-2 rounded-[10px] bg-[#18181B] px-5 text-xs font-medium text-white transition-[background-color,transform] duration-200 hover:bg-[#27272A] active:scale-[0.98] sm:h-11 sm:text-sm dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
                >
                  <span>{t('landing.procCta')}</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                    strokeWidth={1.6}
                    aria-hidden="true"
                  />
                </Link>
              </div>
            </div>

            {/* Unified 12-Card Continuous Deck (Morphs seamlessly: Hero Fan -> Scatter -> Center Pile -> Rotating Wheel Arc) */}
            <div className="pointer-events-none absolute inset-0 z-[5] motion-reduce:relative motion-reduce:mx-auto motion-reduce:grid motion-reduce:max-w-5xl motion-reduce:grid-cols-2 motion-reduce:gap-4 motion-reduce:px-4 motion-reduce:pb-16 sm:motion-reduce:grid-cols-4">
              {deckCards.map((card, idx) => {
                const isLivePhoto = Boolean(card.name);
                const cardInner = (
                  <div
                    className={`group relative h-full w-full overflow-hidden rounded-[13px] border border-[#18181B]/[0.09] shadow-[0_14px_34px_-14px_rgba(24,24,27,0.2)] transition-[transform,box-shadow] duration-300 hover:scale-[1.03] dark:border-white/[0.12] dark:shadow-[0_18px_40px_-14px_rgba(0,0,0,0.62)] ${
                      isLivePhoto ? 'bg-[#F3F1EC]' : 'bg-[#F3F1EC] dark:bg-[#17171E]'
                    }`}
                  >
                    <img
                      src={card.image}
                      alt={card.name ?? `AURE Archive ${idx + 1}`}
                      loading={idx < HERO_CARD_COUNT ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`h-full w-full object-cover ${isLivePhoto ? 'mix-blend-multiply' : ''}`}
                    />
                    {card.name && card.price && (
                      <div className="absolute inset-x-2 bottom-2 flex items-center justify-between gap-1.5 rounded-[8px] border border-[#18181B]/[0.08] bg-[#FAF9F7]/92 px-2 py-1 text-[10px] backdrop-blur-md dark:border-white/[0.12] dark:bg-[#141418]/90">
                        <span className="truncate font-medium text-[#18181B] dark:text-[#F4F4F5]">
                          {card.name}
                        </span>
                        <span className="shrink-0 tabular-nums text-[#52525B] dark:text-[#A1A1AA]">
                          {card.price}
                        </span>
                      </div>
                    )}
                  </div>
                );

                return (
                  <div
                    key={`deck-slot-${idx}`}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    style={{
                      width: 'var(--lp-cw, 196px)',
                      height: 'calc(var(--lp-cw, 196px) * 1.28)',
                      marginLeft: 'calc(var(--lp-cw, 196px) * -0.5)',
                      marginTop: 'calc(var(--lp-cw, 196px) * -0.64)',
                    }}
                    className={`absolute left-0 top-0 opacity-0 will-change-[transform,opacity] motion-reduce:static motion-reduce:m-0 motion-reduce:aspect-[4/5] motion-reduce:!h-auto motion-reduce:!w-full motion-reduce:opacity-100 ${
                      isLivePhoto ? 'z-[2]' : 'z-[1]'
                    } ${card.slug ? 'pointer-events-auto' : 'pointer-events-none'}`}
                  >
                    {card.slug ? (
                      <Link to={`/products/${card.slug}`} className="block h-full w-full rounded-[13px]">
                        {cardInner}
                      </Link>
                    ) : (
                      cardInner
                    )}
                  </div>
                );
              })}
            </div>

            {/* Act 3: Center-Blooming Warm Studio Atelier Portal + Floating 3D Specimen + Corner Statements */}
            <div
              ref={portalRef}
              id="showcase"
              style={{ opacity: 0, clipPath: 'inset(50% 50% 50% 50% round 18px)' }}
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden will-change-[clip-path,opacity] motion-reduce:relative motion-reduce:min-h-[80svh] motion-reduce:!opacity-100 motion-reduce:![clip-path:none] motion-reduce:pointer-events-auto"
            >
              {/* Atmospheric Studio Linen / Obsidian Silk Backdrop (zero coastal/beach media!) */}
              <div
                ref={portalPlateRef}
                aria-hidden="true"
                className="absolute -inset-[4%] bg-[radial-gradient(ellipse_at_50%_38%,#F8F4EE_0%,#EFEAE2_52%,#E5DDD2_100%)] will-change-transform dark:bg-[radial-gradient(ellipse_at_50%_38%,#1D1D25_0%,#14141A_55%,#0C0C10_100%)]"
              />

              {/* Top-Left Corner Statement ("Bukan sekadar bekas" / "Not just secondhand") + Compact Mobile Standards Strip */}
              <div className="absolute inset-x-5 top-[80px] z-10 sm:inset-x-auto sm:left-10 sm:top-[96px] sm:max-w-[72vw]">
                <div className="font-display-serif text-[length:var(--lp-sfs,44px)] font-normal leading-[1.06] tracking-[-0.025em] text-[#18181B] dark:text-[#F4F4F5]">
                  <span
                    ref={(el) => {
                      skyWordRefs.current[0] = el;
                    }}
                    className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                  >
                    {t('landing.sky1a')}
                  </span>{' '}
                  <span
                    ref={(el) => {
                      skyWordRefs.current[1] = el;
                    }}
                    className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                  >
                    {t('landing.sky1b')}
                  </span>{' '}
                  <span
                    ref={(el) => {
                      skyWordRefs.current[2] = el;
                    }}
                    className="inline-block font-display-italic italic pr-[0.04em] tracking-normal"
                  >
                    {t('landing.sky1c')}
                  </span>
                </div>

                {/* Compact Mobile Standards Strip (visible < lg so mobile Act 3 feels complete & informative) */}
                <div
                  ref={skyMobileMetaRef}
                  className="mt-3 flex flex-wrap items-center gap-x-3.5 gap-y-1 border-t border-[#18181B]/[0.09] pt-2.5 text-[11px] lg:hidden dark:border-white/[0.08]"
                >
                  {[
                    { num: '01', title: t('landing.pillar1Title') },
                    { num: '02', title: t('landing.pillar2Title') },
                    { num: '03', title: t('landing.pillar3Title') },
                  ].map((pillar) => (
                    <span
                      key={pillar.num}
                      className="inline-flex items-center gap-1 text-[#52525B] dark:text-[#A1A1AA]"
                    >
                      <span className="tabular-nums text-[#736E66] dark:text-[#8E8E98]">
                        {pillar.num}
                      </span>
                      <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                        {pillar.title}
                      </span>
                    </span>
                  ))}
                </div>
              </div>

              {/* Dead-Center Floating 3D Sculptural AURE Specimen Card */}
              <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-4 pt-6 sm:pt-0">
                <div
                  ref={specimenRef}
                  onPointerMove={handleSpecimenPointerMove}
                  onPointerLeave={handleSpecimenPointerLeave}
                  className="pointer-events-auto relative w-[228px] overflow-hidden rounded-[18px] border border-[#E5DFD6] bg-white p-3 shadow-[0_32px_68px_-20px_rgba(24,24,27,0.26)] will-change-transform sm:w-[268px] sm:p-3.5 lg:w-[292px] dark:border-white/[0.11] dark:bg-[#16161C] dark:shadow-[0_34px_70px_-16px_rgba(0,0,0,0.72)]"
                >
                  <div
                    ref={specimenSheenRef}
                    aria-hidden="true"
                    style={{ opacity: 0 }}
                    className="pointer-events-none absolute -inset-12 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.7)_0%,transparent_60%)] transition-opacity duration-300 will-change-transform dark:bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.16)_0%,transparent_60%)]"
                  />
                  <div className="relative flex items-center justify-between pb-2 text-[11px] text-[#736E66] sm:pb-2.5 sm:text-xs dark:text-[#8E8E98]">
                    <span className="tabular-nums">{t('landing.specimenIndex')}</span>
                    <span
                      translate="no"
                      className="font-display-serif text-[#18181B] dark:text-[#F4F4F5]"
                    >
                      {store.store_name}
                    </span>
                  </div>
                  <div className="relative aspect-[4/5] w-full overflow-hidden rounded-[12px] bg-[#F3F1EC]">
                    <img
                      src={specimenItem.image}
                      alt={specimenItem.title}
                      loading="lazy"
                      decoding="async"
                      className={`h-full w-full object-cover ${specimenItem.isLive ? 'mix-blend-multiply' : ''}`}
                    />
                  </div>
                  <div className="relative pt-2.5 text-left sm:pt-3">
                    <p className="truncate font-display-serif text-sm font-normal text-[#18181B] sm:text-base dark:text-[#F4F4F5]">
                      {specimenItem.title}
                    </p>
                    <p className="mt-0.5 text-[11px] tabular-nums text-[#52525B] sm:text-xs dark:text-[#A1A1AA]">
                      {specimenItem.subtitle}
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom-Left Quiet Standards Strip (Desktop only) */}
              <div
                ref={skyMetaRef}
                className="absolute bottom-8 left-10 z-10 hidden max-w-xs space-y-2 lg:block"
              >
                {[
                  { num: '01', title: t('landing.pillar1Title') },
                  { num: '02', title: t('landing.pillar2Title') },
                  { num: '03', title: t('landing.pillar3Title') },
                ].map((pillar) => (
                  <div
                    key={pillar.num}
                    className="flex items-center gap-2.5 text-xs text-[#52525B] dark:text-[#A1A1AA]"
                  >
                    <span className="tabular-nums text-[#736E66] dark:text-[#8E8E98]">
                      {pillar.num}
                    </span>
                    <span className="h-px w-4 bg-[#18181B]/20 dark:bg-white/20" aria-hidden="true" />
                    <span className="font-medium text-[#18181B] dark:text-[#F4F4F5]">
                      {pillar.title}
                    </span>
                  </div>
                ))}
              </div>

              {/* Bottom-Right Corner Counter-Statement + Direct Piece Detail CTA */}
              <div className="absolute bottom-6 right-5 z-10 max-w-[88vw] text-right sm:bottom-9 sm:right-10">
                <p className="font-display-serif text-[length:var(--lp-sfs,44px)] font-normal leading-[1.06] tracking-[-0.025em] text-[#18181B] dark:text-[#F4F4F5]">
                  <span
                    ref={(el) => {
                      skyWordRefs.current[3] = el;
                    }}
                    className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                  >
                    {t('landing.sky2a')}
                  </span>{' '}
                  <span
                    ref={(el) => {
                      skyWordRefs.current[4] = el;
                    }}
                    className="inline-block"
                  >
                    {t('landing.sky2b')}
                  </span>{' '}
                  <span
                    ref={(el) => {
                      skyWordRefs.current[5] = el;
                    }}
                    className="inline-block text-[#736E66] dark:text-[#8E8E98]"
                  >
                    {t('landing.sky2c')}
                  </span>{' '}
                  <span
                    ref={(el) => {
                      skyWordRefs.current[6] = el;
                    }}
                    className="inline-block font-display-italic italic pr-[0.04em] tracking-normal"
                  >
                    {t('landing.sky2d')}
                  </span>
                </p>
                <div className="mt-3 sm:mt-4">
                  <Link
                    to={specimenItem.href}
                    className="group/btn pointer-events-auto inline-flex h-9 items-center gap-2 rounded-[10px] border border-[#18181B]/15 bg-white/88 px-3.5 text-xs font-medium text-[#18181B] backdrop-blur-sm transition-[background-color,border-color,transform] duration-200 hover:bg-white active:scale-[0.98] sm:h-10 sm:px-4 sm:text-sm dark:border-white/[0.14] dark:bg-white/[0.08] dark:text-[#F4F4F5] dark:hover:bg-white/[0.14]"
                  >
                    <span>{t('landing.specimenCta')}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </div>

            {/* Smooth Theme-Aware Veil bridging Act 3 -> Act 4 */}
            <div
              ref={blackoutRef}
              aria-hidden="true"
              style={{ opacity: 0 }}
              className="pointer-events-none absolute inset-0 z-20 bg-[#FAF9F7] motion-reduce:hidden dark:bg-[#0B0B0D]"
            />
          </div>
        </section>

        {/* ACT 4: ICONIC HORIZONTAL KINETIC MANIFESTO (connected word-by-word copy + follows Light/Dark theme) */}
        <section
          ref={manifestoRef}
          id="manifesto"
          aria-label={t('landing.navManifesto')}
          className="relative h-[300vh] border-t border-[#EAE8E3] bg-[#FAF9F7] text-[#18181B] sm:h-[340vh] motion-reduce:h-auto dark:border-white/[0.08] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]"
        >
          <div className="sticky top-0 h-[100svh] overflow-hidden bg-[#FAF9F7] motion-reduce:relative motion-reduce:h-auto motion-reduce:overflow-visible motion-reduce:px-6 motion-reduce:py-20 dark:bg-[#0B0B0D]">
            {/* Quiet Editorial Exhibition Header */}
            <div className="pointer-events-none absolute inset-x-5 top-[78px] z-10 flex items-center justify-between border-b border-[#18181B]/[0.09] pb-3 text-[11px] uppercase tracking-[0.15em] sm:inset-x-10 sm:top-[88px] motion-reduce:static motion-reduce:mb-8 dark:border-white/[0.08]">
              <span className="font-medium text-[#52525B] dark:text-[#A1A1AA]">
                04 · {t('landing.navManifesto')}
              </span>
              <span translate="no" className="text-[#736E66] dark:text-[#6B6B76]">
                {store.store_name} · ARCHIVE
              </span>
            </div>

            <div
              ref={manifestoTrackRef}
              className="absolute left-0 top-1/2 flex items-center gap-[0.3em] whitespace-nowrap font-display-serif text-[length:var(--lp-mfs,58px)] font-normal leading-none tracking-[-0.028em] text-[#18181B] will-change-transform motion-reduce:static motion-reduce:flex-wrap motion-reduce:whitespace-normal motion-reduce:!transform-none dark:text-white"
            >
              {/* Signature Two-Line Intro Block with 3 Non-Overlapping Framed Mini Tags */}
              <div className="relative mr-[0.32em] flex flex-col gap-[0.12em] py-[0.86em] text-[0.78em]">
                <div className="flex gap-[0.26em]">
                  {manifestoIntroLine1.map((item, idx) => (
                    <span
                      key={`mi1-${idx}`}
                      ref={registerReveal('word')}
                      className={`inline-flex ${
                        item.muted
                          ? 'text-[#8C877E] dark:text-[#6E7180]'
                          : 'text-[#18181B] dark:text-white'
                      }`}
                    >
                      {[...item.text].map((ch, ci) => (
                        <span
                          key={ci}
                          className="inline-block origin-bottom-left opacity-0 motion-reduce:opacity-100"
                        >
                          {ch === ' ' ? '\u00A0' : ch}
                        </span>
                      ))}
                    </span>
                  ))}
                </div>
                <div className="flex gap-[0.26em]">
                  {manifestoIntroLine2.map((item, idx) => (
                    <span
                      key={`mi2-${idx}`}
                      ref={registerReveal('word')}
                      className={`inline-flex ${
                        item.muted
                          ? 'text-[#8C877E] dark:text-[#6E7180]'
                          : 'text-[#18181B] dark:text-white'
                      }`}
                    >
                      {[...item.text].map((ch, ci) => (
                        <span
                          key={ci}
                          className="inline-block origin-bottom-left opacity-0 motion-reduce:opacity-100"
                        >
                          {ch === ' ' ? '\u00A0' : ch}
                        </span>
                      ))}
                    </span>
                  ))}
                </div>

                {/* 3 Non-Overlapping Editorial Mini-Tags Safely Padded Above & Below */}
                <span
                  ref={registerReveal('sticker', -4)}
                  style={{ backgroundColor: '#EFCEBE' }}
                  className="absolute left-0 top-0 inline-flex items-center rounded-[0.22em] border border-[#18181B]/[0.08] px-[0.65em] py-[0.3em] font-sans text-[0.28em] font-medium tracking-[-0.01em] text-[#18181B] opacity-0 shadow-[0_8px_20px_-6px_rgba(24,24,27,0.16)] will-change-transform motion-reduce:opacity-100 dark:border-transparent dark:shadow-[0_8px_20px_rgba(0,0,0,0.38)]"
                >
                  {t('landing.mTag1')}
                </span>
                <span
                  ref={registerReveal('sticker', 3)}
                  style={{ backgroundColor: '#E7D8C9' }}
                  className="absolute left-[46%] top-[-0.06em] inline-flex items-center rounded-[0.22em] border border-[#18181B]/[0.08] px-[0.65em] py-[0.3em] font-sans text-[0.28em] font-medium tracking-[-0.01em] text-[#18181B] opacity-0 shadow-[0_8px_20px_-6px_rgba(24,24,27,0.16)] will-change-transform motion-reduce:opacity-100 dark:border-transparent dark:shadow-[0_8px_20px_rgba(0,0,0,0.38)]"
                >
                  {t('landing.mTag2')}
                </span>
                <span
                  ref={registerReveal('sticker', -2.5)}
                  style={{ backgroundColor: '#C5D5DF' }}
                  className="absolute bottom-0 left-[10%] inline-flex items-center rounded-[0.22em] border border-[#18181B]/[0.08] px-[0.65em] py-[0.3em] font-sans text-[0.28em] font-medium tracking-[-0.01em] text-[#18181B] opacity-0 shadow-[0_8px_20px_-6px_rgba(24,24,27,0.16)] will-change-transform motion-reduce:opacity-100 dark:border-transparent dark:shadow-[0_8px_20px_rgba(0,0,0,0.38)]"
                >
                  {t('landing.mTag3')}
                </span>
              </div>

              {/* Connected Clause-by-Clause Ribbon Tokens (Medallions sit cleanly at clause boundaries!) */}
              {manifestoRibbonItems.map((item) => {
                if (item.kind === 'spark') {
                  return (
                    <span
                      key={item.id}
                      ref={registerReveal('sticker', 0)}
                      className="inline-block h-[0.36em] w-[0.36em] flex-none opacity-0 will-change-transform motion-reduce:opacity-100"
                    >
                      <SparkleIcon />
                    </span>
                  );
                }

                if (item.kind === 'medallion' && item.medallion) {
                  return (
                    <span
                      key={item.id}
                      ref={registerReveal('sticker', item.rot ?? 0)}
                      className={`inline-block flex-none opacity-0 will-change-transform motion-reduce:opacity-100 ${
                        item.medallion === 'label'
                          ? 'h-[0.7em] w-[1.18em]'
                          : 'h-[0.84em] w-[0.84em]'
                      }`}
                    >
                      <AtelierMedallion variant={item.medallion} />
                    </span>
                  );
                }

                if (item.kind === 'sticker') {
                  return (
                    <span
                      key={item.id}
                      ref={registerReveal('sticker', item.rot ?? 0)}
                      style={{ backgroundColor: item.bg }}
                      className="relative inline-flex flex-none items-center gap-[0.32em] rounded-[0.22em] border border-[#18181B]/[0.08] px-[0.68em] py-[0.34em] font-sans text-[0.42em] font-medium tracking-[-0.01em] text-[#18181B] opacity-0 shadow-[0_10px_24px_-8px_rgba(24,24,27,0.18)] will-change-transform motion-reduce:opacity-100 dark:border-transparent dark:shadow-[0_12px_28px_rgba(0,0,0,0.38)]"
                    >
                      {item.text}
                      <span
                        className="h-[0.22em] w-[0.22em] rounded-full bg-[#18181B]/65"
                        aria-hidden="true"
                      />
                    </span>
                  );
                }

                return (
                  <span
                    key={item.id}
                    ref={registerReveal('word')}
                    translate={item.noTranslate ? 'no' : undefined}
                    className={`inline-flex ${
                      item.muted
                        ? 'text-[#8C877E] dark:text-[#6E7180]'
                        : 'text-[#18181B] dark:text-white'
                    } ${item.italic ? 'font-display-italic italic pr-[0.04em] tracking-normal' : ''}`}
                  >
                    {[...(item.text ?? '')].map((ch, ci) => (
                      <span
                        key={ci}
                        className="inline-block origin-bottom-left opacity-0 motion-reduce:opacity-100"
                      >
                        {ch === ' ' ? '\u00A0' : ch}
                      </span>
                    ))}
                  </span>
                );
              })}

              <span className="inline-block w-[14vw] flex-none" aria-hidden="true" />
            </div>

            {/* Quiet Bottom Exhibition Progress Rail */}
            <div className="pointer-events-none absolute inset-x-5 bottom-6 z-10 flex items-center justify-between gap-4 border-t border-[#18181B]/[0.09] pt-3.5 sm:inset-x-10 sm:bottom-9 motion-reduce:hidden dark:border-white/[0.08]">
              <p className="max-w-[230px] truncate text-xs text-[#52525B] sm:max-w-md dark:text-[#8E8E98]">
                {t('landing.eyebrow')}
              </p>
              <div className="flex shrink-0 items-center gap-3">
                <span className="hidden text-[11px] uppercase tracking-[0.14em] text-[#736E66] sm:inline dark:text-[#6B6B76]">
                  {t('landing.scrollHint')}
                </span>
                <div className="h-[2px] w-24 overflow-hidden rounded-full bg-[#18181B]/[0.12] sm:w-36 dark:bg-white/[0.12]">
                  <div
                    ref={manifestoProgressRef}
                    style={{ transform: 'scaleX(0)' }}
                    className="h-full w-full origin-left bg-[#18181B]/75 will-change-transform dark:bg-[#F4F4F5]/80"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ACT 5: MINIMALIST EDITORIAL FINALE & ABOUT / STOREFRONT HANDOFF (follows user's Light/Dark theme) */}
        <footer className="border-t border-[#EAE8E3] bg-[#FAF9F7] px-4 py-20 text-[#18181B] sm:px-6 sm:py-28 lg:flex lg:min-h-[72svh] lg:flex-col lg:justify-center dark:border-white/[0.08] dark:bg-[#0B0B0D] dark:text-[#F4F4F5]">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-medium text-[#736E66] dark:text-[#8E8E98]">
              <span translate="no">{store.store_name}</span> · {t('landing.eyebrow')}
            </p>
            <h2 className="mt-4 font-display-serif text-3xl font-normal leading-[1.12] tracking-[-0.02em] text-[#18181B] sm:text-5xl dark:text-white">
              {t('landing.finaleTitle')}
            </h2>
            <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#52525B] sm:text-base dark:text-[#A1A1AA]">
              {t('landing.finaleDesc')}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/home"
                className="group/btn inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#18181B] px-6 text-sm font-medium text-white transition-[background-color,transform] duration-200 hover:bg-[#27272A] active:scale-[0.98] dark:bg-[#F4F4F5] dark:text-[#0B0B0D] dark:hover:bg-white"
              >
                <span>{t('landing.finalePrimaryCta')}</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover/btn:translate-x-0.5"
                  strokeWidth={1.6}
                  aria-hidden="true"
                />
              </Link>
              <Link
                to={user ? '/account' : '/login'}
                className="inline-flex h-11 items-center rounded-[10px] border border-[#E2DFD9] bg-white px-6 text-sm font-medium text-[#18181B] transition-[background-color,border-color,transform] duration-200 hover:border-[#D4D1C9] hover:bg-[#F3F1EC] active:scale-[0.98] dark:border-white/[0.16] dark:bg-white/[0.04] dark:text-[#F4F4F5] dark:hover:border-white/25 dark:hover:bg-white/[0.1]"
              >
                {user ? t('nav.account') : t('landing.finaleSignIn')}
              </Link>
            </div>

            <nav
              aria-label="Landing footer navigation"
              className="mt-16 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-[#EAE8E3] pt-8 text-xs text-[#736E66] dark:border-white/[0.08] dark:text-[#8E8E98]"
            >
              <Link to="/home" className="transition-colors hover:text-[#18181B] dark:hover:text-white">
                {t('nav.home')}
              </Link>
              <Link to="/products" className="transition-colors hover:text-[#18181B] dark:hover:text-white">
                {t('nav.collections')}
              </Link>
              <Link to="/about" className="transition-colors hover:text-[#18181B] dark:hover:text-white">
                {t('nav.about')}
              </Link>
              <Link to="/contact" className="transition-colors hover:text-[#18181B] dark:hover:text-white">
                {t('nav.contact')}
              </Link>
              {store.instagram_url && (
                <a
                  href={store.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[#18181B] dark:hover:text-white"
                >
                  Instagram
                </a>
              )}
              {store.tiktok_url && (
                <a
                  href={store.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-[#18181B] dark:hover:text-white"
                >
                  TikTok
                </a>
              )}
            </nav>

            <p className="mt-6 text-xs text-[#9C9A94] dark:text-[#6B6B76]">
              © {new Date().getFullYear()} {store.store_name}
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
