// ── Brand / semantic colors (same in both themes) ────────────────────────────
const brand = {
  success:      '#22C55E',
  warning:      '#F59E0B',
  error:        '#EF4444',
  checkIn:      '#22C55E',
  lowStock:     '#EF4444',
  textInverse:  '#FFFFFF',  // used only for danger (red) buttons
} as const;

// ── Light theme ───────────────────────────────────────────────────────────────
export const lightColors = {
  ...brand,
  navy:          '#000000',   // header/button bg — black
  navyLight:     '#222222',
  navyMuted:     '#444444',
  orange:        '#000000',   // accent / active state — black
  orangeLight:   '#333333',
  orangeMuted:   '#777777',
  returnColor:   '#000000',   // was blue — now black
  checkOut:      '#000000',   // was orange — now black
  background:    '#FFFFFF',
  surface:       '#F5F5F5',
  border:        '#E0E0E0',
  successLight:  '#DCFCE7',
  warningLight:  '#FEF3C7',
  errorLight:    '#FEE2E2',
  textPrimary:   '#000000',
  textSecondary: '#555555',
  textMuted:     '#9CA3AF',
} as const;

// ── Dark theme ────────────────────────────────────────────────────────────────
export const darkColors = {
  ...brand,
  navy:          '#111111',   // header/button bg — near-black
  navyLight:     '#1C1C1C',
  navyMuted:     '#8892A4',
  orange:        '#FFFFFF',   // accent / active state — white
  orangeLight:   '#E0E0E0',
  orangeMuted:   '#AAAAAA',
  returnColor:   '#FFFFFF',   // was blue — now white
  checkOut:      '#FFFFFF',   // was orange — now white
  background:    '#111111',
  surface:       '#1C1C1C',
  border:        '#2C2C2C',
  successLight:  '#052E16',
  warningLight:  '#422006',
  errorLight:    '#450A0A',
  textPrimary:   '#FFFFFF',
  textSecondary: '#AAAAAA',
  textMuted:     '#666666',
} as const;

// ── Backward-compat alias ─────────────────────────────────────────────────────
export const Colors = lightColors;
// Use a mapped type so each key is `string`, allowing dark/light values to differ
export type ThemeColors = { [K in keyof typeof lightColors]: string };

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

// Action pill colors — neutral palette, no orange or blue
export const ActionColors: Record<ActionType, { bg: string; text: string; label: string }> = {
  CHECK_IN:  { bg: '#DCFCE7', text: '#16A34A', label: 'Check In'  },
  CHECK_OUT: { bg: '#F5F5F5', text: '#333333', label: 'Check Out' },
  RETURN:    { bg: '#EBEBEB', text: '#333333', label: 'Return'    },
  ADJUST:    { bg: '#F3F4F6', text: '#4B5563', label: 'Adjust'    },
  RESTOCK:   { bg: '#DCFCE7', text: '#16A34A', label: 'Restock'   },
};

// Categories updated for General Contractor use
export const CategoryList = [
  'Tools & Equipment',
  'Ladders & Scaffolding',
  'Lumber & Framing',
  'Drywall',
  'Rough Carpentry',
  'Fasteners & Hardware',
  'Safety Equipment',
  'Cleaning Supplies',
  'Consumables',
  'Miscellaneous',
];
export const UnitList = ['Each', 'Box', 'Bag', 'Gallon', 'Roll', 'Set', 'Pair', 'Other'];
export const ConditionList = [
  { value: 'new',          label: 'New'          },
  { value: 'good',         label: 'Good'         },
  { value: 'fair',         label: 'Fair'         },
  { value: 'needs_repair', label: 'Needs Repair' },
];
