import { Redirect } from 'expo-router';

// Root redirect — auth guard in _layout.tsx handles the actual destination
export default function Index() {
  return <Redirect href="/(auth)/login" />;
}
