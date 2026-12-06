import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { House, Plus, ReceiptText, Settings, ShoppingBasket } from 'lucide-react-native';
import { View } from 'react-native';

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
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ color, size }) => <House color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="transactions"
        options={{
          title: 'Transactions',
          tabBarIcon: ({ color, size }) => <ReceiptText color={color} size={size} />,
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
              <Plus color={colors.primaryForeground} size={24} strokeWidth={2.5} />
            </View>
          ),
        }}
        listeners={{
          // The + tab never becomes active; it opens the Add sheet instead.
          tabPress: (event) => {
            event.preventDefault();
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push('/add');
          },
        }}
      />
      <Tabs.Screen
        name="groceries"
        options={{
          title: 'Groceries',
          tabBarIcon: ({ color, size }) => <ShoppingBasket color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ color, size }) => <Settings color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
