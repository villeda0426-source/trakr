// ── Brand / semantic colors (same in both themes) ────────────────────────────
const brand = {
  navy:         '#0A1628',
  navyLight:    '#1A2E4A',
  orange:       '#E87722',   // Nacional Group brand orange
  orangeLight:  '#FF8F3E',
  orangeMuted:  '#F2A06A',
  success:      '#22C55E',
  warning:      '#F59E0B',
  error:        '#EF4444',
  returnColor:  '#3B82F6',
  checkIn:      '#22C55E',
  checkOut:     '#E87722',
  lowStock:     '#EF4444',
  textInverse:  '#FFFFFF',
} as const;

// ── Light theme ───────────────────────────────────────────────────────────────
export const lightColors = {
  ...brand,
  navyMuted:    '#2D4A6E',
  background:   '#FFFFFF',   // pure white page bg
  surface:      '#F5F5F5',   // light-gray cards / inputs
  border:       '#E0E0E0',
  successLight: '#DCFCE7',
  warningLight: '#FEF3C7',
  errorLight:   '#FEE2E2',
  textPrimary:  '#111111',
  textSecondary:'#555555',
  textMuted:    '#9CA3AF',
} as const;

// ── Dark theme ────────────────────────────────────────────────────────────────
export const darkColors = {
  ...brand,
  navyMuted:    '#8892A4',
  background:   '#0D0E13',
  surface:      '#1C1F2E',
  border:       '#2A2D3E',
  successLight: '#052E16',
  warningLight: '#422006',
  errorLight:   '#450A0A',
  textPrimary:  '#F0F2F8',
  textSecondary:'#8892A4',
  textMuted:    '#4E5668',
} as const;

// ── Backward-compat alias ─────────────────────────────────────────────────────
export const Colors = lightColors;
export type ThemeColors = typeof lightColors;

// ── Non-color constants ───────────────────────────────────────────────────────
export const Spacing = {
  xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32,
} as const;

export const Radius = {
  sm: 8, md: 12, lg: 16, xl: 20, full: 9999,
} as const;

// Typography has no color baked in — components set color via useTheme()
export const Typography = {
  h1:        { fontSize: 28, fontWeight: '700' as const },
  h2:        { fontSize: 22, fontWeight: '700' as const },
  h3:        { fontSize: 18, fontWeight: '600' as const },
  h4:        { fontSize: 15, fontWeight: '600' as const },
  body:      { fontSize: 15, fontWeight: '400' as const },
  bodySmall: { fontSize: 13, fontWeight: '400' as const },
  caption:   { fontSize: 12, fontWeight: '400' as const },
  label:     { fontSize: 13, fontWeight: '500' as const },
  button:    { fontSize: 15, fontWeight: '600' as const },
} as const;

export const Shadow = {
  sm: '0 1px 3px rgba(0,0,0,0.08)',
  md: '0 2px 8px rgba(0,0,0,0.10)',
  lg: '0 4px 16px rgba(0,0,0,0.12)',
} as const;

export type ActionType = 'CHECK_IN' | 'CHECK_OUT' | 'RETURN' | 'ADJUST' | 'RESTOCK';

// Action pill colors — static colored pills; contrast holds on both themes
export const ActionColors: Record<ActionType, { bg: string; text: string; label: string }> = {
  CHECK_IN:  { bg: '#DCFCE7', text: '#16A34A', label: 'Check In'  },
  CHECK_OUT: { bg: '#FEF3C7', text: '#B45309', label: 'Check Out' },
  RETURN:    { bg: '#DBEAFE', text: '#2563EB', label: 'Return'    },
  ADJUST:    { bg: '#F3F4F6', text: '#4B5563', label: 'Adjust'    },
  RESTOCK:   { bg: '#DCFCE7', text: '#16A34A', label: 'Restock'   },
};

export const CategoryList = [
  'Tools', 'Ladders', 'Electrical', 'Plumbing', 'Cleaning Supplies',
  'Safety Equipment', 'Fasteners', 'Lumber', 'Consumables', 'Other',
];
export const UnitList = ['Each', 'Box', 'Bag', 'Gallon', 'Roll', 'Set', 'Pair', 'Other'];
export const ConditionList = [
  { value: 'new',          label: 'New'          },
  { value: 'good',         label: 'Good'         },
  { value: 'fair',         label: 'Fair'         },
  { value: 'needs_repair', label: 'Needs Repair' },
];
