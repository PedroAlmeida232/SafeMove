import { CircleAlert, MapPinned, type LucideIcon } from 'lucide-react-native';
import { useEffect, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { colors, radii } from '../theme/tokens';
import { TextButton } from './Buttons';
import { Text } from './Text';

export const MENSAGEM_VAZIO = 'Nenhuma ocorrência por aqui nas últimas 24 h';

export function Loading({ label, style }: { label?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.center, style]} accessibilityLabel={label ?? 'Carregando'} accessible>
      <ActivityIndicator color={colors.accent} />
      {label ? (
        <Text variant="secondary" color={colors.secondaryLabel} style={styles.gap}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

/** Ícone dentro de um círculo suave: o "selo" dos estados vazios e de erro. */
function Selo({ icon: Icone, cor, fundo }: { icon: LucideIcon; cor: string; fundo: string }) {
  return (
    <View style={[styles.selo, { backgroundColor: fundo }]}>
      <Icone size={26} color={cor} strokeWidth={2} />
    </View>
  );
}

export function EmptyState({
  message = MENSAGEM_VAZIO,
  title,
  icon = MapPinned,
  action,
  style,
}: {
  message?: string;
  title?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.center, style]}>
      <Selo icon={icon} cor={colors.accent} fundo={colors.accentTint} />
      {title ? (
        <Text variant="sectionTitle" style={[styles.gapLarge, styles.textCenter]}>
          {title}
        </Text>
      ) : null}
      <Text variant="secondary" color={colors.secondaryLabel} style={[title ? styles.gapSmall : styles.gapLarge, styles.textCenter]}>
        {message}
      </Text>
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
  style,
}: {
  message: string;
  onRetry?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.center, style]} accessibilityLiveRegion="polite">
      <Selo icon={CircleAlert} cor={colors.redText} fundo={colors.redTint} />
      <Text variant="secondary" color={colors.secondaryLabel} style={[styles.gapLarge, styles.textCenter]}>
        {message}
      </Text>
      {onRetry ? <TextButton title="Tentar de novo" onPress={onRetry} style={styles.gapSmall} /> : null}
    </View>
  );
}

/** Bloco cinza pulsante para skeletons. */
export function Skeleton({ width, height, radius = 8, style }: {
  width: number | `${number}%`;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const reduzir = useReducedMotion();
  const o = useSharedValue(0.55);
  useEffect(() => {
    if (!reduzir) o.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [o, reduzir]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.fill }, anim, style]} />;
}

/** Skeleton de uma lista agrupada com N linhas. */
export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <View style={styles.skeletonGroup} accessibilityLabel="Carregando" accessible>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={styles.skeletonRow}>
          <Skeleton width={34} height={34} radius={11} />
          <View style={styles.skeletonTexts}>
            <Skeleton width="60%" height={14} />
            <Skeleton width="35%" height={11} style={styles.gapSmall} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 32,
  },
  selo: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: {
    marginTop: 10,
  },
  gapSmall: {
    marginTop: 6,
  },
  gapLarge: {
    marginTop: 14,
  },
  action: {
    marginTop: 18,
    alignSelf: 'stretch',
  },
  textCenter: {
    textAlign: 'center',
  },
  skeletonGroup: {
    backgroundColor: colors.groupedBg,
    borderRadius: radii.grouped,
    paddingVertical: 4,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  skeletonTexts: {
    flex: 1,
    marginLeft: 14,
  },
});
