import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '../theme/tokens';
import { Text } from './Text';

type Props = {
  title: string;
  subtitle?: string;
  /** Tile grande à esquerda. */
  tile?: ReactNode;
  right?: ReactNode;
  /** Etiqueta acima do título (ex.: classificação da rota). */
  tag?: ReactNode;
  size?: 'regular' | 'large';
};

/** Cabeçalho de sheet: tile, título forte e subtítulo secundário. */
export function SheetHeader({ title, subtitle, tile, right, tag, size = 'regular' }: Props) {
  return (
    <View style={styles.row}>
      {tile ? <View style={styles.tile}>{tile}</View> : null}
      <View style={styles.texts}>
        {tag ? <View style={styles.tag}>{tag}</View> : null}
        <Text variant={size === 'large' ? 'title' : 'sheetTitle'} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? (
          <Text variant="secondary" color={colors.secondaryLabel} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  tile: {
    marginRight: 14,
  },
  texts: {
    flex: 1,
  },
  tag: {
    marginBottom: 8,
  },
  subtitle: {
    marginTop: 3,
  },
});
