import { View, Text } from 'react-native';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ActionType } from '@/constants/theme';

type BadgeVariant =
  | ActionType
  | 'durable' | 'consumable'
  | 'active' | 'completed' | 'on_hold'
  | 'low_stock' | 'gps_active' | 'gps_stale'
  | 'new' | 'good' | 'fair' | 'needs_repair';

// Static colored-pill map — neutral black/white palette, status colors kept
const staticBadgeMap: Record<string, { bg: string; text: string; label: string }> = {
  CHECK_IN:    { bg: '#DCFCE7', text: '#16A34A', label: 'Check In'    },
  CHECK_OUT:   { bg: '#F5F5F5', text: '#333333', label: 'Check Out'   },
  RETURN:      { bg: '#EBEBEB', text: '#333333', label: 'Return'      },
  ADJUST:      { bg: '#F3F4F6', text: '#4B5563', label: 'Adjust'      },
  RESTOCK:     { bg: '#DCFCE7', text: '#16A34A', label: 'Restock'     },
  durable:     { bg: '#F0F0F0', text: '#333333', label: 'Durable'     },
  consumable:  { bg: '#E8E8E8', text: '#444444', label: 'Consumable'  },
  active:      { bg: '#DCFCE7', text: '#16A34A', label: 'Active'      },
  completed:   { bg: '#F3F4F6', text: '#4B5563', label: 'Completed'   },
  on_hold:     { bg: '#F5F5F5', text: '#555555', label: 'On Hold'     },
  gps_active:  { bg: '#DCFCE7', text: '#16A34A', label: 'GPS Active'  },
  gps_stale:   { bg: '#F3F4F6', text: '#6B7280', label: 'GPS Stale'   },
  new:         { bg: '#DCFCE7', text: '#16A34A', label: 'New'         },
  good:        { bg: '#F5F5F5', text: '#333333', label: 'Good'        },
  fair:        { bg: '#F5F5F5', text: '#555555', label: 'Fair'        },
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
