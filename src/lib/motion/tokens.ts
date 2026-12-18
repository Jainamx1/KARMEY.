export const MOTION_DURATIONS = {
  fast: 0.16,
  base: 0.28,
  slow: 0.45,
  celebrate: 0.7,
} as const;

export const MOTION_EASINGS = {
  easeOutExpo: [0.16, 1, 0.3, 1] as const,
  springSnappy: { type: 'spring' as const, stiffness: 420, damping: 28 },
  springGentle: { type: 'spring' as const, stiffness: 260, damping: 24 },
};

export const PAGE_TRANSITION_VARIANTS = {
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
};

export const STAGGER_CONTAINER = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

export const STAGGER_ITEM = {
  hidden: { opacity: 0, y: 14, scale: 0.98 },
  show: { opacity: 1, y: 0, scale: 1 },
};
