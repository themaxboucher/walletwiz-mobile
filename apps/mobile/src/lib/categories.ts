import type { CategoryColor, CategoryIcon } from '@walletwiz/validators';
import {
  AirplaneFilled,
  BabyFilled,
  BankCardFilled,
  BarbellFilled,
  BillFilled,
  Book6Filled,
  BubbleFilled,
  BulbFilled,
  BusFilled,
  CarFilled,
  CashFilled,
  CelebrateFilled,
  ChartLineFilled,
  Classify2Filled,
  ForkKnifeFilled,
  GasStationFilled,
  GiftFilled,
  HandCoinsFilled,
  Heartbeat2Filled,
  Home4Filled,
  HotelFilled,
  Key2Filled,
  MortarboardFilled,
  MovieFilled,
  MusicFilled,
  ParkingFilled,
  PawFilled,
  PhoneFilled,
  PigMoneyFilled,
  SafetyCertificateFilled,
  ScissorsFilled,
  ShoppingBag1Filled,
  ShoppingCart2Filled,
  SparklesFilled,
  StethoscopeFilled,
  SuitcaseFilled,
  TShirtFilled,
  TeacupFilled,
  WIFIFilled,
} from '@mingcute/react-native/core-filled';

import type { MingCuteIcon } from '@/components/ui/icon';
import type { ColorScheme } from './theme';

/** How a category looks. Plain strings, because that's what the API returns. */
export interface CategoryLook {
  icon: string;
  color: string;
}

const ICONS: Record<CategoryIcon, MingCuteIcon> = {
  ShoppingCart: ShoppingCart2Filled,
  Utensils: ForkKnifeFilled,
  Coffee: TeacupFilled,
  House: Home4Filled,
  KeyRound: Key2Filled,
  Lightbulb: BulbFilled,
  Wifi: WIFIFilled,
  Phone: PhoneFilled,
  Car: CarFilled,
  Fuel: GasStationFilled,
  Bus: BusFilled,
  ParkingMeter: ParkingFilled,
  ShoppingBag: ShoppingBag1Filled,
  Shirt: TShirtFilled,
  HeartPulse: Heartbeat2Filled,
  Stethoscope: StethoscopeFilled,
  Dumbbell: BarbellFilled,
  ShieldCheck: SafetyCertificateFilled,
  Sparkles: SparklesFilled,
  Scissors: ScissorsFilled,
  Bubbles: BubbleFilled,
  Baby: BabyFilled,
  PawPrint: PawFilled,
  GraduationCap: MortarboardFilled,
  BookOpen: Book6Filled,
  Music: MusicFilled,
  Film: MovieFilled,
  PartyPopper: CelebrateFilled,
  CreditCard: BankCardFilled,
  Plane: AirplaneFilled,
  TreePalm: SuitcaseFilled,
  Hotel: HotelFilled,
  Gift: GiftFilled,
  HandCoins: HandCoinsFilled,
  Banknote: CashFilled,
  PiggyBank: PigMoneyFilled,
  ChartLine: ChartLineFilled,
  Receipt: BillFilled,
  Shapes: Classify2Filled,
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
export function categoryIcon(icon: string): MingCuteIcon {
  return ICONS[icon as CategoryIcon] ?? Classify2Filled;
}

export function categoryColor(color: string, scheme: ColorScheme): string {
  return (COLORS[color as CategoryColor] ?? COLORS.teal)[scheme];
}
