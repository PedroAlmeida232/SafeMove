import { Children, Fragment, isValidElement, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, hairline, radii } from '../theme/tokens';
import { Text } from './Text';

type Props = {
  value: string;
  label: string;
  color?: string;
  /** Texto pequeno ao lado do valor (ex.: "/100"). */
  suffix?: string;
};

/** Estatística: número grande em cima, legenda embaixo. */
export function StatBlock({ value, label, color = colors.label, suffix }: Props) {
  return (
    <View style={styles.block} accessible accessibilityLabel={`${value}${suffix ?? ''} ${label}`}>
      <View style={styles.valueRow}>
        <Text variant="stat" color={color}>
          {value}
        </Text>
        {suffix ? (
          <Text variant="captionStrong" color={colors.secondaryLabel} style={styles.suffix}>
            {suffix}
          </Text>
        ) : null}
      </View>
      <Text variant="caption" color={colors.secondaryLabel} numberOfLines={2}>
        {label}
      </Text>
    </View>
  );
}

/** Faixa única com as estatísticas lado a lado, separadas por fios verticais. */
export function StatRow({ children }: { children: ReactNode }) {
  const itens = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {itens.map((item, i) => (
          <Fragment key={item.key ?? i}>
            {i > 0 ? <View style={styles.divisor} /> : null}
            {item}
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
  },
  row: {
    flexDirection: 'row',
    backgroundColor: colors.groupedBg,
    borderRadius: radii.grouped,
    paddingVertical: 14,
  },
  divisor: {
    width: hairline * 2,
    backgroundColor: colors.separator,
    marginVertical: 4,
  },
  block: {
    flex: 1,
    paddingHorizontal: 16,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  suffix: {
    marginLeft: 2,
  },
});
