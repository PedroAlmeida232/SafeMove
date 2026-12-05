import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, shadows, spacing } from '../theme/tokens';
import { PressableScale, Touchable } from './Pressable';
import { Text } from './Text';

type PrimaryProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  /** Cor de fundo (padrão: rosa SafeMove). */
  color?: string;
  /** `secondary`: fundo cinza e texto escuro, para a ação de apoio. */
  variant?: 'primary' | 'secondary';
  icon?: LucideIcon;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

/** Botão principal: altura 56, raio 18, afunda ao toque. */
export function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  color = colors.accent,
  variant = 'primary',
  icon: Icone,
  style,
  accessibilityHint,
}: PrimaryProps) {
  const inativo = disabled || loading;
  const secundario = variant === 'secondary';
  const corTexto = secundario ? colors.label : colors.white;
  const fundo = secundario ? colors.groupedBg : color;
  return (
    <PressableScale
      onPress={onPress}
      disabled={inativo}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inativo, busy: loading }}
      style={[
        styles.primary,
        { backgroundColor: fundo, opacity: disabled ? 0.4 : 1 },
        !secundario && !disabled && color === colors.accent ? styles.sombra : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={corTexto} />
      ) : (
        <View style={styles.conteudo}>
          {Icone ? <Icone size={20} color={corTexto} strokeWidth={2.2} /> : null}
          <Text variant="bodyStrong" color={corTexto}>
            {title}
          </Text>
        </View>
      )}
    </PressableScale>
  );
}

type TextButtonProps = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
  weight?: 'regular' | 'strong';
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

/** Botão de texto: só o texto, área de toque ≥ 44. */
export function TextButton({
  title,
  onPress,
  disabled,
  color = colors.accent,
  weight = 'strong',
  style,
  accessibilityLabel,
}: TextButtonProps) {
  return (
    <Touchable
      onPress={onPress}
      disabled={disabled}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled }}
      style={[styles.text, style]}
    >
      <Text variant={weight === 'strong' ? 'bodyStrong' : 'body'} color={disabled ? colors.tertiary : color}>
        {title}
      </Text>
    </Touchable>
  );
}

/** Margem lateral padrão do botão principal. */
export function ButtonContainer({ children }: { children: ReactNode }) {
  return <View style={styles.container}>{children}</View>;
}

const styles = StyleSheet.create({
  primary: {
    height: 56,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  sombra: {
    boxShadow: shadows.accent,
  },
  conteudo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  text: {
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  container: {
    paddingHorizontal: spacing.gutter,
  },
});
