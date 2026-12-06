import type { CategoryColor, CategoryIcon } from '@walletwiz/validators';
import {
  Baby,
  Banknote,
  BookOpen,
  Bubbles,
  Bus,
  Car,
  ChartLine,
  Coffee,
  CreditCard,
  Dumbbell,
  Film,
  Fuel,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Hotel,
  House,
  KeyRound,
  Lightbulb,
  type LucideIcon,
  Music,
  ParkingMeter,
  PartyPopper,
  PawPrint,
  Phone,
  PiggyBank,
  Plane,
  Receipt,
  Scissors,
  Shapes,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Stethoscope,
  TreePalm,
  Utensils,
  Wifi,
} from 'lucide-react-native';

import type { ColorScheme } from './theme';

/** How a category looks. Plain strings, because that's what the API returns. */
export interface CategoryLook {
  icon: string;
  color: string;
}

const ICONS: Record<CategoryIcon, LucideIcon> = {
  ShoppingCart,
  Utensils,
  Coffee,
  House,
  KeyRound,
  Lightbulb,
  Wifi,
  Phone,
  Car,
  Fuel,
  Bus,
  ParkingMeter,
  ShoppingBag,
  Shirt,
  HeartPulse,
  Stethoscope,
  Dumbbell,
  ShieldCheck,
  Sparkles,
  Scissors,
  Bubbles,
  Baby,
  PawPrint,
  GraduationCap,
  BookOpen,
  Music,
  Film,
  PartyPopper,
  CreditCard,
  Plane,
  TreePalm,
  Hotel,
  Gift,
  HandCoins,
  Banknote,
  PiggyBank,
  ChartLine,
  Receipt,
  Shapes,
};

const COLORS: Record<CategoryColor, Record<ColorScheme, string>> = {
  red: { light: '#E5484D', dark: '#F2555A' },
  orange: { light: '#E8710A', dark: '#E8762B' },
  yellow: { light: '#B98900', dark: '#C99A1C' },
  green: { light: '#2B9A57', dark: '#3FAE6C' },
  teal: { light: '#0B8F9C', dark: '#1FA3B0' },
  blue: { light: '#2F7BF0', dark: '#4A8DF5' },
  violet: { light: '#7C5CE6', dark: '#8F76F0' },
  pink: { light: '#D6489A', dark: '#E35FA8' },
};

// An older app version may not know an icon or color added later.
export function categoryIcon(icon: string): LucideIcon {
  return ICONS[icon as CategoryIcon] ?? Shapes;
}

export function categoryColor(color: string, scheme: ColorScheme): string {
  return (COLORS[color as CategoryColor] ?? COLORS.teal)[scheme];
}
