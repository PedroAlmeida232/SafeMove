import { Layers, Navigation } from 'lucide-react-native';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, shadows } from '../../theme/tokens';
import { PressableScale } from '../Pressable';

type Props = {
  onCenter: () => void;
  onLayers?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Botões redondos flutuantes do mapa: centralizar e (opcional) camadas. */
export function MapButtons({ onCenter, onLayers, style }: Props) {
  return (
    <View style={[styles.column, style]}>
      {onLayers ? (
        <PressableScale
          onPress={onLayers}
          scaleTo={0.92}
          style={styles.button}
          accessibilityRole="button"
          accessibilityLabel="Camadas do mapa"
        >
          <Layers size={20} color={colors.label} strokeWidth={2.2} />
        </PressableScale>
      ) : null}
      <PressableScale
        onPress={onCenter}
        scaleTo={0.92}
        style={styles.button}
        accessibilityRole="button"
        accessibilityLabel="Centralizar na minha localização"
      >
        <Navigation size={20} color={colors.blue} strokeWidth={2.2} fill={colors.blue} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  column: {
    gap: 10,
  },
  button: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.floating,
  },
});
