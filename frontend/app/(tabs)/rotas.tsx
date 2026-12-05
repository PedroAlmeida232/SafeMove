import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowUpDown,
  Bike,
  Camera,
  Car,
  ChevronRight,
  Clock,
  Footprints,
  Siren,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ApiError, mensagemDeErro } from '../../src/api/client';
import { useAvaliarRota } from '../../src/api/hooks';
import { buscarLugares, type Lugar } from '../../src/api/lugares';
import type { ModoTransporte, Ponto, RotaAvaliada } from '../../src/api/types';
import { PrimaryButton } from '../../src/components/Buttons';
import { Pill } from '../../src/components/Pill';
import { PressableScale, Touchable } from '../../src/components/Pressable';
import { ScoreMeter, ScoreNumber } from '../../src/components/Score';
import { SegmentedControl } from '../../src/components/SegmentedControl';
import { ErrorState, SkeletonList } from '../../src/components/StateViews';
import { MENSAGEM_FORA_DE_SP, SugestoesEndereco } from '../../src/components/SugestoesEndereco';
import { Text } from '../../src/components/Text';
import { useLocation } from '../../src/state/LocationProvider';
import { useEspacoTabBar } from '../../src/hooks/useMapaBottom';
import { melhorRota, useRotas, type Planejamento } from '../../src/state/RotaStore';
import { colors, radii, shadows, spacing, type as typography } from '../../src/theme/tokens';
import { metrosParaKm, segundosParaMinutos, segundosParaTexto } from '../../src/utils/format';
import { corTextoClassificacao } from '../../src/utils/incidente';

const MINHA_LOCALIZACAO = 'Minha localização';

const MODOS: { value: ModoTransporte; label: string; icon: LucideIcon }[] = [
  { value: 'CARRO', label: 'Carro', icon: Car },
  { value: 'A_PE', label: 'A pé', icon: Footprints },
  { value: 'BICICLETA', label: 'Bike', icon: Bike },
];

type Campo = { texto: string; ponto: Ponto | null };
type NomeCampo = 'origem' | 'destino';

function textoStatus(r: RotaAvaliada, recomendada: boolean): string {
  if (r.classificacao === 'SEGURA') return recomendada ? 'Trajeto mais seguro' : 'Trajeto seguro';
  if (r.classificacao === 'ATENCAO') return 'Atenção no trajeto';
  return 'Risco no trajeto';
}

async function resolverPonto(campo: Campo, posicao: Ponto | null, nome: string): Promise<Ponto> {
  if (campo.ponto) return campo.ponto;
  const texto = campo.texto.trim();
  if (!texto || texto === MINHA_LOCALIZACAO) {
    if (!posicao) throw new Error('Não conseguimos sua localização. Digite um endereço de origem.');
    return posicao;
  }
  // Texto digitado sem escolher uma sugestão: vale o primeiro endereço encontrado na cidade.
  const { lugares, foraDeSaoPaulo } = await buscarLugares(texto);
  const achado = lugares[0];
  if (!achado) {
    throw new Error(
      foraDeSaoPaulo
        ? `O endereço de ${nome} fica fora de São Paulo. ${MENSAGEM_FORA_DE_SP}`
        : `Não encontramos o endereço de ${nome} em São Paulo.`,
    );
  }
  return { latitude: achado.latitude, longitude: achado.longitude };
}

/** Fatos curtos do trajeto, mostrados embaixo da régua da nota. */
function fatosDaRota(r: RotaAvaliada): { icone: LucideIcon; texto: string }[] {
  const fatos: { icone: LucideIcon; texto: string }[] = [];
  const ocorr = r.resumo.ocorrenciasRecentes;
  fatos.push({
    icone: Siren,
    texto: ocorr === 0 ? 'Sem ocorrências' : ocorr === 1 ? '1 ocorrência' : `${ocorr} ocorrências`,
  });
  if (r.resumo.incidentesGraves > 0) {
    fatos.push({
      icone: TriangleAlert,
      texto: r.resumo.incidentesGraves === 1 ? '1 incidente grave' : `${r.resumo.incidentesGraves} incidentes graves`,
    });
  }
  if (r.resumo.radares > 0) {
    fatos.push({ icone: Camera, texto: r.resumo.radares === 1 ? '1 radar' : `${r.resumo.radares} radares` });
  }
  if (r.atrasoTransitoSegundos >= 60) {
    fatos.push({ icone: Clock, texto: `+${segundosParaMinutos(r.atrasoTransitoSegundos)} min de trânsito` });
  }
  return fatos;
}

/** O card de rota: a nota é o protagonista, tempo e distância vêm depois. */
function CartaoRota({
  rota,
  numero,
  recomendada,
  onPress,
}: {
  rota: RotaAvaliada;
  numero: number;
  recomendada: boolean;
  onPress: () => void;
}) {
  const status = textoStatus(rota, recomendada);
  const nome = `Rota ${numero}`;
  const fatos = fatosDaRota(rota);
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.98}
      accessibilityRole="button"
      accessibilityLabel={`${nome}${recomendada ? ', recomendada' : ''}, nota ${rota.nota} de 100, ${status}, ${segundosParaTexto(rota.duracaoSegundos)}, ${metrosParaKm(rota.distanciaMetros)}`}
      style={[styles.cartao, recomendada && styles.cartaoRecomendado]}
    >
      <View style={styles.cartaoTopo}>
        <Text variant="captionStrong" color={colors.secondaryLabel}>
          {nome}
        </Text>
        {recomendada ? <Pill label="Recomendada" color={colors.accent} variant="soft" /> : null}
        <View style={styles.flexo} />
        <ChevronRight size={18} color={colors.tertiary} strokeWidth={2.4} />
      </View>
      <View style={styles.cartaoMeio}>
        <View>
          <ScoreNumber nota={rota.nota} classificacao={rota.classificacao} />
          <Text variant="secondaryStrong" color={corTextoClassificacao(rota.classificacao)}>
            {status}
          </Text>
        </View>
        <View style={styles.cartaoTempo}>
          <Text variant="sheetTitle">{segundosParaTexto(rota.duracaoSegundos)}</Text>
          <Text variant="caption" color={colors.secondaryLabel}>
            {metrosParaKm(rota.distanciaMetros)}
          </Text>
        </View>
      </View>
      <ScoreMeter nota={rota.nota} classificacao={rota.classificacao} style={styles.regua} />
      <View style={styles.fatos}>
        {fatos.map((f) => (
          <View key={f.texto} style={styles.fato}>
            <f.icone size={14} color={colors.secondaryLabel} strokeWidth={2.2} />
            <Text variant="caption" color={colors.secondaryLabel}>
              {f.texto}
            </Text>
          </View>
        ))}
      </View>
    </PressableScale>
  );
}

export default function PlanejarRotaScreen() {
  const insets = useSafeAreaInsets();
  const espacoTabBar = useEspacoTabBar();
  const { posicao } = useLocation();
  const { planejamento, definirPlanejamento } = useRotas();
  const avaliar = useAvaliarRota();
  const params = useLocalSearchParams<{ destLat?: string; destLng?: string; destLabel?: string }>();

  const [origem, setOrigem] = useState<Campo>({ texto: MINHA_LOCALIZACAO, ponto: null });
  const [destino, setDestino] = useState<Campo>({ texto: '', ponto: null });
  const [modo, setModo] = useState<ModoTransporte>('CARRO');
  const [erroLocal, setErroLocal] = useState<string | null>(null);
  const [resolvendo, setResolvendo] = useState(false);
  /** Campo em edição: as sugestões aparecem para ele até um endereço ser escolhido. */
  const [editando, setEditando] = useState<NomeCampo | null>(null);

  // Destino vindo da busca no mapa ("Planejar rota até aqui").
  useEffect(() => {
    const lat = Number(params.destLat);
    const lng = Number(params.destLng);
    if (params.destLat && Number.isFinite(lat) && Number.isFinite(lng)) {
      setDestino({ texto: params.destLabel ?? 'Destino', ponto: { latitude: lat, longitude: lng } });
    }
  }, [params.destLat, params.destLng, params.destLabel]);

  const campoEditado = editando === 'origem' ? origem : editando === 'destino' ? destino : null;
  const sugerir = campoEditado !== null && campoEditado.ponto === null && campoEditado.texto !== MINHA_LOCALIZACAO;

  const escolherLugar = (lugar: Lugar) => {
    const campo: Campo = { texto: lugar.titulo, ponto: { latitude: lugar.latitude, longitude: lugar.longitude } };
    if (editando === 'origem') setOrigem(campo);
    else setDestino(campo);
    setEditando(null);
    setErroLocal(null);
    Keyboard.dismiss();
  };

  const inverter = () => {
    setOrigem(destino.texto ? destino : { texto: '', ponto: null });
    setDestino(origem);
  };

  const executar = async () => {
    Keyboard.dismiss();
    setEditando(null);
    setErroLocal(null);
    avaliar.reset();
    if (!destino.texto.trim()) {
      setErroLocal('Informe o destino.');
      return;
    }
    setResolvendo(true);
    let o: Ponto;
    let d: Ponto;
    try {
      o = await resolverPonto(origem, posicao, 'origem');
      d = await resolverPonto(destino, posicao, 'destino');
    } catch (e) {
      setErroLocal(mensagemDeErro(e));
      setResolvendo(false);
      return;
    }
    setResolvendo(false);
    avaliar.mutate(
      { origem: o, destino: d, modo },
      {
        onSuccess: (rotas) => {
          const p: Planejamento = {
            origem: o,
            destino: d,
            origemLabel: origem.texto.trim() || MINHA_LOCALIZACAO,
            destinoLabel: destino.texto.trim(),
            modo,
            rotas,
          };
          definirPlanejamento(p);
        },
      },
    );
  };

  const escolher = (rota: RotaAvaliada) => {
    const indice = String(rota.indice);
    if (rota.classificacao === 'SEGURA') router.push({ pathname: '/rota/alternativa', params: { segura: indice } });
    else router.push({ pathname: '/rota/alerta', params: { indice } });
  };

  const erroApi = avaliar.error
    ? avaliar.error instanceof ApiError && avaliar.error.status === 503
      ? 'Não foi possível calcular rotas agora'
      : mensagemDeErro(avaliar.error)
    : null;
  const carregando = resolvendo || avaliar.isPending;
  const rotas = planejamento?.rotas ?? [];
  const recomendada = rotas.length > 1 ? melhorRota(rotas) : undefined;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.conteudo, { paddingTop: insets.top + 20, paddingBottom: espacoTabBar + 16 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Text variant="display" accessibilityRole="header">
          Para onde?
        </Text>
        <Text variant="secondary" color={colors.secondaryLabel} style={styles.lead}>
          Comparamos os caminhos pelo risco, não só pelo tempo.
        </Text>

        <View style={styles.bilhete}>
          <View style={styles.trilho} importantForAccessibility="no-hide-descendants">
            <View style={styles.marcaOrigem} />
            <View style={styles.tracejado}>
              {[0, 1, 2, 3].map((i) => (
                <View key={i} style={styles.traco} />
              ))}
            </View>
            <View style={styles.marcaDestino} />
          </View>
          <View style={styles.campos}>
            <View style={styles.campo}>
              <Text variant="caption" color={colors.secondaryLabel}>
                Saindo de
              </Text>
              <TextInput
                value={origem.texto}
                onChangeText={(t) => setOrigem({ texto: t, ponto: null })}
                onFocus={() => {
                  setEditando('origem');
                  if (origem.texto === MINHA_LOCALIZACAO) setOrigem({ texto: '', ponto: null });
                }}
                onBlur={() => !origem.texto.trim() && setOrigem({ texto: MINHA_LOCALIZACAO, ponto: null })}
                placeholder="Origem"
                placeholderTextColor={colors.tertiary}
                style={[styles.input, origem.texto === MINHA_LOCALIZACAO && { color: colors.blueText }]}
                accessibilityLabel="Origem"
                returnKeyType="next"
              />
            </View>
            <View style={styles.divisor} />
            <View style={styles.campo}>
              <Text variant="caption" color={colors.secondaryLabel}>
                Indo para
              </Text>
              <TextInput
                value={destino.texto}
                onChangeText={(t) => setDestino({ texto: t, ponto: null })}
                onFocus={() => setEditando('destino')}
                placeholder="Destino"
                placeholderTextColor={colors.tertiary}
                style={styles.input}
                accessibilityLabel="Destino"
                returnKeyType="search"
                onSubmitEditing={executar}
              />
            </View>
          </View>
          <Touchable
            onPress={inverter}
            style={styles.inverter}
            accessibilityRole="button"
            accessibilityLabel="Inverter origem e destino"
          >
            <ArrowUpDown size={18} color={colors.label} strokeWidth={2.4} />
          </Touchable>
        </View>

        <SugestoesEndereco texto={campoEditado?.texto ?? ''} ativo={sugerir} onEscolher={escolherLugar} />

        <View style={styles.secao}>
          <SegmentedControl
            options={MODOS}
            value={modo}
            onChange={setModo}
            size="large"
            accessibilityLabel="Meio de transporte"
          />
        </View>

        <PrimaryButton
          title="Avaliar segurança da rota"
          onPress={executar}
          loading={carregando}
          style={styles.botao}
        />

        {erroLocal ? (
          <Text variant="secondary" color={colors.redText} style={styles.erroLocal} accessibilityLiveRegion="polite">
            {erroLocal}
          </Text>
        ) : null}

        {carregando ? (
          <View style={styles.resultados}>
            <Text variant="sectionTitle" style={styles.cabecalho}>
              Avaliando trajetos…
            </Text>
            <SkeletonList rows={3} />
          </View>
        ) : erroApi ? (
          <ErrorState message={erroApi} onRetry={executar} />
        ) : rotas.length > 0 ? (
          <View style={styles.resultados}>
            <Text variant="sectionTitle" accessibilityRole="header" style={styles.cabecalho}>
              {rotas.length === 1 ? '1 trajeto encontrado' : `${rotas.length} trajetos encontrados`}
            </Text>
            <View style={styles.cartoes}>
              {rotas.map((r, i) => (
                <CartaoRota
                  key={r.indice}
                  rota={r}
                  numero={i + 1}
                  recomendada={recomendada?.indice === r.indice}
                  onPress={() => escolher(r)}
                />
              ))}
            </View>
            <Text variant="caption" color={colors.secondaryLabel} style={styles.rodape}>
              A nota vai de 0 a 100 e cruza o trajeto com ocorrências recentes, trânsito e áreas de risco.
            </Text>
          </View>
        ) : avaliar.isSuccess ? (
          <ErrorState message="Nenhuma rota encontrada entre esses pontos." />
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flexo: {
    flex: 1,
  },
  conteudo: {
    paddingHorizontal: spacing.gutter,
  },
  lead: {
    marginTop: 6,
    marginBottom: 22,
  },
  bilhete: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.groupedBg,
    borderRadius: radii.card,
    paddingLeft: 18,
    paddingRight: 10,
  },
  trilho: {
    width: 14,
    alignItems: 'center',
    marginRight: 14,
  },
  marcaOrigem: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 3.5,
    borderColor: colors.blue,
    backgroundColor: colors.background,
  },
  tracejado: {
    height: 38,
    justifyContent: 'space-evenly',
    alignItems: 'center',
  },
  traco: {
    width: 2,
    height: 4,
    borderRadius: 1,
    backgroundColor: colors.tertiary,
  },
  marcaDestino: {
    width: 14,
    height: 14,
    borderRadius: 4,
    backgroundColor: colors.accent,
    transform: [{ rotate: '45deg' }],
  },
  campos: {
    flex: 1,
  },
  campo: {
    paddingTop: 12,
    paddingBottom: 6,
  },
  divisor: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
  input: {
    ...typography.bodyStrong,
    color: colors.label,
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  inverter: {
    width: 44,
    height: 44,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: colors.background,
    boxShadow: shadows.card,
  },
  secao: {
    marginTop: 16,
  },
  botao: {
    marginTop: 16,
  },
  erroLocal: {
    marginTop: 12,
    textAlign: 'center',
  },
  resultados: {
    marginTop: 32,
  },
  cabecalho: {
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  cartoes: {
    gap: 12,
  },
  cartao: {
    backgroundColor: colors.groupedBg,
    borderRadius: radii.card,
    padding: 18,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cartaoRecomendado: {
    backgroundColor: colors.background,
    borderColor: colors.accent,
    boxShadow: shadows.floating,
  },
  cartaoTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 24,
  },
  cartaoMeio: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  cartaoTempo: {
    alignItems: 'flex-end',
    paddingBottom: 2,
  },
  regua: {
    marginTop: 14,
  },
  fatos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
    rowGap: 6,
    marginTop: 14,
  },
  fato: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rodape: {
    marginTop: 14,
    paddingHorizontal: 4,
  },
});
