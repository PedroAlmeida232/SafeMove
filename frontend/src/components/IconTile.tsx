import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, ICON_STROKE, radii, tom } from '../theme/tokens';

type Props = {
  icon: LucideIcon;
  color: string;
  /** 34 px (padrão) ou 48 px (grande). */
  size?: 'regular' | 'large';
  /**
   * `soft` (padrão): fundo suave da cor e ícone na cor legível.
   * `solid`: fundo cheio e ícone branco, para estados que pedem peso.
   */
  tone?: 'soft' | 'solid';
  iconColor?: string;
};

/** Ícone sobre um quadrado arredondado, na cor de sinalização do item. */
export function IconTile({ icon: Icone, color, size = 'regular', tone = 'soft', iconColor }: Props) {
  const grande = size === 'large';
  const suave = tone === 'soft';
  const t = tom(color);
  return (
    <View style={[grande ? styles.large : styles.regular, { backgroundColor: suave ? t.fundo : color }]}>
      <Icone
        size={grande ? 24 : 18}
        color={iconColor ?? (suave ? t.icone : colors.white)}
        strokeWidth={grande ? 2.1 : ICON_STROKE}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  regular: {
    width: 34,
    height: 34,
    borderRadius: radii.tile,
    alignItems: 'center',
    justifyContent: 'center',
  },
  large: {
    width: 48,
    height: 48,
    borderRadius: radii.tileLarge,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
