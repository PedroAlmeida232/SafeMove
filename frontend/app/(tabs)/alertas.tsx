import { router } from 'expo-router';
import { ChevronRight, ShieldAlert, TriangleAlert } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppLogo } from '../../src/components/AppLogo';
import { PrimaryButton, TextButton } from '../../src/components/Buttons';
import { IconTile } from '../../src/components/IconTile';
import { LiveDot } from '../../src/components/LiveDot';
import { PressableScale } from '../../src/components/Pressable';
import { Loading } from '../../src/components/StateViews';
import { Text } from '../../src/components/Text';
import { useEspacoTabBar } from '../../src/hooks/useMapaBottom';
import { useAlertas, type Alerta } from '../../src/state/AlertasStore';
import { useRotas } from '../../src/state/RotaStore';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { haQuantoTempo } from '../../src/utils/format';

/** Re-renderiza a cada minuto para atualizar o "há X min". */
function useRelogio(): number {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 60_000);
    return () => clearInterval(t);
  }, []);
  return agora;
}

function CardAlerta({ alerta, agora }: { alerta: Alerta; agora: number }) {
  const tempo = haQuantoTempo(alerta.criadoEm, agora);
  const risco = alerta.nivel === 'risco';
  const cor = risco ? colors.red : colors.orange;
  return (
    <View style={styles.card} accessible accessibilityLabel={`${alerta.titulo}. ${alerta.texto}. ${tempo}`}>
      <View style={[styles.faixa, { backgroundColor: cor }]} />
      <View style={styles.cardCorpo}>
        <View style={styles.cardTopo}>
          <IconTile icon={risco ? ShieldAlert : TriangleAlert} color={cor} />
          <Text variant="bodyStrong" style={styles.flex} numberOfLines={2}>
            {alerta.titulo}
          </Text>
          <Text variant="caption" color={colors.secondaryLabel}>
            {tempo}
          </Text>
        </View>
        <Text variant="secondary" color={colors.label} style={styles.cardTexto}>
          {alerta.texto}
        </Text>
      </View>
    </View>
  );
}

export default function AlertasScreen() {
  const insets = useSafeAreaInsets();
  const espacoTabBar = useEspacoTabBar();
  const { alertas, carregado, limpar } = useAlertas();
  const { ativo } = useRotas();
  const agora = useRelogio();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.cabecalho}>
        <Text variant="display" accessibilityRole="header">
          Alertas
        </Text>
        {alertas.length > 0 ? <TextButton title="Limpar" weight="regular" onPress={limpar} /> : null}
      </View>

      {ativo ? (
        <PressableScale
          style={styles.ativo}
          scaleTo={0.98}
          onPress={() => router.push({ pathname: '/rota/alternativa', params: { segura: String(ativo.rota.indice) } })}
          accessibilityRole="button"
          accessibilityLabel={`Monitorando o trajeto até ${ativo.destinoLabel}`}
        >
          <LiveDot />
          <View style={styles.flex}>
            <Text variant="captionStrong" color={colors.greenText}>
              Monitorando agora
            </Text>
            <Text variant="bodyStrong" numberOfLines={1}>
              Até {ativo.destinoLabel}
            </Text>
          </View>
          <ChevronRight size={20} color={colors.greenText} strokeWidth={2.4} />
        </PressableScale>
      ) : null}

      {!carregado ? (
        <Loading />
      ) : (
        <FlatList
          data={alertas}
          keyExtractor={(a) => a.id}
          renderItem={({ item }) => <CardAlerta alerta={item} agora={agora} />}
          contentContainerStyle={[
            styles.lista,
            { paddingBottom: espacoTabBar + 12 },
            alertas.length === 0 && styles.listaVazia,
          ]}
          ItemSeparatorComponent={() => <View style={styles.espaco} />}
          ListEmptyComponent={
            <View style={styles.vazio}>
              <View style={styles.vazioMarca}>
                <AppLogo variant="glyph" size={72} color={colors.accent} />
              </View>
              <Text variant="title" style={styles.vazioTitulo}>
                Nenhum alerta por enquanto
              </Text>
              <Text variant="secondary" color={colors.secondaryLabel} style={styles.vazioTexto}>
                Inicie um trajeto e o SafeMove avisa se surgir um incidente grave perto da rota ou se ela ficar
                arriscada.
              </Text>
              <PrimaryButton
                title="Planejar uma rota"
                variant="secondary"
                onPress={() => router.navigate('/rotas')}
                style={styles.vazioBotao}
              />
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.gutter,
    paddingTop: 20,
    paddingBottom: 16,
  },
  ativo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: spacing.gutter,
    marginBottom: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: radii.card,
    backgroundColor: colors.greenTint,
  },
  lista: {
    paddingHorizontal: spacing.gutter,
  },
  listaVazia: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  espaco: {
    height: 10,
  },
  card: {
    flexDirection: 'row',
    backgroundColor: colors.groupedBg,
    borderRadius: radii.card,
    overflow: 'hidden',
  },
  faixa: {
    width: 5,
  },
  cardCorpo: {
    flex: 1,
    padding: 16,
  },
  cardTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardTexto: {
    marginTop: 10,
  },
  vazio: {
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  vazioMarca: {
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vazioTitulo: {
    marginTop: 24,
    textAlign: 'center',
  },
  vazioTexto: {
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 320,
  },
  vazioBotao: {
    marginTop: 24,
    alignSelf: 'stretch',
  },
});
