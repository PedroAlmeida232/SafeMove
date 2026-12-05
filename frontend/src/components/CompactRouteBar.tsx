import { ChevronLeft } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, radii, shadows } from '../theme/tokens';
import { Touchable } from './Pressable';
import { Text } from './Text';

type Props = {
  origem: string;
  destino: string;
  tempo: string;
  tempoColor?: string;
  onBack: () => void;
};

/** Cápsula flutuante: voltar, origem e destino empilhados, tempo à direita. */
export function CompactRouteBar({ origem, destino, tempo, tempoColor = colors.label, onBack }: Props) {
  return (
    <View style={styles.bar}>
      <Touchable
        onPress={onBack}
        hitSlop={4}
        style={styles.back}
        accessibilityRole="button"
        accessibilityLabel="Voltar"
      >
        <View style={styles.backCircle}>
          <ChevronLeft size={20} color={colors.label} strokeWidth={2.6} />
        </View>
      </Touchable>
      <View style={styles.trilho} importantForAccessibility="no-hide-descendants">
        <View style={styles.origem} />
        <View style={styles.linha} />
        <View style={styles.destino} />
      </View>
      <View style={styles.textos} accessible accessibilityLabel={`De ${origem} para ${destino}`}>
        <Text variant="caption" color={colors.secondaryLabel} numberOfLines={1}>
          {origem}
        </Text>
        <Text variant="secondaryStrong" numberOfLines={1}>
          {destino}
        </Text>
      </View>
      <View style={styles.tempo}>
        <Text variant="secondaryStrong" color={tempoColor}>
          {tempo}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    height: 60,
    borderRadius: radii.capsule,
    backgroundColor: colors.background,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    paddingRight: 8,
    boxShadow: shadows.floating,
  },
  back: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.groupedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trilho: {
    width: 12,
    alignItems: 'center',
    marginLeft: 6,
    marginRight: 10,
  },
  origem: {
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: colors.blue,
  },
  linha: {
    width: 2,
    height: 8,
    backgroundColor: colors.separator,
    marginVertical: 2,
  },
  destino: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  textos: {
    flex: 1,
  },
  tempo: {
    marginLeft: 8,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: radii.capsule,
    backgroundColor: colors.groupedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
