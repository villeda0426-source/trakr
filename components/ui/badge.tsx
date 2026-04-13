import { View, Text } from 'react-native';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ActionType } from '@/constants/theme';

type BadgeVariant =
  | ActionType
  | 'durable' | 'consumable'
  | 'active' | 'completed' | 'on_hold'
  | 'low_stock'
  | 'new' | 'good' | 'fair' | 'needs_repair';

// Static colored-pill map — these accent colors hold contrast on both themes
const staticBadgeMap: Record<string, { bg: string; text: string; label: string }> = {
  CHECK_IN:    { bg: '#DCFCE7', text: '#16A34A', label: 'Check In'    },
  CHECK_OUT:   { bg: '#FEF3C7', text: '#B45309', label: 'Check Out'   },
  RETURN:      { bg: '#DBEAFE', text: '#2563EB', label: 'Return'      },
  ADJUST:      { bg: '#F3F4F6', text: '#4B5563', label: 'Adjust'      },
  RESTOCK:     { bg: '#DCFCE7', text: '#16A34A', label: 'Restock'     },
  durable:     { bg: '#EDE9FE', text: '#7C3AED', label: 'Durable'     },
  consumable:  { bg: '#FEF3C7', text: '#B45309', label: 'Consumable'  },
  active:      { bg: '#DCFCE7', text: '#16A34A', label: 'Active'      },
  completed:   { bg: '#F3F4F6', text: '#4B5563', label: 'Completed'   },
  on_hold:     { bg: '#FEF3C7', text: '#B45309', label: 'On Hold'     },
  new:         { bg: '#DCFCE7', text: '#16A34A', label: 'New'         },
  good:        { bg: '#DBEAFE', text: '#2563EB', label: 'Good'        },
  fair:        { bg: '#FEF3C7', text: '#B45309', label: 'Fair'        },
};

type BadgeProps = {
  variant: string;
  label?: string;
  size?: 'sm' | 'md';
};

export function Badge({ variant, label, size = 'md' }: BadgeProps) {
  const C = useTheme();

  // Dynamic entries that depend on theme (error-colored)
  const dynamicMap: Record<string, { bg: string; text: string; label: string }> = {
    low_stock:    { bg: C.errorLight,   text: C.error,   label: 'Low Stock'    },
    needs_repair: { bg: C.errorLight,   text: C.error,   label: 'Needs Repair' },
  };

  const style =
    dynamicMap[variant] ??
    staticBadgeMap[variant] ??
    { bg: C.surface, text: C.textSecondary, label: variant };

  const displayLabel = label ?? style.label;
  const fontSize  = size === 'sm' ? 11 : 12;
  const paddingH  = size === 'sm' ? 6  : 8;
  const paddingV  = size === 'sm' ? 2  : 4;

  return (
    <View
      style={{
        backgroundColor: style.bg,
        borderRadius: Radius.full,
        paddingHorizontal: paddingH,
        paddingVertical: paddingV,
        alignSelf: 'flex-start',
      }}
    >
      <Text style={{ color: style.text, fontSize, fontWeight: '600' }}>{displayLabel}</Text>
    </View>
  );
}
