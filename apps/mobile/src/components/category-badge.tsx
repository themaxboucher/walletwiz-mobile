import { View } from 'react-native';

import { categoryColor, categoryIcon, type CategoryLook } from '@/lib/categories';
import { useThemeColors } from '@/lib/use-theme-colors';

/** A category's icon on a tinted circle. */
export function CategoryBadge({ category, size = 40 }: { category: CategoryLook; size?: number }) {
  const { scheme } = useThemeColors();
  const color = categoryColor(category.color, scheme);
  const CategoryIcon = categoryIcon(category.icon);
  return (
    <View
      className="items-center justify-center rounded-full"
      // Hex alpha 24 ≈ 14% tint.
      style={{ width: size, height: size, backgroundColor: `${color}24` }}
    >
      <CategoryIcon color={color} size={size * 0.48} />
    </View>
  );
}
