import { View } from 'react-native';

import { colors, font } from '@/theme';
import { Icon, Text } from './ui';

/** The StayWise mark: a house with a check, in a rounded square. */
export function Logo({ size = 36, inverse }: { size?: number; inverse?: boolean }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: inverse ? colors.inverse : colors.brand,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Icon name="home" size={size * 0.52} color={inverse ? colors.brand : colors.inverse} />
      <View
        style={{
          position: 'absolute',
          right: size * 0.16,
          bottom: size * 0.16,
          width: size * 0.3,
          height: size * 0.3,
          borderRadius: size * 0.15,
          backgroundColor: inverse ? colors.brand : '#5EEAD4',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: Math.max(1.5, size * 0.04),
          borderColor: inverse ? colors.inverse : colors.brand,
        }}>
        <Icon name="checkmark" size={size * 0.2} color={inverse ? colors.inverse : colors.brandDark} />
      </View>
    </View>
  );
}

export function Wordmark({ size = 20, inverse }: { size?: number; inverse?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.45 }}>
      <Logo size={size * 1.6} inverse={inverse} />
      <Text style={{ fontFamily: font.extrabold, fontSize: size, lineHeight: size * 1.25, letterSpacing: -0.4 }} color={inverse ? colors.inverse : colors.ink}>
        Stay<Text style={{ fontFamily: font.extrabold, fontSize: size, lineHeight: size * 1.25 }} color={inverse ? '#99F6E4' : colors.brand}>Wise</Text>
      </Text>
    </View>
  );
}
