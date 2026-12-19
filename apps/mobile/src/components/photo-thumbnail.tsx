import { File } from 'expo-file-system';
import { Image } from 'react-native';

import { Pressable } from '@/components/ui/pressable';
import { cn } from '@/lib/utils';

/** A receipt photo. Tapping it opens the phone's own viewer, where you can zoom in. */
export function PhotoThumbnail({
  uri,
  page,
  className,
}: {
  uri: string;
  page: number;
  className?: string;
}) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={`Open photo ${page}`}
      className={cn(
        'aspect-[3/4] overflow-hidden rounded-[10px] border border-border bg-muted active:opacity-70',
        className,
      )}
      onPress={() => new File(uri).preview({ title: `Receipt photo ${page}` })}
    >
      <Image source={{ uri }} className="size-full" resizeMode="cover" />
    </Pressable>
  );
}
