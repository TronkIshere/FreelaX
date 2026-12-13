import type { HTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { KineticMotionContext, kineticVariants, useKineticFocus, useKineticMotion } from './motion';
import { surfaceClasses, type KineticSurface } from './palette';

type RegionProps = Pick<HTMLAttributes<HTMLElement>, 'id' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'>;

export function KineticCard({ as = 'article', children, variant = 'cream', depth = 'regular', motion: allowMotion = true,
  className = '', ...region }: RegionProps & {
  as?: 'article' | 'section' | 'div'; children: ReactNode; variant?: KineticSurface;
  depth?: 'regular' | 'compact'; motion?: boolean; className?: string;
}) {
  const { enabled, transition } = useKineticMotion(allowMotion);
  const { focused, ...focus } = useKineticFocus();
  const Surface = as === 'section' ? motion.section : as === 'div' ? motion.div : motion.article;
  return <KineticMotionContext.Provider value={enabled}>
    <Surface {...region} {...focus} className={`ku-card relative min-w-0 [border-width:2px] border-solid border-ink [border-radius:0] [box-shadow:6px_6px_0_var(--color-ink)] p-6 [&:where(.ku-card--compact)]:[box-shadow:3px_3px_0_var(--color-ink)] [&_:is(h1,_h2,_h3)]:text-[color:inherit] [&>p]:text-[color:inherit] [&_:is(a,_button,_summary):focus-visible]:[outline-width:3px] [&_:is(a,_button,_summary):focus-visible]:[outline-style:solid] [&_:is(a,_button,_summary):focus-visible]:outline-ink [&_:is(a,_button,_summary):focus-visible]:[outline-offset:4px] [&.ku-surface--vermilion_:is(a,_button,_summary):focus-visible]:outline-cream [&.ku-surface--cobalt_:is(a,_button,_summary):focus-visible]:outline-cream motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]! motion-reduce:[:is(&)]:[box-shadow:6px_6px_0_var(--color-ink)]! motion-reduce:[:is(&:where(.ku-card--compact))]:[box-shadow:3px_3px_0_var(--color-ink)]! ku-card--${depth} ${surfaceClasses[variant]} ${className}`}
      data-motion={enabled ? 'on' : 'off'} initial={false} variants={kineticVariants(depth === 'compact' ? 'compactCard' : 'card', enabled)}
      animate={enabled && focused ? 'active' : 'rest'} whileHover={enabled ? 'active' : undefined}
      transition={transition}>{children}</Surface>
  </KineticMotionContext.Provider>;
}

// Functional direction. The surrounding link/button must carry the real accessible action label.
// With active omitted, it inherits a motion parent's rest/active variants.
export function KineticActionArrow({ active, motion: allowMotion = true, className = '' }: {
  active?: boolean; motion?: boolean; className?: string;
}) {
  const { enabled, transition } = useKineticMotion(allowMotion);
  return <motion.span className={'ku-action-arrow inline-flex items-center align-middle shrink-0 motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]! [.overview-attention_.button_&]:text-acid [.overview-attention_.button-secondary_&]:text-ink [.overview-ledger-heading_&_svg]:w-[18px] [.overview-ledger-heading_&_svg]:h-[18px] [.overview-row-arrow_&_svg]:w-[22px] [.overview-row-arrow_&_svg]:h-[22px] [.overview-row-arrow_&_svg]:[stroke-width:1.8] [.explore-search-button_&]:text-acid [.explore-filter-actions_&]:text-acid [.explore-job-action_&]:text-acid [.explore-job-action_&_svg]:w-6 [.explore-job-action_&_svg]:h-6 [.applications-status-rail_&_svg]:w-5 [.applications-status-rail_&_svg]:h-5 [.applications-record-action_.button_&]:text-acid [.applications-record-action_&_svg]:w-6 [.applications-record-action_&_svg]:h-6 [.my-work-next_.button_&]:text-acid [.my-work-next_&_svg]:w-6 [.my-work-next_&_svg]:h-6 [.client-job-next_.button_&]:text-acid [.client-job-next_&_svg]:w-6 [.client-job-next_&_svg]:h-6 [.candidate-select_&]:text-acid [.candidate-actions_&]:[transition:transform_.16s_ease-out] [.candidate-actions_:is(a,_button):is(:hover,_:focus-visible)_&]:[transform:translateX(4px)] motion-reduce:[.candidate-actions_&]:[transform:none]! motion-reduce:[.candidate-actions_&]:[transition:none] ' + className} aria-hidden="true" data-motion={enabled ? 'on' : 'off'}
    initial={false} variants={kineticVariants('arrow', enabled)}
    animate={active === undefined ? undefined : enabled && active ? 'active' : 'rest'} transition={transition}>
    <ArrowRight size={28} strokeWidth={2} focusable="false" />
  </motion.span>;
}

export function KineticLedgerRow({ title, thumbnail, metadata, status, value, action, attention = false,
  motion: allowMotion = true, className = '', ...region }: RegionProps & {
  title: ReactNode; thumbnail?: ReactNode; metadata?: ReactNode; status?: ReactNode;
  value?: ReactNode; action?: ReactNode; attention?: boolean; motion?: boolean; className?: string;
}) {
  const { enabled, transition } = useKineticMotion(allowMotion);
  const { focused, ...focus } = useKineticFocus();
  return <KineticMotionContext.Provider value={enabled}>
    <motion.li {...region} {...focus} className={`${thumbnail != null ? 'ku-ledger-row ku-ledger-row--illustrated relative grid items-center gap-4 p-[16px_0] m-0 [list-style:none] [border-bottom-width:1.5px] [border-bottom-style:solid] border-b-ink [border-radius:0] bg-[color:transparent] [box-shadow:none] grid-cols-[56px_minmax(0,_1fr)_auto] [&[data-attention]::before]:[content:""] [&[data-attention]::before]:absolute [&[data-attention]::before]:top-0 [&[data-attention]::before]:left-0 [&[data-attention]::before]:w-8 [&[data-attention]::before]:h-[3px] [&[data-attention]::before]:bg-cobalt [&_:is(a,_button):focus-visible]:[outline-width:3px] [&_:is(a,_button):focus-visible]:[outline-style:solid] [&_:is(a,_button):focus-visible]:outline-cobalt [&_:is(a,_button):focus-visible]:[outline-offset:4px] motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!' : 'ku-ledger-row relative grid grid-cols-[minmax(0,_1fr)_auto] items-center gap-4 p-[16px_0] m-0 [list-style:none] [border-bottom-width:1.5px] [border-bottom-style:solid] border-b-ink [border-radius:0] bg-[color:transparent] [box-shadow:none] [&[data-attention]::before]:[content:""] [&[data-attention]::before]:absolute [&[data-attention]::before]:top-0 [&[data-attention]::before]:left-0 [&[data-attention]::before]:w-8 [&[data-attention]::before]:h-[3px] [&[data-attention]::before]:bg-cobalt [&_:is(a,_button):focus-visible]:[outline-width:3px] [&_:is(a,_button):focus-visible]:[outline-style:solid] [&_:is(a,_button):focus-visible]:outline-cobalt [&_:is(a,_button):focus-visible]:[outline-offset:4px] motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!'} ${className}`}
      data-attention={attention ? 'true' : undefined} data-motion={enabled ? 'on' : 'off'} initial={false}
      variants={kineticVariants('ledger', enabled)} animate={enabled && focused ? 'active' : 'rest'}
      whileHover={enabled ? 'active' : undefined} transition={transition}>
      {thumbnail != null && <motion.span className="ku-ledger-thumbnail block leading-0 motion-reduce:[transform:none]! motion-reduce:[transition:none]! motion-reduce:animate-[none]!" aria-hidden="true"
        variants={kineticVariants('thumbnail', enabled)} transition={transition}>{thumbnail}</motion.span>}
      <div className="min-w-0">
        <div className="text-[18px] font-[750] leading-[1.3] wrap-anywhere [&>a]:[text-decoration:none] [&>a:hover]:[text-decoration:underline] [&>a:hover]:[text-underline-offset:3px] [.overview-row_&]:text-[17px] [.overview-row_&]:leading-[1.25]">{title}</div>
        {(metadata != null || status != null || value != null) && <div className="ku-ledger-facts flex flex-wrap items-baseline gap-[4px_12px] mt-2 text-[13px] leading-[1.5] [.overview-row_&]:gap-[5px_10px] [.overview-row_&]:text-[14px] [.explore-job-row_&]:gap-[10px_14px] [.explore-job-row_&]:text-[14px] [.explore-job-row_&]:mt-[14px] [.applications-ledger-row_&]:mt-[10px] [.my-work-ledger-row_&]:text-[15px] [.my-work-ledger-row_&]:leading-[1.5] [.my-work-ledger-row_&]:gap-[10px_18px] [.client-job-ledger-row_&]:text-[15px] [.client-job-ledger-row_&]:leading-[1.5] [.client-job-ledger-row_&]:gap-[10px_18px]">
          {status != null && <span className="ku-ledger-status">{status}</span>}
          {value != null && <span className="ku-ledger-value font-[650] [.overview-row_&]:text-soft-ink [.overview-row_&]:font-[500] [.overview-row_&]:[font-variant-numeric:tabular-nums]">{value}</span>}
          {metadata != null && <span className="ku-ledger-metadata text-soft-ink wrap-anywhere [.overview-row_&]:text-[14px] [.explore-job-row_&]:flex [.explore-job-row_&]:flex-wrap [.explore-job-row_&]:gap-[8px_14px] [.applications-ledger-row_&]:w-full [.my-work-ledger-row_&]:w-full [.client-job-ledger-row_&]:w-full">{metadata}</span>}
        </div>}
      </div>
      {action != null && <span className="ku-ledger-action [justify-self:end] from-761-upto-1120:[.explore-job-row_&]:col-[2] from-761-upto-1120:[.explore-job-row_&]:justify-self-stretch">{action}</span>}
    </motion.li>
  </KineticMotionContext.Provider>;
}
