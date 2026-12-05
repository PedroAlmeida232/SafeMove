import { StyleSheet, View } from 'react-native';

import { colors, radii } from '../theme/tokens';
import { TextButton } from './Buttons';
import { PressableScale } from './Pressable';
import { Text } from './Text';

type Props = {
  title: string;
  leftLabel: string;
  onLeft: () => void;
  rightLabel?: string;
  onRight?: () => void;
  rightDisabled?: boolean;
};

/**
 * Barra de modal: pegador no topo, ação secundária à esquerda, título e a
 * ação principal à direita em cápsula rosa.
 */
export function ModalNavBar({ title, leftLabel, onLeft, rightLabel, onRight, rightDisabled }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.grabber} />
      <View style={styles.bar}>
        <View style={styles.side}>
          <TextButton title={leftLabel} weight="regular" color={colors.label} onPress={onLeft} />
        </View>
        <Text variant="bodyStrong" accessibilityRole="header" numberOfLines={1} style={styles.title}>
          {title}
        </Text>
        <View style={[styles.side, styles.right]}>
          {rightLabel && onRight ? (
            <PressableScale
              onPress={onRight}
              disabled={rightDisabled}
              hitSlop={6}
              accessibilityRole="button"
              accessibilityLabel={rightLabel}
              accessibilityState={{ disabled: rightDisabled }}
              style={[styles.acao, rightDisabled ? styles.acaoInativa : null]}
            >
              <Text variant="secondaryStrong" color={rightDisabled ? colors.tertiary : colors.white}>
                {rightLabel}
              </Text>
            </PressableScale>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    backgroundColor: colors.background,
    paddingTop: 8,
  },
  grabber: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.grabber,
  },
  bar: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  side: {
    width: 96,
    alignItems: 'flex-start',
  },
  right: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
  acao: {
    minHeight: 36,
    paddingHorizontal: 16,
    borderRadius: radii.capsule,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acaoInativa: {
    backgroundColor: colors.fill,
  },
});
