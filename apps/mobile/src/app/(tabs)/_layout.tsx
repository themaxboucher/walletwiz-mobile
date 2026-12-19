import {
  AddFilled,
  BasketFilled,
  BillFilled,
  Home4Filled,
  Settings5Filled,
} from '@mingcute/react-native/core-filled';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';

import { haptics } from '@/lib/haptics';
import { useThemeColors } from '@/lib/use-theme-colors';

export default function TabsLayout() {
  const { colors } = useThemeColors();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedForeground,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
      }}
      screenListeners={({ route }) => ({
        tabPress: () => (route.name === 'plus' ? haptics.tap() : haptics.tick()),
      })}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <Home4Filled color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: ({ color, size }) => <BillFilled color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="plus"
        options={{
          title: 'Add',
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: 'Add expense',
          tabBarIcon: () => (
            <View
              className="size-11 items-center justify-center rounded-full bg-primary"
              style={{ marginTop: 12 }}
            >
              <AddFilled color={colors.primaryForeground} size={24} />
            </View>
          ),
        }}
        listeners={{
          // The + tab never becomes active; it opens the Add sheet instead.
          tabPress: (event) => {
            event.preventDefault();
            router.push('/add');
          },
        }}
      />
      <Tabs.Screen
        name="groceries"
        options={{
          title: 'Groceries',
          tabBarIcon: ({ color, size }) => <BasketFilled color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings5Filled color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
