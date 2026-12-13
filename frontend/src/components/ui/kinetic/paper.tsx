import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { kineticVariants, useKineticMotion } from './motion';
import { kineticPalette, stableSeed, surfaceClasses, type KineticAccent, type KineticSurface } from './palette';

// An empty overlay: it cannot wrap text, inputs, or amounts in a textured surface.
export function PrintTexture({ className = '' }: { className?: string }) {
  return <span className={'ku-print-texture absolute inset-0 pointer-events-none opacity-[.07] [background-image:radial-gradient(var(--color-ink)_.7px,_transparent_.7px)] [background-size:5px_5px] ' + className} aria-hidden="true" />;
}

export function CutPaperShape({ variant = 'rectangle', accent = 'cobalt', size = 'md', rotation = 0,
  texture = false, className = '' }: {
  variant?: 'rectangle' | 'notch' | 'fold' | 'strip'; accent?: KineticAccent;
  size?: 'sm' | 'md' | 'lg'; rotation?: -6 | -3 | 0 | 3 | 6; texture?: boolean; className?: string;
}) {
  return <span className={`ku-paper relative inline-block align-middle w-30 h-25 pointer-events-none [&:where(.ku-paper--sm)]:w-16 [&:where(.ku-paper--sm)]:h-[54px] [&:where(.ku-paper--lg)]:w-45 [&:where(.ku-paper--lg)]:h-[150px] [&:where(.ku-paper--rectangle)]:[clip-path:polygon(1%_3%,_98%_0,_100%_97%,_0_100%)] [&:where(.ku-paper--notch)]:[clip-path:polygon(0_0,_100%_2%,_86%_35%,_100%_93%,_4%_100%)] [&:where(.ku-paper--strip)]:h-5 [&:where(.ku-paper--strip)]:[clip-path:polygon(0_9%,_97%_0,_100%_90%,_2%_100%)] [&:where(.ku-paper--fold)]:[clip-path:polygon(0_0,_80%_0,_100%_24%,_100%_100%,_0_100%)] [&:where(.ku-paper--fold)::before]:[content:''] [&:where(.ku-paper--fold)::before]:absolute [&:where(.ku-paper--fold)::before]:top-0 [&:where(.ku-paper--fold)::before]:right-0 [&:where(.ku-paper--fold)::before]:w-[20%] [&:where(.ku-paper--fold)::before]:h-[24%] [&:where(.ku-paper--fold)::before]:bg-cream [&:where(.ku-paper--fold)::before]:[border-width:1.5px] [&:where(.ku-paper--fold)::before]:border-solid [&:where(.ku-paper--fold)::before]:border-ink [.action-poster_&]:absolute [.action-poster_&]:w-auto [.action-poster_&]:h-auto ku-paper--${variant} ku-paper--${size} ${className}`}
    style={{ backgroundColor: kineticPalette[accent], transform: `rotate(${rotation}deg)` }} aria-hidden="true">
    {texture && <PrintTexture />}
  </span>;
}

type ThumbnailVariant = 'slash' | 'steps' | 'split' | 'fold';
const thumbnailVariants: ThumbnailVariant[] = ['slash', 'steps', 'split', 'fold'];
const thumbnailAccents: KineticSurface[] = ['cobalt', 'vermilion', 'acid', 'mint'];
const thumbnailPaths = {
  // One paper-band / folded-corner grammar, with controlled changes in angle and crop.
  slash: ['M-5 42L69 0L76 16L4 60Z', 'M32 47L59 25L73 63Z'],
  steps: ['M-5 48L67 5L76 24L3 65Z', 'M-3 2L27 2L9 29Z'],
  split: ['M-6 31L67 -4L75 14L2 50Z', 'M38 42L67 26L68 66Z'],
  fold: ['M-5 39L68 0L75 20L3 60Z', 'M-3 7L30 3L12 32Z'],
};

export function KineticThumbnail({ identity, variant, texture = false, className = '' }: {
  identity: string; variant?: ThumbnailVariant; texture?: boolean; className?: string;
}) {
  // Identity stays stable when a server list is reordered. It is not a status or illustration of the job.
  const index = variant ? thumbnailVariants.indexOf(variant) : stableSeed(identity) % thumbnailVariants.length;
  const selected = thumbnailVariants[index];
  const paths = thumbnailPaths[selected];
  return <span className={'ku-thumbnail relative inline-block w-14 [aspect-ratio:1] align-middle overflow-hidden [clip-path:polygon(1%_2%,_96%_0,_100%_96%,_0_100%)] [&>svg]:block [&>svg]:w-full [&>svg]:h-full from-761-upto-1120:[.overview-row_&]:w-12 ' + className} data-variant={selected} aria-hidden="true">
    <svg viewBox="0 0 64 64" focusable="false">
      <path fill={kineticPalette[thumbnailAccents[index]]} d="M1 2L61 0L64 61L0 64Z" />
      <path fill={kineticPalette.cream} d={paths[0]} />
      <path fill={kineticPalette.ink} d={paths[1]} />
    </svg>
    {texture && <PrintTexture />}
  </span>;
}

export function TapeSticker({ children, variant = 'acid', rotation = -2, motion: allowMotion = true, className = '' }: {
  children: ReactNode; variant?: 'acid' | 'cream' | 'cobalt' | 'vermilion'; rotation?: -2 | -1 | 0 | 1 | 2;
  motion?: boolean; className?: string;
}) {
  const { enabled, transition } = useKineticMotion(allowMotion);
  return <span className={'ku-tape inline-block max-w-full [.overview-ledger-heading_&]:relative [.overview-ledger-heading_&]:z-1 [.job-editor-preview-paper>&]:[justify-self:start] upto-1100:[.job-editor-preview-paper>&]:col-[1_/_-1] ' + className} style={{ transform: `rotate(${rotation}deg)` }}>
    <motion.span className={`ku-label inline-block max-w-full p-[5px_9px] [border-width:1.5px] border-solid border-ink [border-radius:0] text-[13px] leading-[1.3] font-[750] wrap-anywhere motion-reduce:[.ku-tape>&]:[transform:none]! motion-reduce:[.ku-tape>&]:[transition:none]! motion-reduce:[.ku-tape>&]:animate-[none]! [.overview-attention-heading_&]:p-[6px_12px] [.overview-attention-heading_&]:text-[15px] [.overview-attention-heading_&]:font-[800] [.overview-attention-heading_&]:tracking-[.02em] [.overview-job-facts_&]:text-[14px] [.poster-tab_&]:w-19 [.poster-tab_&]:h-[26px] [.poster-tab_&]:p-0 [.overview-ledger-heading_&]:text-[24px] [.overview-ledger-heading_&]:font-[800] [.overview-ledger-heading_&]:p-[3px_8px] [.overview-row_&]:p-[3px_6px] [.overview-row_&]:text-[14px] from-761-upto-1120:[.overview-ledger-heading_&]:text-[22px] [.explore-filters_&]:inline-flex [.explore-filters_&]:items-center [.explore-filters_&]:gap-2 [.explore-filters_&]:text-[19px] [.explore-filters_&]:p-[7px_11px] [.applications-filter_&]:flex [.applications-filter_&]:items-center [.applications-filter_&]:gap-2 [.applications-filter_&]:text-[21px] [.applications-filter_&]:p-[7px_9px] [.my-work-primary-record_&]:p-[6px_10px] [.client-job-primary-record_&]:p-[6px_10px] ${surfaceClasses[variant]}`} data-motion={enabled ? 'on' : 'off'}
      initial={false} variants={kineticVariants('sticker', enabled)} whileHover={enabled ? 'active' : undefined}
      transition={transition}>{children}</motion.span>
  </span>;
}

export function KineticLabel({ children, variant = 'acid', className = '' }: {
  children: ReactNode; variant?: KineticSurface; className?: string;
}) {
  return <span className={`ku-label inline-block max-w-full p-[5px_9px] [border-width:1.5px] border-solid border-ink [border-radius:0] text-[13px] leading-[1.3] font-[750] wrap-anywhere motion-reduce:[.ku-tape>&]:[transform:none]! motion-reduce:[.ku-tape>&]:[transition:none]! motion-reduce:[.ku-tape>&]:animate-[none]! [.overview-attention-heading_&]:p-[6px_12px] [.overview-attention-heading_&]:text-[15px] [.overview-attention-heading_&]:font-[800] [.overview-attention-heading_&]:tracking-[.02em] [.overview-job-facts_&]:text-[14px] [.poster-tab_&]:w-19 [.poster-tab_&]:h-[26px] [.poster-tab_&]:p-0 [.overview-ledger-heading_&]:text-[24px] [.overview-ledger-heading_&]:font-[800] [.overview-ledger-heading_&]:p-[3px_8px] [.overview-row_&]:p-[3px_6px] [.overview-row_&]:text-[14px] from-761-upto-1120:[.overview-ledger-heading_&]:text-[22px] [.explore-filters_&]:inline-flex [.explore-filters_&]:items-center [.explore-filters_&]:gap-2 [.explore-filters_&]:text-[19px] [.explore-filters_&]:p-[7px_11px] [.applications-filter_&]:flex [.applications-filter_&]:items-center [.applications-filter_&]:gap-2 [.applications-filter_&]:text-[21px] [.applications-filter_&]:p-[7px_9px] [.my-work-primary-record_&]:p-[6px_10px] [.client-job-primary-record_&]:p-[6px_10px] ${surfaceClasses[variant]} ${className}`}>{children}</span>;
}
