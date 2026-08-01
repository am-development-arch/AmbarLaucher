import type { LucideProps } from 'lucide-react';

/** Consistent Lucide stroke across the entire UI */
export const ICON_STROKE = 1.75;

export const ICON_SIZE = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 28,
} as const;

export type IconSize = keyof typeof ICON_SIZE;

/** Spread onto any Lucide icon: `<Play {...iconProps()} />` */
export function iconProps(size: IconSize = 'md'): Pick<LucideProps, 'size' | 'strokeWidth'> {
  return {
    size: ICON_SIZE[size],
    strokeWidth: ICON_STROKE,
  };
}

/** Tailwind class for icon dimensions matching ICON_SIZE */
export function iconClass(size: IconSize = 'md'): string {
  const map: Record<IconSize, string> = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6',
    xl: 'w-7 h-7',
  };
  return map[size];
}
