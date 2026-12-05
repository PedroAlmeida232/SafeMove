import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors } from '../theme/tokens';

/** Ponto "ao vivo": uma onda sai do centro enquanto o trajeto é monitorado. */
export function LiveDot({ color = colors.green, size = 10 }: { color?: string; size?: number }) {
  const reduzir = useReducedMotion();
  const p = useSharedValue(0);
  useEffect(() => {
    if (!reduzir) p.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
  }, [p, reduzir]);
  const onda = useAnimatedStyle(() => ({
    opacity: 0.45 * (1 - p.value),
    transform: [{ scale: 1 + p.value * 1.6 }],
  }));
  return (
    <View style={{ width: size * 2.2, height: size * 2.2, alignItems: 'center', justifyContent: 'center' }}>
      {reduzir ? null : (
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.onda, { backgroundColor: color, borderRadius: size * 1.1 }, onda]}
        />
      )}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />
    </View>
  );
}

const styles = StyleSheet.create({
  onda: {
    margin: (2.2 - 1) * 2,
  },
});
