import type { ItemSubCategory } from '@walletwiz/validators';
import {
  Baby,
  Beef,
  Carrot,
  Cookie,
  Croissant,
  CupSoda,
  type LucideIcon,
  Milk,
  PawPrint,
  Sandwich,
  Shapes,
  Snowflake,
  SoapDispenserDroplet,
  SprayCan,
  Wheat,
  Wine,
} from 'lucide-react-native';

const ICONS: Record<ItemSubCategory, LucideIcon> = {
  Produce: Carrot,
  'Dairy & Eggs': Milk,
  'Meat & Seafood': Beef,
  Bakery: Croissant,
  Pantry: Wheat,
  Frozen: Snowflake,
  Snacks: Cookie,
  Drinks: CupSoda,
  Alcohol: Wine,
  'Prepared Food': Sandwich,
  Household: SprayCan,
  'Personal Care': SoapDispenserDroplet,
  Baby,
  Pets: PawPrint,
  Other: Shapes,
};

export function subCategoryIcon(subCategory: ItemSubCategory): LucideIcon {
  // An older app version may not know a sub-category added later.
  return ICONS[subCategory] ?? Shapes;
}
