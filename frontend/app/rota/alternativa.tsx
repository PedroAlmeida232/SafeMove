import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowRight, Flag, Navigation, ShieldCheck, X } from 'lucide-react-native';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { RotaAvaliada } from '../../src/api/types';
import { PrimaryButton } from '../../src/components/Buttons';
import { CompactRouteBar } from '../../src/components/CompactRouteBar';
import { GroupedList } from '../../src/components/GroupedList';
import { LiveDot } from '../../src/components/LiveDot';
import { MapPin } from '../../src/components/map/MapPin';
import { RouteLine } from '../../src/components/map/RouteLine';
import { RouteMap, type RouteMapHandle } from '../../src/components/map/RouteMap';
import { UserDot } from '../../src/components/map/UserDot';
import { Pill } from '../../src/components/Pill';
import { Row } from '../../src/components/Row';
import { ScoreMeter, ScoreNumber } from '../../src/components/Score';
import { RotaIndisponivel } from '../../src/components/RotaIndisponivel';
import { Sheet } from '../../src/components/Sheet';
import { SheetHeader } from '../../src/components/SheetHeader';
import { Text } from '../../src/components/Text';
import { useRotaPorIndice } from '../../src/hooks/useRotaSelecionada';
import { useTopoFlutuante } from '../../src/hooks/useMapaBottom';
import { pedirPermissaoNotificacoes } from '../../src/state/AlertasStore';
import { useLocation } from '../../src/state/LocationProvider';
import { useRotas } from '../../src/state/RotaStore';
import { colors, radii } from '../../src/theme/tokens';
import { diferencaComSinal, metrosParaKm, segundosParaMinutos, segundosParaTexto } from '../../src/utils/format';

/** Laranja e verde com contraste AA sobre fundo cinza-claro. */
const COR_PIOR = colors.orangeText;
const COR_MELHOR = colors.greenText;

function Diferenca({ valor, menorEhMelhor }: { valor: number; menorEhMelhor: boolean }) {
  if (valor === 0) return null;
  const melhor = menorEhMelhor ? valor < 0 : valor > 0;
  return (
    <Text variant="bodyStrong" color={melhor ? COR_MELHOR : COR_PIOR} style={styles.diff}>
      {diferencaComSinal(valor)}
    </Text>
  );
}

/** Quando a rota segura foi escolhida direto, comparamos com a alternativa mais rápida. */
function escolherDescartada(rotas: RotaAvaliada[], segura: RotaAvaliada): RotaAvaliada | undefined {
  return rotas
    .filter((r) => r.indice !== segura.indice)
    .reduce<RotaAvaliada | undefined>((m, r) => (!m || r.duracaoSegundos < m.duracaoSegundos ? r : m), undefined);
}

export default function RotaAlternativaScreen() {
  const params = useLocalSearchParams<{ segura: string; descartada?: string }>();
  const insets = useSafeAreaInsets();
  const topo = useTopoFlutuante();
  const mapRef = useRef<RouteMapHandle>(null);
  const { planejamento, ativo, iniciarTrajeto, encerrarTrajeto } = useRotas();
  const { posicao } = useLocation();

  const segura = useRotaPorIndice(params.segura);
  const descartadaParam = useRotaPorIndice(params.descartada);
  const descartada = useMemo(
    () => descartadaParam ?? (planejamento && segura ? escolherDescartada(planejamento.rotas, segura) : undefined),
    [descartadaParam, planejamento, segura],
  );

  const navegando =
    ativo !== null && segura !== undefined && ativo.rota.indice === segura.indice && ativo.destinoLabel === planejamento?.destinoLabel;

  const padding = useMemo(
    () => ({ top: topo + 80, right: 48, bottom: navegando ? 300 : 500, left: 48 }),
    [topo, navegando],
  );

  // Durante o trajeto, a câmera acompanha a posição do usuário.
  useEffect(() => {
    if (navegando && posicao) mapRef.current?.seguir(posicao);
  }, [navegando, posicao]);

  if (!planejamento || !segura) return <RotaIndisponivel />;

  const minSegura = segundosParaMinutos(segura.duracaoSegundos);
  const fim = segura.pontos[segura.pontos.length - 1];

  const iniciar = async () => {
    iniciarTrajeto(segura);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
    pedirPermissaoNotificacoes().catch(() => undefined);
  };

  const encerrar = () => {
    encerrarTrajeto();
    router.navigate('/');
  };

  return (
    <View style={styles.container}>
      <RouteMap ref={mapRef} pontos={segura.pontos} padding={padding}>
        {descartada && !navegando ? <RouteLine coordinates={descartada.pontos} variant="descartada" /> : null}
        <RouteLine coordinates={segura.pontos} variant="segura" />
        {fim ? (
          <MapPin
            coordinate={fim}
            color={colors.accent}
            icon={Flag}
            accessibilityLabel={`Destino: ${planejamento.destinoLabel}`}
          />
        ) : null}
        {posicao ? <UserDot coordinate={posicao} /> : segura.pontos[0] ? <UserDot coordinate={segura.pontos[0]} /> : null}
      </RouteMap>

      <View style={[styles.topo, { top: topo }]} pointerEvents="box-none">
        <CompactRouteBar
          origem={planejamento.origemLabel}
          destino={planejamento.destinoLabel}
          tempo={segundosParaTexto(segura.duracaoSegundos)}
          tempoColor={colors.greenText}
          onBack={() => router.back()}
        />
      </View>

      <Sheet bottomPadding={insets.bottom + 12}>
        {navegando ? (
          <>
            <View style={styles.aoVivo}>
              <LiveDot size={12} />
              <Text variant="captionStrong" color={colors.greenText}>
                Monitorando a rota
              </Text>
            </View>
            <SheetHeader
              size="large"
              title={`${segundosParaTexto(segura.duracaoSegundos)} até ${planejamento.destinoLabel}`}
              subtitle={`${metrosParaKm(segura.distanciaMetros)} pela rota mais segura`}
            />
            <Text variant="secondary" color={colors.secondaryLabel} style={styles.explica}>
              Vamos avisar se surgir um incidente grave perto da rota ou se ela ficar arriscada.
            </Text>
            <PrimaryButton
              title="Encerrar trajeto"
              variant="secondary"
              icon={X}
              onPress={encerrar}
              style={styles.botao}
            />
          </>
        ) : (
          <>
            <SheetHeader
              tag={<Pill label="Segura" icon={ShieldCheck} color={colors.green} variant="soft" />}
              size="large"
              title="Rota mais segura encontrada"
              subtitle="Evita o trecho com ocorrências recentes."
            />

            <View style={styles.comparacao}>
              {descartada ? (
                <>
                  <View style={styles.coluna}>
                    <Text variant="captionStrong" color={colors.secondaryLabel}>
                      Rota anterior
                    </Text>
                    <ScoreNumber nota={descartada.nota} classificacao={descartada.classificacao} apagado />
                    <ScoreMeter
                      nota={descartada.nota}
                      classificacao={descartada.classificacao}
                      apagado
                      animar={false}
                      height={8}
                      style={styles.reguaPequena}
                    />
                  </View>
                  <ArrowRight size={20} color={colors.tertiary} strokeWidth={2.4} style={styles.seta} />
                </>
              ) : null}
              <View style={styles.coluna}>
                <Text variant="captionStrong" color={colors.greenText}>
                  Esta rota
                </Text>
                <ScoreNumber nota={segura.nota} classificacao={segura.classificacao} />
                <ScoreMeter nota={segura.nota} classificacao={segura.classificacao} height={8} style={styles.reguaPequena} />
              </View>
            </View>

            <GroupedList style={styles.lista}>
              <Row
                title="Tempo"
                right={
                  <View style={styles.valor}>
                    <Text variant="bodyStrong">{minSegura} min</Text>
                    {descartada ? (
                      <Diferenca
                        valor={minSegura - segundosParaMinutos(descartada.duracaoSegundos)}
                        menorEhMelhor
                      />
                    ) : null}
                  </View>
                }
              />
              <Row
                title="Ocorrências no trajeto"
                right={
                  <View style={styles.valor}>
                    <Text variant="bodyStrong">{segura.resumo.ocorrenciasRecentes}</Text>
                    {descartada ? (
                      <Diferenca
                        valor={segura.resumo.ocorrenciasRecentes - descartada.resumo.ocorrenciasRecentes}
                        menorEhMelhor
                      />
                    ) : null}
                  </View>
                }
              />
            </GroupedList>
            <PrimaryButton title="Iniciar trajeto" icon={Navigation} onPress={iniciar} style={styles.botao} />
          </>
        )}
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
  aoVivo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  comparacao: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: radii.card,
    backgroundColor: colors.groupedBg,
  },
  coluna: {
    flex: 1,
  },
  seta: {
    marginHorizontal: 14,
  },
  reguaPequena: {
    marginTop: 8,
  },
  lista: {
    marginHorizontal: 20,
  },
  valor: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  diff: {
    marginLeft: 8,
    minWidth: 28,
    textAlign: 'right',
  },
  botao: {
    marginHorizontal: 20,
    marginTop: 18,
  },
  explica: {
    paddingHorizontal: 20,
  },
});
