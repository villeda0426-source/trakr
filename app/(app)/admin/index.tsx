import { View, Text, ScrollView, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useMaterialsStore } from '@/stores/materials-store';

export default function AdminPanelScreen() {
  const C = useTheme();
  const router = useRouter();
  const { materials, lowStockCount } = useMaterialsStore();
  const totalMaterials = materials.filter((m) => !m.is_deleted).length;

  const sections = [
    {
      title: 'User Management',
      icon: '👥',
      subtitle: 'Activate accounts, change roles',
      route: '/(app)/admin/users',
      accent: C.navy,
    },
    {
      title: 'Full Audit Log',
      icon: '📊',
      subtitle: 'Every action, by everyone, ever',
      route: '/(app)/admin/audit',
      accent: C.orange,
    },
    {
      title: 'Inventory Log',
      icon: '📋',
      subtitle: 'All transactions across all users',
      route: '/(app)/inventory-log',
      accent: C.success,
    },
  ];

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}
    >
      {/* Header */}
      <View style={{ backgroundColor: C.navy, paddingTop: 16, paddingBottom: 24, paddingHorizontal: 20 }}>
        <Text style={{ fontSize: 14, color: C.orange, fontWeight: '700' }}>ADMINISTRATOR</Text>
        <Text style={{ fontSize: 26, fontWeight: '800', color: '#fff', marginTop: 4 }}>Admin Panel</Text>

        {/* Stats */}
        <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
          {[
            { label: 'Total Items', value: totalMaterials },
            { label: 'Low Stock', value: lowStockCount },
          ].map((stat) => (
            <View key={stat.label} style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: Radius.md, padding: 12 }}>
              <Text style={{ fontSize: 22, fontWeight: '800', color: stat.label === 'Low Stock' && stat.value > 0 ? C.orange : '#fff', fontVariant: ['tabular-nums'] }}>
                {stat.value}
              </Text>
              <Text style={{ fontSize: 12, color: '#ffffff70' }}>{stat.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={{ padding: 16, gap: 12 }}>
        {sections.map((section) => (
          <Pressable
            key={section.title}
            onPress={() => router.push(section.route as any)}
            style={({ pressed }) => ({
              backgroundColor: C.surface,
              borderRadius: Radius.lg,
              padding: 16,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              boxShadow: Shadow.sm,
              opacity: pressed ? 0.9 : 1,
              borderLeftWidth: 4,
              borderLeftColor: section.accent,
            })}
          >
            <Text style={{ fontSize: 28 }}>{section.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: '700', color: C.textPrimary }}>{section.title}</Text>
              <Text style={{ fontSize: 13, color: C.textMuted }}>{section.subtitle}</Text>
            </View>
            <Text style={{ color: C.textMuted, fontSize: 18 }}>›</Text>
          </Pressable>
        ))}
      </View>
    </ScrollView>
  );
}
