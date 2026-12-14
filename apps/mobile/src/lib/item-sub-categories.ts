import type { ItemSubCategory } from '@walletwiz/validators';
import {
  BabyFilled,
  BeefFilled,
  BowlFilled,
  BroomFilled,
  CarrotFilled,
  Classify2Filled,
  CookieFilled,
  CroissantFilled,
  DrinkFilled,
  HamburgerFilled,
  MilkFilled,
  PawFilled,
  ShowerGelFilled,
  SnowflakeFilled,
  WineglassFilled,
} from '@mingcute/react-native/core-filled';

import type { MingCuteIcon } from '@/components/ui/icon';

const ICONS: Record<ItemSubCategory, MingCuteIcon> = {
  Produce: CarrotFilled,
  'Dairy & Eggs': MilkFilled,
  'Meat & Seafood': BeefFilled,
  Bakery: CroissantFilled,
  Pantry: BowlFilled,
  Frozen: SnowflakeFilled,
  Snacks: CookieFilled,
  Drinks: DrinkFilled,
  Alcohol: WineglassFilled,
  'Prepared Food': HamburgerFilled,
  Household: BroomFilled,
  'Personal Care': ShowerGelFilled,
  Baby: BabyFilled,
  Pets: PawFilled,
  Other: Classify2Filled,
};

export function subCategoryIcon(subCategory: ItemSubCategory): MingCuteIcon {
  // An older app version may not know a sub-category added later.
  return ICONS[subCategory] ?? Classify2Filled;
}
