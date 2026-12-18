import { AddFilled } from '@mingcute/react-native/core-filled';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { View } from 'react-native';

import { CategoryBadge } from '@/components/category-badge';
import { LoadingOrError } from '@/components/feedback';
import { ListRow } from '@/components/list-row';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useTRPC } from '@/lib/trpc';

export default function CategoriesScreen() {
  const trpc = useTRPC();
  const categories = useQuery(trpc.category.list.queryOptions());

  if (!categories.data) {
    return (
      <Screen hasHeader>
        <LoadingOrError queries={[categories]} />
      </Screen>
    );
  }

  return (
    <Screen hasHeader>
      <Button
        variant="secondary"
        className="h-12 rounded-xl bg-accent"
        onPress={() => router.push('/category-edit')}
      >
        <Icon as={AddFilled} size={18} className="text-accent-foreground" />
        <Text className="font-semibold text-accent-foreground">New category</Text>
      </Button>
      {categories.data.length > 0 ? (
        <View className="rounded-2xl bg-card py-1">
          {categories.data.map((category) => (
            <ListRow
              key={category.id}
              leading={<CategoryBadge category={category} size={32} />}
              label={category.name}
              value={category.startsShared ? 'Shared by default' : undefined}
              onPress={() =>
                router.push({ pathname: '/category-edit', params: { id: category.id } })
              }
            />
          ))}
        </View>
      ) : null}
    </Screen>
  );
}
