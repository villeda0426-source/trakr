import { useState, useEffect } from 'react';
import { View, Text, FlatList, Pressable, Alert, ActivityIndicator } from 'react-native';
import { format } from 'date-fns';
import { supabase } from '@/lib/supabase';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Badge } from '@/components/ui/badge';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import type { Profile } from '@/lib/supabase';

export default function UsersScreen() {
  const C = useTheme();
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => { loadUsers(); }, []);

  async function loadUsers() {
    setLoading(true);
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    setUsers((data ?? []) as Profile[]);
    setLoading(false);
  }

  async function toggleActive(user: Profile) {
    const newActive = !user.is_active;
    Alert.alert(
      newActive ? 'Activate Account' : 'Deactivate Account',
      `${newActive ? 'Allow' : 'Revoke'} access for ${user.full_name ?? user.email}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: newActive ? 'Activate' : 'Deactivate',
          style: newActive ? 'default' : 'destructive',
          onPress: async () => {
            setUpdating(user.id);
            await supabase.from('profiles').update({ is_active: newActive }).eq('id', user.id);
            setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, is_active: newActive } : u));
            setUpdating(null);
          },
        },
      ]
    );
  }

  async function toggleRole(user: Profile) {
    const newRole = user.role === 'admin' ? 'standard_user' : 'admin';
    Alert.alert(
      'Change Role',
      `Make ${user.full_name ?? user.email} a${newRole === 'admin' ? 'n Admin' : ' Standard User'}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            setUpdating(user.id);
            await supabase.from('profiles').update({ role: newRole }).eq('id', user.id);
            setUsers((prev) => prev.map((u) => u.id === user.id ? { ...u, role: newRole } : u));
            setUpdating(null);
          },
        },
      ]
    );
  }

  if (loading) return <LoadingSpinner message="Loading users..." />;

  return (
    <FlatList
      data={users}
      keyExtractor={(item) => item.id}
      contentContainerStyle={{ padding: 12, gap: 10, paddingBottom: 32 }}
      contentInsetAdjustmentBehavior="automatic"
      onRefresh={loadUsers}
      refreshing={loading}
      ListHeaderComponent={
        <Text style={{ fontSize: 13, color: C.textMuted, marginBottom: 4 }}>
          {users.length} user{users.length !== 1 ? 's' : ''} total
        </Text>
      }
      renderItem={({ item }) => (
        <View
          style={{
            backgroundColor: C.surface,
            borderRadius: Radius.lg,
            padding: 14,
            gap: 10,
            boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
            borderLeftWidth: 3,
            borderLeftColor: item.is_active ? C.success : C.error,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: C.textPrimary }}>
                {item.full_name ?? '(no name)'}
              </Text>
              <Text selectable style={{ fontSize: 13, color: C.textMuted }}>{item.email}</Text>
              <Text style={{ fontSize: 11, color: C.textMuted, marginTop: 2 }}>
                Joined {format(new Date(item.created_at), 'MMM d, yyyy')}
              </Text>
            </View>
            {updating === item.id ? (
              <ActivityIndicator size="small" color={C.orange} />
            ) : (
              <View style={{ gap: 6 }}>
                <Badge variant={item.is_active ? 'active' : 'needs_repair'} label={item.is_active ? 'Active' : 'Inactive'} />
                <Badge variant={item.role === 'admin' ? 'durable' : 'consumable'} label={item.role === 'admin' ? 'Admin' : 'Standard'} />
              </View>
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable
              onPress={() => toggleActive(item)}
              style={({ pressed }) => ({
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: item.is_active ? C.errorLight : C.successLight,
                alignItems: 'center',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: item.is_active ? C.error : C.success }}>
                {item.is_active ? 'Deactivate' : 'Activate'}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => toggleRole(item)}
              style={({ pressed }) => ({
                flex: 1,
                paddingVertical: 8,
                borderRadius: 8,
                backgroundColor: C.background,
                alignItems: 'center',
                opacity: pressed ? 0.8 : 1,
                borderWidth: 1,
                borderColor: C.border,
              })}
            >
              <Text style={{ fontSize: 13, fontWeight: '600', color: C.textSecondary }}>
                {item.role === 'admin' ? 'Make Standard' : 'Make Admin'}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    />
  );
}
