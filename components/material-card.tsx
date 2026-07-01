import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Badge } from '@/components/ui/badge';
import type { Material } from '@/lib/supabase';

type MaterialCardProps = {
  material: Material;
  onPress?: () => void;
};

export function MaterialCard({ material, onPress }: MaterialCardProps) {
  const C = useTheme();
  const router = useRouter();
  const isLowStock = material.available_quantity <= material.low_stock_threshold;
  const hasGpsTracker = material.tracking_type === 'GPS_TRACKER';
  const lastSeenAt = material.last_seen_at ? new Date(material.last_seen_at) : null;
  const isGpsStale = hasGpsTracker && (!lastSeenAt || Date.now() - lastSeenAt.getTime() > 24 * 60 * 60 * 1000);

  const handlePress = () => {
    if (onPress) onPress();
    else router.push(`/(app)/material/${material.id}`);
  };

  return (
    <Pressable
      onPress={handlePress}
      style={({ pressed }) => ({
        backgroundColor: C.surface,
        borderRadius: Radius.lg,
        padding: 14,
        boxShadow: Shadow.sm,
        opacity: pressed ? 0.9 : 1,
        borderWidth: isLowStock ? 1.5 : 0,
        borderColor: isLowStock ? C.error : 'transparent',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
      })}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: Radius.md,
          backgroundColor: C.border,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 22 }}>{getCategoryIcon(material.category)}</Text>
      </View>

      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: C.textPrimary, flex: 1 }} numberOfLines={1}>
            {material.name}
          </Text>
          {isLowStock && <Badge variant="low_stock" size="sm" />}
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Badge variant={material.material_type.toLowerCase()} size="sm" />
          {hasGpsTracker && (
            <View style={{
              borderWidth: 1,
              borderColor: isGpsStale ? C.textMuted : C.success,
              borderRadius: Radius.full,
              paddingHorizontal: 6,
              paddingVertical: 2,
            }}>
              <Text style={{ fontSize: 11, fontWeight: '600', color: isGpsStale ? C.textMuted : C.success }}>
                {isGpsStale ? '○ GPS' : '● GPS'}
              </Text>
            </View>
          )}
          {material.location && (
            <Text style={{ fontSize: 12, color: C.textMuted }}>📍 {material.location}</Text>
          )}
        </View>
      </View>

      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <Text style={{ fontSize: 18, fontWeight: '700', color: isLowStock ? C.error : C.textPrimary, fontVariant: ['tabular-nums'] }}>
          {material.available_quantity}
        </Text>
        <Text style={{ fontSize: 11, color: C.textMuted }}>{material.unit}</Text>
        <Text style={{ fontSize: 11, color: C.textMuted }}>avail</Text>
      </View>
    </Pressable>
  );
}

function getCategoryIcon(category: string): string {
  const map: Record<string, string> = {
    'Tools & Equipment':    '🔧',
    'Ladders & Scaffolding':'🪜',
    'Lumber & Framing':     '🪵',
    'Drywall':              '🧱',
    'Rough Carpentry':      '🔨',
    'Fasteners & Hardware': '🔩',
    'Safety Equipment':     '🦺',
    'Cleaning Supplies':    '🧹',
    'Consumables':          '📦',
    'Miscellaneous':        '📦',
    // Legacy categories (in case existing data uses old names)
    'Tools': '🔧', 'Ladders': '🪜', 'Electrical': '⚡',
    'Plumbing': '🔩', 'Fasteners': '🔩',
    'Lumber': '🪵', 'Other': '📦',
  };
  return map[category] ?? '📦';
}
