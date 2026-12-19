import { StoreFilled } from '@mingcute/react-native/core-filled';
import { type ReactNode, useState } from 'react';
import { Image, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { logoUrl } from '@/lib/brandfetch';

/**
 * What's known about each logo since the app started. One you've seen shows right away, and
 * one that doesn't exist isn't asked for again.
 */
const knownLogos = new Map<string, 'loaded' | 'missing'>();

interface LogoProps {
  size?: number;
  /** Shown while the logo loads, and if there isn't one. */
  fallback?: ReactNode;
  /** Small icon on the logo's bottom right corner. */
  badge?: ReactNode;
}

/** A merchant's logo in a circle. */
export function MerchantLogo({
  domain,
  size = 40,
  fallback = <NoLogo size={size} />,
  badge,
}: LogoProps & { domain: string | null | undefined }) {
  const url = domain ? logoUrl(domain) : null;
  return url ? (
    <Logo key={url} url={url} size={size} fallback={fallback} badge={badge} />
  ) : (
    fallback
  );
}

function Logo({ url, size, fallback, badge }: LogoProps & { url: string }) {
  const [state, setState] = useState(knownLogos.get(url));
  if (state === 'missing') {
    return fallback;
  }
  const isLoaded = state === 'loaded';
  return (
    <View style={{ width: size, height: size }}>
      {isLoaded ? null : fallback}
      <Image
        source={{ uri: url }}
        resizeMode="contain"
        // Logos are drawn for a white background, also in dark mode.
        className="absolute rounded-full border border-border bg-white"
        style={{ width: size, height: size, opacity: isLoaded ? 1 : 0 }}
        onLoad={() => {
          knownLogos.set(url, 'loaded');
          setState('loaded');
        }}
        onError={({ nativeEvent }) => {
          // Anything else, such as no connection, is worth another try next time.
          if ('responseCode' in nativeEvent && nativeEvent.responseCode === 404) {
            knownLogos.set(url, 'missing');
          }
          setState('missing');
        }}
      />
      {isLoaded && badge ? (
        <View className="absolute rounded-full bg-card p-0.5" style={{ right: -5, bottom: -5 }}>
          {badge}
        </View>
      ) : null}
    </View>
  );
}

function NoLogo({ size }: { size: number }) {
  return (
    <View
      className="items-center justify-center rounded-full bg-muted"
      style={{ width: size, height: size }}
    >
      <Icon as={StoreFilled} size={size * 0.48} className="text-muted-foreground" />
    </View>
  );
}
