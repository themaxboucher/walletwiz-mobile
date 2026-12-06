import { Wallet } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export function LogoMark({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <View
      className={cn('items-center justify-center rounded-2xl bg-primary', className)}
      style={{ width: size, height: size }}
    >
      <Icon as={Wallet} size={size * 0.5} className="text-primary-foreground" strokeWidth={2.25} />
    </View>
  );
}
