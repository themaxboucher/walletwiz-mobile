import { z } from 'zod';

export const CATEGORY_COLORS = [
  'red',
  'orange',
  'yellow',
  'green',
  'teal',
  'blue',
  'violet',
  'pink',
] as const;
export type CategoryColor = (typeof CATEGORY_COLORS)[number];

/** Lucide icon names. The app maps each one to its component. */
export const CATEGORY_ICONS = [
  'ShoppingCart',
  'Utensils',
  'Coffee',
  'House',
  'KeyRound',
  'Lightbulb',
  'Wifi',
  'Phone',
  'Car',
  'Fuel',
  'Bus',
  'ParkingMeter',
  'ShoppingBag',
  'Shirt',
  'HeartPulse',
  'Stethoscope',
  'Dumbbell',
  'ShieldCheck',
  'Sparkles',
  'Scissors',
  'Bubbles',
  'Baby',
  'PawPrint',
  'GraduationCap',
  'BookOpen',
  'Music',
  'Film',
  'PartyPopper',
  'CreditCard',
  'Plane',
  'TreePalm',
  'Hotel',
  'Gift',
  'HandCoins',
  'Banknote',
  'PiggyBank',
  'ChartLine',
  'Receipt',
  'Shapes',
] as const;
export type CategoryIcon = (typeof CATEGORY_ICONS)[number];

export const categoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name').max(30, 'Keep it under 30 characters'),
  icon: z.enum(CATEGORY_ICONS),
  color: z.enum(CATEGORY_COLORS),
});
export type CategoryInput = z.infer<typeof categoryInputSchema>;

/** Every new user starts with these, in this order. */
export const DEFAULT_CATEGORIES: CategoryInput[] = [
  { name: 'Groceries', icon: 'ShoppingCart', color: 'blue' },
  { name: 'Eating Out', icon: 'Utensils', color: 'orange' },
  { name: 'Coffee', icon: 'Coffee', color: 'orange' },
  { name: 'Transport', icon: 'Car', color: 'violet' },
  { name: 'Shopping', icon: 'ShoppingBag', color: 'pink' },
  { name: 'Housing', icon: 'House', color: 'red' },
  { name: 'Utilities', icon: 'Lightbulb', color: 'yellow' },
  { name: 'Health', icon: 'HeartPulse', color: 'green' },
  { name: 'Entertainment', icon: 'Music', color: 'orange' },
  { name: 'Subscriptions', icon: 'CreditCard', color: 'violet' },
  { name: 'Travel', icon: 'Plane', color: 'blue' },
  { name: 'Gifts', icon: 'Gift', color: 'pink' },
  { name: 'Other', icon: 'Shapes', color: 'teal' },
];

/** The rest of the web app's list, offered when adding a category. */
export const SUGGESTED_CATEGORIES: CategoryInput[] = [
  { name: 'Rent', icon: 'KeyRound', color: 'red' },
  { name: 'Mortgage', icon: 'House', color: 'red' },
  { name: 'Property Tax', icon: 'Receipt', color: 'red' },
  { name: 'Internet', icon: 'Wifi', color: 'yellow' },
  { name: 'Phone', icon: 'Phone', color: 'yellow' },
  { name: 'Fuel', icon: 'Fuel', color: 'orange' },
  { name: 'Public Transport', icon: 'Bus', color: 'violet' },
  { name: 'Parking', icon: 'ParkingMeter', color: 'violet' },
  { name: 'Clothing', icon: 'Shirt', color: 'pink' },
  { name: 'Insurance', icon: 'ShieldCheck', color: 'blue' },
  { name: 'Medical Bills', icon: 'Stethoscope', color: 'green' },
  { name: 'Gym', icon: 'Dumbbell', color: 'green' },
  { name: 'Personal Care', icon: 'Sparkles', color: 'blue' },
  { name: 'Hair & Beauty', icon: 'Scissors', color: 'pink' },
  { name: 'Cleaning', icon: 'Bubbles', color: 'yellow' },
  { name: 'Pets', icon: 'PawPrint', color: 'orange' },
  { name: 'Childcare', icon: 'Baby', color: 'pink' },
  { name: 'Education', icon: 'GraduationCap', color: 'yellow' },
  { name: 'Books & Supplies', icon: 'BookOpen', color: 'yellow' },
  { name: 'Streaming', icon: 'Film', color: 'red' },
  { name: 'Fun', icon: 'PartyPopper', color: 'pink' },
  { name: 'Vacation', icon: 'TreePalm', color: 'blue' },
  { name: 'Hotel', icon: 'Hotel', color: 'blue' },
  { name: 'Charity', icon: 'HandCoins', color: 'pink' },
  { name: 'Debt Repayment', icon: 'Banknote', color: 'red' },
  { name: 'Savings', icon: 'PiggyBank', color: 'green' },
  { name: 'Investments', icon: 'ChartLine', color: 'green' },
];
