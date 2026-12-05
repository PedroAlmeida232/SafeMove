import { router, useLocalSearchParams } from 'expo-router';
import { Flag, Info, Shuffle, TriangleAlert } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton, TextButton } from '../../src/components/Buttons';
import { CompactRouteBar } from '../../src/components/CompactRouteBar';
import { GroupedList } from '../../src/components/GroupedList';
import { IconTile } from '../../src/components/IconTile';
import { Pill } from '../../src/components/Pill';
import { ROTULO_CLASSIFICACAO, ScoreMeter, ScoreNumber } from '../../src/components/Score';
import { MapPin } from '../../src/components/map/MapPin';
import { RiskCircle } from '../../src/components/map/RiskCircle';
import { RouteLine } from '../../src/components/map/RouteLine';
import { RouteMap } from '../../src/components/map/RouteMap';
import { UserDot } from '../../src/components/map/UserDot';
import { Row } from '../../src/components/Row';
import { RotaIndisponivel } from '../../src/components/RotaIndisponivel';
import { Sheet } from '../../src/components/Sheet';
import { SheetHeader } from '../../src/components/SheetHeader';
import { StatBlock, StatRow } from '../../src/components/StatBlock';
import { Text } from '../../src/components/Text';
import { usePontosDeRisco, useRotaPorIndice } from '../../src/hooks/useRotaSelecionada';
import { useTopoFlutuante } from '../../src/hooks/useMapaBottom';
import { melhorRota, useRotas } from '../../src/state/RotaStore';
import { colors, radii } from '../../src/theme/tokens';
import { segundosParaTexto } from '../../src/utils/format';
import { corClassificacao } from '../../src/utils/incidente';

export default function AlertaRotaScreen() {
  const { indice } = useLocalSearchParams<{ indice: string }>();
  const insets = useSafeAreaInsets();
  const topo = useTopoFlutuante();
  const { planejamento } = useRotas();
  const rota = useRotaPorIndice(indice);
  const riscos = usePontosDeRisco(rota);
  const [detalhes, setDetalhes] = useState(false);

  const padding = useMemo(
    () => ({ top: topo + 80, right: 48, bottom: 480, left: 48 }),
    [topo],
  );

  if (!planejamento || !rota) return <RotaIndisponivel />;

  const melhor = melhorRota(planejamento.rotas);
  const temAlternativa = melhor !== undefined && melhor.indice !== rota.indice && melhor.nota > rota.nota;
  const titulo = rota.resumo.assaltosRecentes > 0 ? 'Rota com risco de assalto' : 'Rota com risco';
  const subtitulo = rota.alertas[0] ?? 'Há ocorrências recentes no trajeto.';
  const inicio = rota.pontos[0];
  const fim = rota.pontos[rota.pontos.length - 1];

  return (
    <View style={styles.container}>
      <RouteMap pontos={rota.pontos} padding={padding}>
        {riscos.map((r) => (
          <RiskCircle key={r.id} center={r.centro} radius={r.raio} color={r.cor} />
        ))}
        <RouteLine coordinates={rota.pontos} variant="atual" />
        {inicio ? <UserDot coordinate={inicio} /> : null}
        {fim ? (
          <MapPin
            coordinate={fim}
            color={colors.accent}
            icon={Flag}
            accessibilityLabel={`Destino: ${planejamento.destinoLabel}`}
          />
        ) : null}
      </RouteMap>

      <View style={[styles.topo, { top: topo }]}>
        <CompactRouteBar
          origem={planejamento.origemLabel}
          destino={planejamento.destinoLabel}
          tempo={segundosParaTexto(rota.duracaoSegundos)}
          onBack={() => router.back()}
        />
      </View>

      <Sheet bottomPadding={insets.bottom + 12}>
        <SheetHeader
          tag={
            <Pill
              label={ROTULO_CLASSIFICACAO[rota.classificacao]}
              icon={TriangleAlert}
              color={corClassificacao(rota.classificacao)}
              variant="soft"
            />
          }
          size="large"
          title={titulo}
          subtitle={subtitulo}
        />

        <View style={styles.nota}>
          <View style={styles.notaLinha}>
            <ScoreNumber nota={rota.nota} classificacao={rota.classificacao} size="large" />
            <Text variant="caption" color={colors.secondaryLabel} style={styles.notaRotulo}>
              Nota de segurança{'\n'}deste trajeto
            </Text>
          </View>
          <ScoreMeter nota={rota.nota} classificacao={rota.classificacao} height={12} style={styles.regua} />
        </View>

        <StatRow>
          <StatBlock value={String(rota.resumo.ocorrenciasRecentes)} label="ocorrências recentes" />
          <StatBlock
            value={String(rota.resumo.incidentesGraves + rota.resumo.incidentesLeves)}
            label="incidentes no trânsito"
          />
          <StatBlock value={String(rota.resumo.radares)} label={rota.resumo.radares === 1 ? 'radar' : 'radares'} />
        </StatRow>

        <View style={styles.acoes}>
          {temAlternativa ? (
            <PrimaryButton
              title="Traçar rota alternativa"
              icon={Shuffle}
              onPress={() =>
                router.push({
                  pathname: '/rota/alternativa',
                  params: { segura: String(melhor.indice), descartada: String(rota.indice) },
                })
              }
            />
          ) : (
            <View style={styles.aviso} accessible accessibilityLiveRegion="polite">
              <Info size={18} color={colors.secondaryLabel} strokeWidth={2} />
              <Text variant="secondary" color={colors.secondaryLabel} style={styles.avisoTexto}>
                Esta já é a opção mais segura no momento
              </Text>
            </View>
          )}
          <TextButton
            title={detalhes ? 'Ocultar detalhes' : 'Ver detalhes'}
            onPress={() => setDetalhes((d) => !d)}
            style={styles.detalhesBotao}
          />
        </View>

        {detalhes ? (
          <GroupedList style={styles.lista} separatorInset={56}>
            {rota.alertas.length > 0 ? (
              rota.alertas.map((a, i) => (
                <Row key={i} title={a} left={<IconTile icon={TriangleAlert} color={colors.orange} />} />
              ))
            ) : (
              <Row title="Nenhum alerta específico para este trajeto." />
            )}
          </GroupedList>
        ) : null}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.groupedBg,
  },
  topo: {
    position: 'absolute',
    left: 12,
    right: 12,
  },
  nota: {
    paddingHorizontal: 20,
    marginBottom: 18,
  },
  notaLinha: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  notaRotulo: {
    textAlign: 'right',
    marginBottom: 10,
  },
  regua: {
    marginTop: 12,
  },
  acoes: {
    paddingHorizontal: 20,
    marginTop: 18,
  },
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.groupedBg,
    borderRadius: radii.button,
    minHeight: 56,
    paddingHorizontal: 16,
  },
  avisoTexto: {
    flex: 1,
  },
  detalhesBotao: {
    alignSelf: 'center',
    marginTop: 4,
  },
  lista: {
    marginHorizontal: 20,
    marginTop: 4,
  },
});
