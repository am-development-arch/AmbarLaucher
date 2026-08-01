import type { Transition, Variants } from 'framer-motion';

const EASE = [0.4, 0, 0.2, 1] as const;

export const transition = {
  fast: { duration: 0.15, ease: EASE } satisfies Transition,
  base: { duration: 0.2, ease: EASE } satisfies Transition,
  slow: { duration: 0.3, ease: EASE } satisfies Transition,
};

/** Opacity-only entrance — pages, modals, overlays */
export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: transition.base },
  exit: { opacity: 0, transition: transition.fast },
};

/** Slight upward slide + fade — lists, cards, dropdowns */
export const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: transition.base },
  exit: { opacity: 0, y: 4, transition: transition.fast },
};

/** Subtle scale on hover/tap — buttons, interactive cards */
export const hoverScale = {
  rest: { scale: 1 },
  hover: { scale: 1.02, transition: transition.fast },
  tap: { scale: 0.98, transition: transition.fast },
} satisfies Variants;

/** Stagger children — grids, nav groups */
export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.05, delayChildren: 0.04 },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 6 },
  visible: { opacity: 1, y: 0, transition: transition.base },
};
