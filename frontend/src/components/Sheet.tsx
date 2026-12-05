import BottomSheet, { BottomSheetView, useBottomSheetSpringConfigs } from '@gorhom/bottom-sheet';
import { forwardRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, radii, shadows } from '../theme/tokens';

type Props = {
  children: ReactNode;
  /** Pontos de parada; sem eles a sheet assume a altura do conteúdo. */
  snapPoints?: (string | number)[];
  index?: number;
  onChange?: (index: number) => void;
  /** Espaço extra no fim do conteúdo (home indicator). */
  bottomPadding?: number;
  /** Permite arrastar até fechar. */
  closable?: boolean;
  /** Usar quando o conteúdo é uma BottomSheetScrollView. */
  scrollable?: boolean;
  /** Acrescenta a altura do conteúdo como ponto de parada extra. */
  dynamic?: boolean;
  /**
   * Distância da borda inferior. Com valor > 0 a sheet vira um cartão
   * flutuante, solto das bordas e recortado acima da tab bar.
   */
  bottomInset?: number;
};

/** Bottom sheet com raio 28, sombra difusa e pegador em cápsula. */
export const Sheet = forwardRef<BottomSheet, Props>(function Sheet(
  {
    children,
    snapPoints,
    index = 0,
    onChange,
    bottomPadding = 0,
    closable = false,
    scrollable = false,
    dynamic,
    bottomInset = 0,
  },
  ref,
) {
  const animationConfigs = useBottomSheetSpringConfigs({
    damping: 80,
    overshootClamping: true,
    stiffness: 500,
  });
  const flutuante = bottomInset > 0;

  const sheet = (
    <BottomSheet
      ref={ref}
      index={index}
      snapPoints={snapPoints}
      enableDynamicSizing={dynamic ?? !snapPoints}
      onChange={onChange}
      enablePanDownToClose={closable}
      animationConfigs={animationConfigs}
      backgroundStyle={[styles.background, flutuante ? styles.backgroundFlutuante : null]}
      handleIndicatorStyle={styles.grabber}
      handleStyle={styles.handle}
      style={styles.shadow}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
      accessible={false}
    >
      {scrollable ? (
        children
      ) : (
        <BottomSheetView style={{ paddingBottom: bottomPadding }}>{children}</BottomSheetView>
      )}
    </BottomSheet>
  );

  if (!flutuante) return sheet;
  // A sheet cresce para baixo da área visível; o recorte esconde essa parte
  // atrás da tab bar e arredonda os cantos de baixo do cartão.
  return (
    <View style={[styles.recorte, { bottom: bottomInset }]} pointerEvents="box-none">
      {sheet}
    </View>
  );
});

const styles = StyleSheet.create({
  background: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
  },
  backgroundFlutuante: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  recorte: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    overflow: 'hidden',
    borderBottomLeftRadius: radii.sheet,
    borderBottomRightRadius: radii.sheet,
  },
  shadow: {
    boxShadow: shadows.sheet,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
  },
  grabber: {
    width: 40,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: colors.grabber,
  },
  handle: {
    paddingTop: 8,
    paddingBottom: 6,
  },
});
