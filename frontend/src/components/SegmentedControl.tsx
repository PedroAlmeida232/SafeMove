import type { LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, withSpring } from 'react-native-reanimated';

import { colors, radii } from '../theme/tokens';
import { Text } from './Text';

type Opcao<T extends string> = { value: T; label: string; icon?: LucideIcon };

type Props<T extends string> = {
  options: Opcao<T>[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel: string;
  /** `large` (48 px, com ícones) para escolhas principais da tela. */
  size?: 'regular' | 'large';
};

/** Controle segmentado em cápsula; o marcador desliza com mola. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
  size = 'regular',
}: Props<T>) {
  const reduzir = useReducedMotion();
  const [largura, setLargura] = useState(0);
  const grande = size === 'large';
  const indice = Math.max(0, options.findIndex((o) => o.value === value));
  const segmento = largura > 0 ? (largura - 8) / options.length : 0;

  const thumb = useAnimatedStyle(() => ({
    width: segmento,
    transform: [
      {
        translateX: reduzir ? indice * segmento : withSpring(indice * segmento, { damping: 24, stiffness: 320 }),
      },
    ],
  }));

  return (
    <View
      style={[styles.track, { height: grande ? 52 : 40 }]}
      onLayout={(e: LayoutChangeEvent) => setLargura(e.nativeEvent.layout.width)}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {largura > 0 ? <Animated.View style={[styles.thumb, thumb]} /> : null}
      {options.map((o) => {
        const ativo = o.value === value;
        const Icone = o.icon;
        const cor = ativo ? colors.label : colors.secondaryLabel;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            style={styles.segment}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativo }}
            accessibilityLabel={o.label}
          >
            {Icone ? <Icone size={18} color={ativo ? colors.accent : cor} strokeWidth={2.3} /> : null}
            <Text variant={grande ? 'secondaryStrong' : 'captionStrong'} color={cor}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: colors.fill,
    borderRadius: radii.capsule,
    padding: 4,
  },
  thumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: radii.capsule,
    backgroundColor: colors.background,
    boxShadow: '0px 2px 8px rgba(16,16,24,0.12), 0px 1px 1px rgba(16,16,24,0.04)',
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 32,
  },
});
