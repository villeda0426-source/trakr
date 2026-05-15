import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useTheme } from '@/hooks/use-theme';

function TabIcon({ emoji, focused }: { emoji: string; focused: boolean }) {
  return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
}

export default function TabsLayout() {
  const C = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor:   C.orange,
        tabBarInactiveTintColor: C.textMuted,
        tabBarStyle: {
          backgroundColor: C.surface,
          borderTopColor:  C.border,
          borderTopWidth: 1,
          paddingTop: 4,
          paddingBottom: 4,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '500', marginTop: 2 },
      }}
    >
      <Tabs.Screen name="index"    options={{ title: 'Dashboard', tabBarIcon: ({ focused }) => <TabIcon emoji="🏠" focused={focused} /> }} />
      <Tabs.Screen name="check-in" options={{ title: 'Check In',  tabBarIcon: ({ focused }) => <TabIcon emoji="➕" focused={focused} /> }} />
      <Tabs.Screen name="scan"     options={{ title: 'Scan',      tabBarIcon: ({ focused }) => <TabIcon emoji="📷" focused={focused} /> }} />
      <Tabs.Screen name="jobs"     options={{ title: 'Jobs',      tabBarIcon: ({ focused }) => <TabIcon emoji="🏗️" focused={focused} /> }} />
      <Tabs.Screen name="search"   options={{ title: 'Search',    tabBarIcon: ({ focused }) => <TabIcon emoji="🔍" focused={focused} /> }} />
      <Tabs.Screen name="more"     options={{ title: 'More',      tabBarIcon: ({ focused }) => <TabIcon emoji="☰"  focused={focused} /> }} />
    </Tabs>
  );
}
