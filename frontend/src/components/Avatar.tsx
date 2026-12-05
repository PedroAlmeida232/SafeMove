import { User } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '../theme/tokens';
import { Text } from './Text';

type Props = {
  initials: string;
  size?: number;
};

/** Avatar redondo com iniciais rosa sobre fundo rosado. */
export function Avatar({ initials, size = 32 }: Props) {
  return (
    <View style={[styles.base, { width: size, height: size, borderRadius: size / 2 }]}>
      {initials ? (
        <Text
          variant="captionStrong"
          color={colors.accentDeep}
          style={{ fontFamily: fonts.black, fontSize: size * 0.38, lineHeight: size * 0.48, letterSpacing: -size * 0.01 }}
        >
          {initials}
        </Text>
      ) : (
        <User size={size * 0.5} color={colors.accent} strokeWidth={2} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
