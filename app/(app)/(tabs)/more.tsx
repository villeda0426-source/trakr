import { ScrollView, View, Text, Pressable, Switch, LayoutAnimation, Platform, UIManager } from 'react-native';
import { useRouter } from 'expo-router';
import { Radius, Shadow } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useThemeStore } from '@/stores/theme-store';
import { useAuthStore } from '@/stores/auth-store';
import { useAuth } from '@/hooks/use-auth';
import { useNotificationsStore } from '@/stores/notifications-store';

if (Platform.OS === 'android') {
  UIManager.setLayoutAnimationEnabledExperimental?.(true);
}

type MenuItemProps = {
  icon: string;
  label: string;
  subtitle?: string;
  onPress: () => void;
  badge?: number;
  destructive?: boolean;
};

function MenuItem({ icon, label, subtitle, onPress, badge, destructive }: MenuItemProps) {
  const C = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 14,
        paddingHorizontal: 16,
        gap: 14,
        backgroundColor: pressed ? C.background : C.surface,
        borderBottomWidth: 1,
        borderBottomColor: C.border,
      })}
    >
      <View style={{
        width: 38, height: 38, borderRadius: Radius.md,
        backgroundColor: destructive ? C.errorLight : C.navy + '12',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <Text style={{ fontSize: 20 }}>{icon}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: destructive ? C.error : C.textPrimary }}>
          {label}
        </Text>
        {subtitle && <Text style={{ fontSize: 12, color: C.textMuted }}>{subtitle}</Text>}
      </View>
      {badge !== undefined && badge > 0 && (
        <View style={{ backgroundColor: C.error, borderRadius: 10, minWidth: 20, height: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
          <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>{badge}</Text>
        </View>
      )}
      <Text style={{ color: C.textMuted, fontSize: 16 }}>›</Text>
    </Pressable>
  );
}

export default function MoreScreen() {
  const C = useTheme();
  const router = useRouter();
  const { signOut } = useAuth();
  const profile      = useAuthStore((s) => s.profile);
  const isAdmin      = useAuthStore((s) => s.isAdmin);
  const unreadCount  = useNotificationsStore((s) => s.unreadCount);
  const { mode, toggle } = useThemeStore();
  const isDark = mode === 'dark';

  function handleThemeToggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    toggle();
  }

  return (
    <ScrollView
      contentContainerStyle={{ flexGrow: 1 }}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: C.background }}
    >
      {/* Profile header */}
      <View style={{ backgroundColor: C.navy, paddingTop: 56, paddingBottom: 24, paddingHorizontal: 20 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: C.orange, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800', fontSize: 20 }}>
              {profile?.full_name?.[0]?.toUpperCase() ?? '?'}
            </Text>
          </View>
          <View>
            <Text style={{ fontSize: 18, fontWeight: '700', color: '#fff' }}>{profile?.full_name ?? 'User'}</Text>
            <Text style={{ fontSize: 13, color: '#ffffff70' }}>{profile?.email}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
              <View style={{ backgroundColor: profile?.role === 'admin' ? C.orange : 'rgba(255,255,255,0.2)', borderRadius: 4, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Text style={{ color: '#fff', fontSize: 11, fontWeight: '700' }}>
                  {profile?.role === 'admin' ? 'ADMIN' : 'STANDARD USER'}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </View>

      <View style={{ gap: 16, padding: 16 }}>

        {/* Appearance toggle */}
        <View>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted, marginBottom: 4, paddingLeft: 4 }}>APPEARANCE</Text>
          <View style={{ borderRadius: Radius.lg, overflow: 'hidden', boxShadow: Shadow.sm }}>
            <View style={{
              flexDirection: 'row', alignItems: 'center',
              paddingVertical: 14, paddingHorizontal: 16,
              backgroundColor: C.surface,
            }}>
              <View style={{ width: 38, height: 38, borderRadius: Radius.md, backgroundColor: C.navy + '12', alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 20 }}>{isDark ? '🌙' : '☀️'}</Text>
              </View>
              <View style={{ flex: 1, marginLeft: 14 }}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: C.textPrimary }}>
                  {isDark ? 'Dark Mode' : 'Light Mode'}
                </Text>
                <Text style={{ fontSize: 12, color: C.textMuted }}>
                  {isDark ? 'Using dark theme' : 'Using light theme'}
                </Text>
              </View>
              <Switch
                value={isDark}
                onValueChange={handleThemeToggle}
                trackColor={{ false: C.border, true: C.navy }}
                thumbColor={isDark ? C.orange : '#f4f3f4'}
                ios_backgroundColor={C.border}
              />
            </View>
          </View>
        </View>

        {/* Inventory */}
        <View>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted, marginBottom: 4, paddingLeft: 4 }}>INVENTORY</Text>
          <View style={{ borderRadius: Radius.lg, overflow: 'hidden', boxShadow: Shadow.sm }}>
            <MenuItem icon="📋" label="Inventory Log"  subtitle="View all transactions"   onPress={() => router.push('/(app)/inventory-log')} />
            <MenuItem icon="🏗️" label="Projects"       subtitle="Manage job sites"        onPress={() => router.push('/(app)/project/index')} />
          </View>
        </View>

        {/* Account */}
        <View>
          <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted, marginBottom: 4, paddingLeft: 4 }}>ACCOUNT</Text>
          <View style={{ borderRadius: Radius.lg, overflow: 'hidden', boxShadow: Shadow.sm }}>
            <MenuItem icon="🔔" label="Notifications" subtitle="Alerts and updates"
              badge={unreadCount} onPress={() => router.push('/(app)/notifications')} />
          </View>
        </View>

        {/* Admin */}
        {isAdmin && (
          <View>
            <Text style={{ fontSize: 12, fontWeight: '700', color: C.textMuted, marginBottom: 4, paddingLeft: 4 }}>ADMIN</Text>
            <View style={{ borderRadius: Radius.lg, overflow: 'hidden', boxShadow: Shadow.sm }}>
              <MenuItem icon="👥" label="User Management" subtitle="Activate and manage users" onPress={() => router.push('/(app)/admin/users')} />
              <MenuItem icon="🛡️" label="Admin Panel"     subtitle="System settings"          onPress={() => router.push('/(app)/admin/index' as any)} />
              <MenuItem icon="📊" label="Full Audit Log"  subtitle="Every action, by everyone" onPress={() => router.push('/(app)/admin/audit')} />
            </View>
          </View>
        )}

        {/* Sign out */}
        <View style={{ borderRadius: Radius.lg, overflow: 'hidden', boxShadow: Shadow.sm }}>
          <MenuItem icon="🚪" label="Sign Out" onPress={signOut} destructive />
        </View>

        <Text style={{ textAlign: 'center', fontSize: 12, color: C.textMuted, paddingBottom: 8 }}>
          Inventory Log — powered by Nacional Group
        </Text>
      </View>
    </ScrollView>
  );
}
