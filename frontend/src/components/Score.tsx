import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  Easing,
} from 'react-native-reanimated';

import type { Classificacao } from '../api/types';
import { colors } from '../theme/tokens';
import { corClassificacao, corTextoClassificacao } from '../utils/incidente';
import { Text } from './Text';

export const ROTULO_CLASSIFICACAO: Record<Classificacao, string> = {
  SEGURA: 'Segura',
  ATENCAO: 'Atenção',
  EVITE: 'Evite',
};

const SEGMENTOS = 10;

function Segmento({ cheio, cor, ordem, animar }: { cheio: boolean; cor: string; ordem: number; animar: boolean }) {
  const p = useSharedValue(animar ? 0 : 1);
  useEffect(() => {
    if (!animar) {
      p.value = 1;
      return;
    }
    p.value = 0;
    p.value = withDelay(120 + ordem * 45, withTiming(1, { duration: 260, easing: Easing.out(Easing.cubic) }));
  }, [animar, ordem, p, cheio, cor]);
  const estilo = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ scaleY: 0.4 + 0.6 * p.value }] }));
  return (
    <View style={styles.vaga}>
      {cheio ? <Animated.View style={[styles.cheio, { backgroundColor: cor }, estilo]} /> : null}
    </View>
  );
}

type MeterProps = {
  /** 0 a 100. */
  nota: number;
  classificacao: Classificacao;
  /** Cor neutra (para a rota descartada na comparação). */
  apagado?: boolean;
  /** Anima o preenchimento ao aparecer (respeita "reduzir movimento"). */
  animar?: boolean;
  height?: number;
  style?: StyleProp<ViewStyle>;
};

/**
 * A régua da nota: dez segmentos como faixas de sinalização no asfalto.
 * Cada segmento vale 10 pontos.
 */
export function ScoreMeter({ nota, classificacao, apagado, animar = true, height = 10, style }: MeterProps) {
  const reduzir = useReducedMotion();
  const cheios = Math.max(0, Math.min(SEGMENTOS, Math.round(nota / 10)));
  const cor = apagado ? colors.tertiary : corClassificacao(classificacao);
  return (
    <View
      style={[styles.regua, { height }, style]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Nota de segurança ${nota} de 100`}
      accessibilityValue={{ min: 0, max: 100, now: nota }}
    >
      {Array.from({ length: SEGMENTOS }).map((_, i) => (
        <Segmento key={i} cheio={i < cheios} cor={cor} ordem={i} animar={animar && !reduzir} />
      ))}
    </View>
  );
}

type NumberProps = {
  nota: number;
  classificacao: Classificacao;
  size?: 'regular' | 'large';
  apagado?: boolean;
};

/** O número da nota, grande, na cor da classificação, com "/100" discreto. */
export function ScoreNumber({ nota, classificacao, size = 'regular', apagado }: NumberProps) {
  const cor = apagado ? colors.tertiary : corTextoClassificacao(classificacao);
  const grande = size === 'large';
  return (
    <View style={styles.numero} accessible accessibilityLabel={`Nota ${nota} de 100, ${ROTULO_CLASSIFICACAO[classificacao]}`}>
      <Text variant={grande ? 'score' : 'stat'} color={cor} style={grande ? null : styles.numeroMedio}>
        {nota}
      </Text>
      <Text variant="captionStrong" color={colors.secondaryLabel} style={grande ? styles.de100Grande : styles.de100}>
        /100
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  regua: {
    flexDirection: 'row',
    gap: 4,
  },
  vaga: {
    flex: 1,
    borderRadius: 3,
    backgroundColor: colors.fill,
    overflow: 'hidden',
  },
  cheio: {
    flex: 1,
    borderRadius: 3,
  },
  numero: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  numeroMedio: {
    fontSize: 40,
    lineHeight: 42,
    letterSpacing: -1.6,
  },
  de100: {
    marginLeft: 2,
    marginBottom: 6,
  },
  de100Grande: {
    marginLeft: 3,
    marginBottom: 11,
  },
});
