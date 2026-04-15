import { Stack } from 'expo-router';
import { useTheme } from '@/hooks/use-theme';

export default function AppLayout() {
  const C = useTheme();
  const headerOpts = {
    headerShown: true,
    headerBackTitle: 'Back',
    headerStyle: { backgroundColor: C.surface } as any,
    headerTintColor: C.textPrimary,
    headerShadowVisible: false,
  };

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="check-out"      options={{ ...headerOpts, headerTitle: 'Check Out'       }} />
      <Stack.Screen name="material/[id]"  options={{ ...headerOpts, headerTitle: 'Material Detail' }} />
      <Stack.Screen name="check-in/success" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen name="print-qr/[id]" options={{ ...headerOpts, headerTitle: 'Print QR Code'   }} />
      <Stack.Screen name="project/index"  options={{ ...headerOpts, headerTitle: 'Projects'        }} />
      <Stack.Screen name="project/[id]"   options={{ ...headerOpts, headerTitle: 'Project Detail'  }} />
      <Stack.Screen name="notifications"  options={{ ...headerOpts, headerTitle: 'Notifications'   }} />
      <Stack.Screen name="inventory-log"  options={{ ...headerOpts, headerTitle: 'Inventory Log'   }} />
      <Stack.Screen name="admin/index"    options={{ ...headerOpts, headerTitle: 'Admin Panel'     }} />
      <Stack.Screen name="admin/users"    options={{ ...headerOpts, headerTitle: 'User Management' }} />
      <Stack.Screen name="admin/audit"    options={{ ...headerOpts, headerTitle: 'Audit Log'       }} />
    </Stack>
  );
}
