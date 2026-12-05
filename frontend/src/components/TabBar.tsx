import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Bell, CircleUser, Map as MapIcon, Plus, Route, type LucideIcon } from 'lucide-react-native';
import { Fragment } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { useAuth } from '../auth/AuthProvider';
import { useBaseTabBar } from '../hooks/useMapaBottom';
import { useAlertas } from '../state/AlertasStore';
import { colors, radii, shadows, TAB_BAR } from '../theme/tokens';
import { PressableScale } from './Pressable';
import { Text } from './Text';

const ABAS: Record<string, { label: string; icon: LucideIcon }> = {
  index: { label: 'Mapa', icon: MapIcon },
  rotas: { label: 'Rotas', icon: Route },
  alertas: { label: 'Alertas', icon: Bell },
  perfil: { label: 'Perfil', icon: CircleUser },
};

type ItemProps = {
  label: string;
  icon: LucideIcon;
  active: boolean;
  badge?: boolean;
  onPress: () => void;
};

function TabItem({ label, icon: Icone, active, badge, onPress }: ItemProps) {
  const cor = active ? colors.accent : colors.tabInactive;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && { opacity: 0.6 }]}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={badge ? `${label}, há alertas novos` : label}
    >
      <View style={[styles.realce, active && styles.realceAtivo]}>
        <Icone size={22} color={cor} strokeWidth={active ? 2.4 : 2} />
        {badge ? <View style={styles.badge} /> : null}
      </View>
      <Text variant="tab" color={active ? colors.accent : colors.secondaryLabel}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * Tab bar flutuante em cápsula. "Reportar" é o botão rosa do centro: a ação
 * principal do app fica sempre a um toque (e exige login).
 */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const base = useBaseTabBar();
  const { usuario } = useAuth();
  const { alertas } = useAlertas();

  const abrirReportar = () => {
    if (usuario) router.push('/reportar');
    else router.push({ pathname: '/login', params: { next: '/reportar' } });
  };

  return (
    <View style={[styles.posicao, { bottom: base }]} pointerEvents="box-none">
      <View style={styles.capsula} accessibilityRole="tablist">
        {Platform.OS === 'ios' ? (
          <BlurView intensity={70} tint="light" style={[StyleSheet.absoluteFill, styles.arredondado]} />
        ) : null}
        <View style={[StyleSheet.absoluteFill, styles.arredondado, styles.tint]} />
        {state.routes.map((route, i) => {
          const meta = ABAS[route.name];
          if (!meta) return null;
          const ativa = state.index === i;
          const onPress = () => {
            const evento = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!ativa && !evento.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Fragment key={route.key}>
              <TabItem
                label={meta.label}
                icon={meta.icon}
                active={ativa}
                badge={route.name === 'alertas' && alertas.length > 0 && !ativa}
                onPress={onPress}
              />
              {route.name === 'rotas' ? (
                <View style={styles.centro}>
                  <PressableScale
                    onPress={abrirReportar}
                    scaleTo={0.9}
                    style={styles.reportar}
                    accessibilityRole="button"
                    accessibilityLabel="Reportar ocorrência"
                  >
                    <Plus size={26} color={colors.white} strokeWidth={2.8} />
                  </PressableScale>
                </View>
              ) : null}
            </Fragment>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  posicao: {
    position: 'absolute',
    left: TAB_BAR.side,
    right: TAB_BAR.side,
  },
  capsula: {
    height: TAB_BAR.height,
    borderRadius: radii.capsule,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    boxShadow: shadows.floating,
  },
  arredondado: {
    borderRadius: radii.capsule,
    overflow: 'hidden',
  },
  tint: {
    backgroundColor: colors.tabBarBg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 56,
    gap: 1,
  },
  realce: {
    width: 44,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  realceAtivo: {
    backgroundColor: colors.accentTint,
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.accent,
    borderWidth: 1.5,
    borderColor: colors.white,
  },
  centro: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: shadows.accent,
  },
});
