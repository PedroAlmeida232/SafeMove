import type { ReactNode } from 'react';
import { Pressable as RNPressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { motion } from '../theme/tokens';

type Props = Omit<PressableProps, 'style'> & {
  style?: StyleProp<ViewStyle>;
  /** Opacidade aplicada enquanto pressionado (feedback no estilo iOS). */
  activeOpacity?: number;
};

/** Pressable com feedback de toque por opacidade. */
export function Touchable({ style, activeOpacity = 0.55, disabled, ...rest }: Props) {
  return (
    <RNPressable
      {...rest}
      disabled={disabled}
      style={({ pressed }) => [style, pressed && !disabled ? { opacity: activeOpacity } : null]}
    />
  );
}

type ScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  /** Escala enquanto pressionado. */
  scaleTo?: number;
};

/**
 * Pressable que "afunda" levemente ao toque, com mola. Usado nos elementos
 * grandes (botões principais, cards de rota, tiles), onde a opacidade some.
 */
export function PressableScale({ style, scaleTo = 0.97, disabled, onPressIn, onPressOut, children, ...rest }: ScaleProps) {
  const reduzir = useReducedMotion();
  const escala = useSharedValue(1);
  const animado = useAnimatedStyle(() => ({ transform: [{ scale: escala.value }] }));

  return (
    <RNPressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        if (!reduzir) escala.set(withSpring(scaleTo, motion.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        if (!reduzir) escala.set(withSpring(1, motion.press));
        onPressOut?.(e);
      }}
    >
      {({ pressed }) => (
        <Animated.View style={[style, animado, reduzir && pressed && !disabled ? { opacity: 0.7 } : null]}>
          {children}
        </Animated.View>
      )}
    </RNPressable>
  );
}
