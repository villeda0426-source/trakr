import { View, Text, Pressable } from 'react-native';
import { useAuth } from '@/hooks/use-auth';
import { useTheme } from '@/hooks/use-theme';

export default function PendingScreen() {
  const C = useTheme();
  const { signOut, profile } = useAuth();

  return (
    <View style={{ flex: 1, backgroundColor: C.background, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 16 }}>
      <View style={{ width: 80, height: 80, borderRadius: 20, backgroundColor: C.navy, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 40 }}>⏳</Text>
      </View>
      <Text style={{ fontSize: 22, fontWeight: '700', color: C.textPrimary, textAlign: 'center' }}>
        Account Pending Approval
      </Text>
      <Text style={{ fontSize: 15, color: C.textMuted, textAlign: 'center', lineHeight: 22 }}>
        Hi {profile?.full_name ?? 'there'}! {"Your account is waiting for admin activation. You'll receive access shortly."}
      </Text>
      <Pressable
        onPress={signOut}
        style={({ pressed }) => ({
          marginTop: 16, paddingVertical: 12, paddingHorizontal: 24,
          borderRadius: 10, borderWidth: 1.5, borderColor: C.border,
          opacity: pressed ? 0.7 : 1,
        })}
      >
        <Text style={{ color: C.textSecondary, fontWeight: '500' }}>Sign Out</Text>
      </Pressable>
    </View>
  );
}
