import { Check } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radii, shadows } from '../theme/tokens';
import { PressableScale } from './Pressable';
import { Text } from './Text';

type Props = {
  label: string;
  /** Cor de sinalização da camada. */
  color: string;
  value: boolean;
  onValueChange: (v: boolean) => void;
};

/**
 * Chip de camada sobre o mapa. Ligado: fundo escuro com a cor da camada;
 * desligado: branco com um anel vazio.
 */
export function LayerChip({ label, color, value, onValueChange }: Props) {
  return (
    <PressableScale
      onPress={() => onValueChange(!value)}
      scaleTo={0.94}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      style={[styles.chip, value ? styles.ligado : styles.desligado]}
    >
      <View style={[styles.marca, value ? { backgroundColor: color } : { borderColor: color, borderWidth: 2 }]}>
        {value ? <Check size={10} color={colors.white} strokeWidth={3.5} /> : null}
      </View>
      <Text variant="captionStrong" color={value ? colors.white : colors.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  chip: {
    height: 38,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 14,
    borderRadius: radii.capsule,
    boxShadow: shadows.floating,
  },
  ligado: {
    backgroundColor: colors.label,
  },
  desligado: {
    backgroundColor: colors.background,
  },
  marca: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
