import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TAB_BAR } from '../theme/tokens';

/** Topo dos elementos flutuantes do mapa (abaixo do notch). */
export function useTopoFlutuante(): number {
  const insets = useSafeAreaInsets();
  return insets.top + 8;
}

/** Distância entre a tab bar flutuante e a borda inferior da tela. */
export function useBaseTabBar(): number {
  const insets = useSafeAreaInsets();
  return insets.bottom > 0 ? Math.max(insets.bottom - 10, TAB_BAR.minBottom) : TAB_BAR.minBottom;
}

/**
 * Espaço que o conteúdo das abas precisa reservar embaixo para não ficar
 * escondido atrás da tab bar flutuante.
 */
export function useEspacoTabBar(): number {
  return useBaseTabBar() + TAB_BAR.height + 12;
}
