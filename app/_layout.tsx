import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/hooks/use-auth';
import { useNotifications } from '@/hooks/use-notifications';
import { useThemeStore } from '@/stores/theme-store';

function AuthGate() {
  const { user, profile, isLoading } = useAuth();
  const router = useRouter();
  const segments = useSegments();

  useNotifications();

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inAppGroup  = segments[0] === '(app)';

    const seg = segments as string[];
    if (!user) {
      if (!inAuthGroup || seg[1] === 'pending') router.replace('/(auth)/login');
    } else if (!profile?.is_active) {
      if (seg[1] !== 'pending') router.replace('/(auth)/pending');
    } else {
      if (!inAppGroup) router.replace('/(app)/(tabs)/' as any);
    }
  }, [user, profile?.is_active, isLoading]);

  return null;
}

export default function RootLayout() {
  const mode = useThemeStore((s) => s.mode);
  return (
    <>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />
      <AuthGate />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}
