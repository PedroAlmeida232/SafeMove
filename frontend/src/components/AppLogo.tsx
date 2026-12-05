import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, G, Mask, Path, Rect } from 'react-native-svg';

import { colors } from '../theme/tokens';
import { Text } from './Text';

/**
 * Marca do SafeMove: um trajeto em "S" que sai de um ponto de origem (anel)
 * e chega ao destino (ponto cheio). Desenhada num viewBox 100×100.
 */
const TRAJETO = 'M 60 25 H 44.5 A 12.5 12.5 0 0 0 44.5 50 H 55.5 A 12.5 12.5 0 0 1 55.5 75 H 37';

function Trajeto({ cor, id }: { cor: string; id: string }) {
  return (
    <>
      <Defs>
        <Mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
          <Rect width="100" height="100" fill="#fff" />
          <Circle cx="68" cy="25" r="5.6" fill="#000" />
        </Mask>
      </Defs>
      <G mask={`url(#${id})`}>
        <Path d={TRAJETO} fill="none" stroke={cor} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx="68" cy="25" r="8.2" fill="none" stroke={cor} strokeWidth={5.2} />
      </G>
      <Circle cx="33" cy="75" r="9.5" fill={cor} />
    </>
  );
}

type Props = {
  size?: number;
  /**
   * `tile`: quadrado arredondado rosa com o trajeto branco (ícone do app).
   * `glyph`: só o trajeto, na cor pedida (para fundos coloridos ou estados vazios).
   */
  variant?: 'tile' | 'glyph';
  color?: string;
};

export function AppLogo({ size = 40, variant = 'tile', color }: Props) {
  // Ids únicos: vários logos na mesma tela não podem compartilhar a máscara.
  const id = `sm-mask-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const tile = variant === 'tile';
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="SafeMove" style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        {tile ? <Rect width="100" height="100" rx="23" fill={color ?? colors.accent} /> : null}
        <Trajeto cor={tile ? colors.white : (color ?? colors.accent)} id={id} />
      </Svg>
    </View>
  );
}

/** Marca + nome, para o login e o rodapé do perfil. */
export function Wordmark({ size = 32, color = colors.label, tileColor }: { size?: number; color?: string; tileColor?: string }) {
  return (
    <View style={styles.wordmark} accessible accessibilityRole="header" accessibilityLabel="SafeMove">
      <AppLogo size={size} color={tileColor} />
      <Text
        variant="title"
        color={color}
        style={{ fontSize: size * 0.82, lineHeight: size * 0.98, letterSpacing: -size * 0.03 }}
        importantForAccessibility="no"
      >
        SafeMove
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wordmark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
