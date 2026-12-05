import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, shadows, tom } from '../theme/tokens';
import { Touchable } from './Pressable';
import { Text } from './Text';

type Props = {
  label: string;
  icon?: LucideIcon;
  /** Cor de sinalização (vermelha para alertas, verde para rota segura). */
  color: string;
  /** `solid` (padrão): flutua sobre o mapa. `soft`: etiqueta dentro de cards. */
  variant?: 'solid' | 'soft';
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Pílula em cápsula com ícone opcional. */
export function Pill({ label, icon: Icone, color, variant = 'solid', onPress, style }: Props) {
  const suave = variant === 'soft';
  const t = tom(color);
  const corTexto = suave ? t.icone : colors.white;
  const conteudo = (
    <View
      style={[
        styles.pill,
        suave ? styles.soft : styles.solid,
        { backgroundColor: suave ? t.fundo : color },
        style,
      ]}
    >
      {Icone ? <Icone size={suave ? 13 : 15} color={corTexto} strokeWidth={2.4} /> : null}
      <Text variant="captionStrong" color={corTexto}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) {
    return (
      <View accessible accessibilityRole="text" accessibilityLabel={label}>
        {conteudo}
      </View>
    );
  }
  return (
    <Touchable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8}>
      {conteudo}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: radii.pill,
  },
  solid: {
    paddingVertical: 9,
    paddingHorizontal: 14,
    boxShadow: shadows.floating,
  },
  soft: {
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
});
