import type BottomSheet from '@gorhom/bottom-sheet';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, ChevronDown, ChevronUp, CircleAlert, ShieldCheck, TriangleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Keyboard, Linking, ScrollView, StyleSheet, View } from 'react-native';
import type MapView from 'react-native-maps';

import { mensagemDeErro } from '../../src/api/client';
import { useAreasRisco, useIncidentes, useOcorrencias, useRadares } from '../../src/api/hooks';
import { TextButton } from '../../src/components/Buttons';
import { LayerChip } from '../../src/components/Chip';
import { GroupedList } from '../../src/components/GroupedList';
import { IconTile } from '../../src/components/IconTile';
import { BaseMap } from '../../src/components/map/BaseMap';
import { MapButtons } from '../../src/components/map/MapButtons';
import { MapPin } from '../../src/components/map/MapPin';
import { PinDetail, type Selecao } from '../../src/components/map/PinDetail';
import { RiskCircle } from '../../src/components/map/RiskCircle';
import { RouteLine } from '../../src/components/map/RouteLine';
import { UserDot } from '../../src/components/map/UserDot';
import { Touchable } from '../../src/components/Pressable';
import { Row } from '../../src/components/Row';
import { SearchBar } from '../../src/components/SearchBar';
import { Sheet } from '../../src/components/Sheet';
import { Text } from '../../src/components/Text';
import { useIdentidade } from '../../src/hooks/useIdentidade';
import { useEspacoTabBar, useTopoFlutuante } from '../../src/hooks/useMapaBottom';
import { useLocation } from '../../src/state/LocationProvider';
import { useRotas } from '../../src/state/RotaStore';
import { colors, spacing, tom } from '../../src/theme/tokens';
import { haQuantoTempo, metrosParaKm } from '../../src/utils/format';
import { dentroDeSaoPaulo, distanciaMetros, type Coordenada } from '../../src/utils/geo';
import { corAreaRisco, corIncidente, GRAVIDADE_GRAVE, raioAreaRisco, rotuloCategoria } from '../../src/utils/incidente';
import { ICONE_INCIDENTE, META_OCORRENCIA } from '../../src/utils/ocorrencia';

const DELTA = { latitudeDelta: 0.025, longitudeDelta: 0.025 };
const RAIO_ALERTAS_M = 2000;
/** Altura da sheet recolhida: pegador + linha de status da região. */
const SNAP_RECOLHIDO = 96;
const MAX_ITENS_PERTO = 6;

type Camadas = { transito: boolean; areasRisco: boolean; ocorrencias: boolean; radares: boolean };

const CAMADAS: { chave: keyof Camadas; rotulo: string; cor: string }[] = [
  { chave: 'transito', rotulo: 'Trânsito', cor: colors.green },
  { chave: 'areasRisco', rotulo: 'Áreas de risco', cor: colors.red },
  { chave: 'ocorrencias', rotulo: 'Ocorrências', cor: colors.orange },
  { chave: 'radares', rotulo: 'Radares', cor: colors.blue },
];

type ItemPerto = {
  chave: string;
  titulo: string;
  detalhe: string;
  cor: string;
  icone: typeof Camera;
  distancia: number;
  grave: boolean;
  selecao: Selecao;
  coordenada: Coordenada;
};

function Legenda() {
  const itens = [
    { cor: colors.green, rotulo: 'Livre' },
    { cor: colors.orange, rotulo: 'Moderado' },
    { cor: colors.red, rotulo: 'Intenso' },
  ];
  return (
    <View style={styles.legenda} accessible accessibilityLabel="Legenda do trânsito: verde livre, laranja moderado, vermelho intenso">
      <Text variant="captionStrong" color={colors.secondaryLabel}>
        Trânsito
      </Text>
      {itens.map((i) => (
        <View key={i.rotulo} style={styles.legendaItem}>
          <View style={[styles.legendaBarra, { backgroundColor: i.cor }]} />
          <Text variant="caption" color={colors.secondaryLabel}>
            {i.rotulo}
          </Text>
        </View>
      ))}
    </View>
  );
}

/** Círculo de status da região, à esquerda do título da sheet. */
function Sinal({ cor, carregando, icone: Icone }: { cor: string; carregando?: boolean; icone: typeof Camera }) {
  const t = tom(cor);
  return (
    <View style={[styles.sinal, { backgroundColor: t.fundo }]}>
      {carregando ? <ActivityIndicator color={t.icone} /> : <Icone size={22} color={t.icone} strokeWidth={2.3} />}
    </View>
  );
}

export default function MapaScreen() {
  const mapRef = useRef<MapView>(null);
  const sheetRef = useRef<BottomSheet>(null);
  const topo = useTopoFlutuante();
  const espacoTabBar = useEspacoTabBar();
  const { posicao, centro, foraDeSaoPaulo, permissao, pedirPermissao } = useLocation();
  const { iniciais, logado } = useIdentidade();
  const { ativo } = useRotas();
  const params = useLocalSearchParams<{ focoLat?: string; focoLng?: string }>();

  const [camadas, setCamadas] = useState<Camadas>({
    transito: true,
    areasRisco: true,
    ocorrencias: true,
    radares: false,
  });
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const [aberta, setAberta] = useState(false);
  const [busca, setBusca] = useState('');
  const [buscando, setBuscando] = useState(false);

  // Incidentes e ocorrências alimentam o status da região mesmo com a camada desligada.
  const incidentes = useIncidentes(centro);
  const ocorrencias = useOcorrencias(centro);
  const radares = useRadares(centro, camadas.radares);
  const areas = useAreasRisco(camadas.areasRisco);

  // Centraliza na posição real assim que ela chega pela primeira vez.
  const centralizouRef = useRef(false);
  useEffect(() => {
    if (posicao && !centralizouRef.current) {
      centralizouRef.current = true;
      if (!foraDeSaoPaulo) mapRef.current?.animateToRegion({ ...posicao, ...DELTA }, 500);
    }
  }, [posicao, foraDeSaoPaulo]);

  // Foco vindo de outra tela (ex.: depois de enviar uma ocorrência).
  useEffect(() => {
    const lat = Number(params.focoLat);
    const lng = Number(params.focoLng);
    if (params.focoLat && Number.isFinite(lat) && Number.isFinite(lng)) {
      mapRef.current?.animateToRegion({ latitude: lat, longitude: lng, ...DELTA }, 500);
    }
  }, [params.focoLat, params.focoLng]);

  /** O que há de relevante perto do centro, do mais próximo ao mais distante. */
  const perto = useMemo<ItemPerto[]>(() => {
    const itens: ItemPerto[] = [];
    for (const i of incidentes.data ?? []) {
      const d = distanciaMetros(centro, i);
      if (i.gravidade < GRAVIDADE_GRAVE || d > RAIO_ALERTAS_M) continue;
      itens.push({
        chave: `i-${i.id}`,
        titulo: i.via ? `${rotuloCategoria(i.categoria)} na ${i.via}` : rotuloCategoria(i.categoria),
        detalhe: `${metrosParaKm(d)} daqui, ${haQuantoTempo(i.atualizadoEm)}`,
        cor: corIncidente(i),
        icone: ICONE_INCIDENTE[i.categoria],
        distancia: d,
        grave: true,
        selecao: { tipo: 'incidente', item: i },
        coordenada: i,
      });
    }
    for (const o of ocorrencias.data ?? []) {
      const d = distanciaMetros(centro, o);
      const meta = META_OCORRENCIA[o.tipo];
      itens.push({
        chave: `o-${o.id}`,
        titulo: meta.rotulo,
        detalhe: `${metrosParaKm(d)} daqui, ${haQuantoTempo(o.criadoEm)}`,
        cor: meta.cor,
        icone: meta.icone,
        distancia: d,
        grave: o.tipo === 'ASSALTO',
        selecao: { tipo: 'ocorrencia', item: o },
        coordenada: o,
      });
    }
    return itens.sort((a, b) => a.distancia - b.distancia);
  }, [incidentes.data, ocorrencias.data, centro]);

  const totalAlertas = perto.length;
  const temGrave = perto.some((p) => p.grave);

  const selecionar = useCallback((s: Selecao) => {
    setSelecao(s);
    sheetRef.current?.snapToIndex(1);
  }, []);

  const fecharDetalhe = useCallback(() => setSelecao(null), []);

  const alternar = (chave: keyof Camadas) => (v: boolean) => setCamadas((c) => ({ ...c, [chave]: v }));

  const alternarSheet = () => sheetRef.current?.snapToIndex(aberta ? 0 : 1);

  const irPara = (item: ItemPerto) => {
    // Garante que o pino apareça no mapa ao abrir o item.
    if (item.selecao.tipo === 'incidente') setCamadas((c) => ({ ...c, transito: true }));
    if (item.selecao.tipo === 'ocorrencia') setCamadas((c) => ({ ...c, ocorrencias: true }));
    mapRef.current?.animateToRegion({ ...item.coordenada, latitudeDelta: 0.012, longitudeDelta: 0.012 }, 450);
    selecionar(item.selecao);
  };

  const centralizar = () => {
    if (posicao && foraDeSaoPaulo) {
      mapRef.current?.animateToRegion({ ...centro, ...DELTA }, 400);
      Alert.alert('Fora da área do SafeMove', 'Por enquanto o SafeMove cobre só a cidade de São Paulo. Mostrando o centro da cidade.');
      return;
    }
    if (posicao) {
      mapRef.current?.animateToRegion({ ...posicao, ...DELTA }, 400);
      return;
    }
    Alert.alert(
      'Localização desativada',
      'Permita o acesso à localização para centralizar o mapa em você.',
      [
        { text: 'Agora não', style: 'cancel' },
        {
          text: 'Permitir',
          onPress: () => (permissao === 'negada' ? Linking.openSettings() : pedirPermissao()),
        },
      ],
    );
  };

  const buscar = async () => {
    const termo = busca.trim();
    if (!termo) return;
    Keyboard.dismiss();
    setBuscando(true);
    try {
      const resultados = await Location.geocodeAsync(`${termo}, São Paulo, SP`);
      const achado = resultados.find((r) => dentroDeSaoPaulo(r));
      if (!achado) {
        Alert.alert('Endereço não encontrado', 'Não encontramos esse endereço na cidade de São Paulo.');
        return;
      }
      const coordenada: Coordenada = { latitude: achado.latitude, longitude: achado.longitude };
      let subtitulo = 'São Paulo, SP';
      try {
        const [end] = await Location.reverseGeocodeAsync(coordenada);
        if (end) subtitulo = [end.district, end.city ?? end.subregion].filter(Boolean).join(', ') || subtitulo;
      } catch {
        // Mantém o subtítulo padrão.
      }
      mapRef.current?.animateToRegion({ ...coordenada, ...DELTA }, 500);
      selecionar({ tipo: 'lugar', titulo: termo, subtitulo, coordenada });
    } catch {
      Alert.alert('Busca indisponível', 'Não foi possível buscar o endereço agora. Tente de novo.');
    } finally {
      setBuscando(false);
    }
  };

  const erroDados = incidentes.error ?? ocorrencias.error;
  const carregandoAlertas = incidentes.isPending || ocorrencias.isPending;
  const atualizadoEm = Math.max(incidentes.dataUpdatedAt, ocorrencias.dataUpdatedAt);
  const quando = atualizadoEm > 0 ? haQuantoTempo(new Date(atualizadoEm).toISOString()) : 'agora';

  const status = carregandoAlertas
    ? { cor: colors.gray, icone: ShieldCheck, titulo: 'Olhando a região…', detalhe: 'Num raio de 2 km de você' }
    : erroDados
      ? { cor: colors.red, icone: CircleAlert, titulo: 'Sem dados da região', detalhe: mensagemDeErro(erroDados) }
      : totalAlertas > 0
        ? {
            cor: temGrave ? colors.red : colors.orange,
            icone: TriangleAlert,
            titulo: `${totalAlertas} ${totalAlertas === 1 ? 'alerta' : 'alertas'} perto de você`,
            detalhe: `Num raio de 2 km, atualizado ${quando}`,
          }
        : {
            cor: colors.green,
            icone: ShieldCheck,
            titulo: 'Tudo calmo por aqui',
            detalhe: `Nada num raio de 2 km, atualizado ${quando}`,
          };

  const mapPaddingBottom = SNAP_RECOLHIDO + espacoTabBar;

  return (
    <View style={styles.container}>
      <BaseMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={{ ...centro, ...DELTA }}
        showsUserLocation={false}
        showsMyLocationButton={false}
        showsCompass={false}
        showsTraffic={camadas.transito}
        toolbarEnabled={false}
        pitchEnabled={false}
        onPress={() => Keyboard.dismiss()}
        mapPadding={{ top: 0, right: 0, bottom: mapPaddingBottom, left: 0 }}
      >
        {camadas.areasRisco
          ? (areas.data ?? []).map((a) => {
              const cor = corAreaRisco(a);
              return cor ? <RiskCircle key={a.distrito} center={a} radius={raioAreaRisco(a)} color={cor} /> : null;
            })
          : null}

        {ativo ? (
          <RouteLine
            coordinates={ativo.rota.pontos}
            variant={ativo.rota.classificacao === 'SEGURA' ? 'segura' : 'atual'}
          />
        ) : null}

        {camadas.transito
          ? (incidentes.data ?? []).map((i) => (
              <MapPin
                key={`i-${i.id}`}
                coordinate={i}
                color={corIncidente(i)}
                icon={ICONE_INCIDENTE[i.categoria]}
                selected={selecao?.tipo === 'incidente' && selecao.item.id === i.id}
                onPress={() => selecionar({ tipo: 'incidente', item: i })}
                accessibilityLabel={`${rotuloCategoria(i.categoria)}${i.via ? ` na ${i.via}` : ''}`}
              />
            ))
          : null}

        {camadas.ocorrencias
          ? (ocorrencias.data ?? []).map((o) => (
              <MapPin
                key={`o-${o.id}`}
                coordinate={o}
                color={META_OCORRENCIA[o.tipo].cor}
                icon={META_OCORRENCIA[o.tipo].icone}
                selected={selecao?.tipo === 'ocorrencia' && selecao.item.id === o.id}
                onPress={() => selecionar({ tipo: 'ocorrencia', item: o })}
                accessibilityLabel={`Ocorrência: ${META_OCORRENCIA[o.tipo].rotulo}`}
                zIndex={10}
              />
            ))
          : null}

        {camadas.radares
          ? (radares.data ?? []).map((r) => (
              <MapPin
                key={`r-${r.id}`}
                coordinate={r}
                color={colors.blue}
                icon={Camera}
                selected={selecao?.tipo === 'radar' && selecao.item.id === r.id}
                onPress={() => selecionar({ tipo: 'radar', item: r })}
                accessibilityLabel={`Radar${r.velocidadeMax ? `, ${r.velocidadeMax} km/h` : ''}`}
              />
            ))
          : null}

        {selecao?.tipo === 'lugar' ? (
          <MapPin
            coordinate={selecao.coordenada}
            color={colors.accent}
            icon={ShieldCheck}
            selected
            accessibilityLabel={selecao.titulo}
          />
        ) : null}

        {posicao ? <UserDot coordinate={posicao} /> : null}
      </BaseMap>

      <View style={[styles.topo, { top: topo }]} pointerEvents="box-none">
        <View style={styles.busca}>
          <SearchBar
            value={busca}
            onChangeText={setBusca}
            onSubmit={buscar}
            onClear={() => {
              setBusca('');
              if (selecao?.tipo === 'lugar') setSelecao(null);
            }}
            loading={buscando}
            initials={logado ? iniciais : ''}
            onAvatarPress={() => router.navigate('/perfil')}
          />
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chips}
          style={styles.chipsScroll}
          accessibilityLabel="Camadas do mapa"
        >
          {CAMADAS.map((c) => (
            <LayerChip
              key={c.chave}
              label={c.rotulo}
              color={c.cor}
              value={camadas[c.chave]}
              onValueChange={alternar(c.chave)}
            />
          ))}
        </ScrollView>
      </View>

      <MapButtons onCenter={centralizar} style={[styles.botoes, { bottom: mapPaddingBottom + 14 }]} />

      <Sheet
        ref={sheetRef}
        snapPoints={[SNAP_RECOLHIDO]}
        dynamic
        index={0}
        bottomInset={espacoTabBar}
        bottomPadding={20}
        onChange={(i) => setAberta(i > 0)}
      >
        {selecao ? (
          <PinDetail selecao={selecao} onClose={fecharDetalhe} />
        ) : (
          <>
            <Touchable
              onPress={alternarSheet}
              activeOpacity={0.7}
              style={styles.status}
              accessibilityRole="button"
              accessibilityLabel={`${status.titulo}. ${status.detalhe}`}
              accessibilityHint={aberta ? 'Recolhe a lista' : 'Mostra o que há perto de você'}
            >
              <Sinal cor={status.cor} icone={status.icone} carregando={carregandoAlertas} />
              <View style={styles.statusTextos}>
                <Text variant="sectionTitle" numberOfLines={1}>
                  {status.titulo}
                </Text>
                <Text variant="caption" color={colors.secondaryLabel} numberOfLines={1}>
                  {status.detalhe}
                </Text>
              </View>
              {erroDados ? (
                <TextButton
                  title="Tentar de novo"
                  onPress={() => {
                    incidentes.refetch();
                    ocorrencias.refetch();
                  }}
                />
              ) : aberta ? (
                <ChevronDown size={22} color={colors.tertiary} strokeWidth={2.4} />
              ) : (
                <ChevronUp size={22} color={colors.tertiary} strokeWidth={2.4} />
              )}
            </Touchable>

            {perto.length > 0 ? (
              <GroupedList style={styles.lista} separatorInset={64}>
                {perto.slice(0, MAX_ITENS_PERTO).map((p) => (
                  <Row
                    key={p.chave}
                    title={p.titulo}
                    subtitle={p.detalhe}
                    left={<IconTile icon={p.icone} color={p.cor} />}
                    chevron
                    onPress={() => irPara(p)}
                  />
                ))}
              </GroupedList>
            ) : !carregandoAlertas && !erroDados ? (
              <Text variant="secondary" color={colors.secondaryLabel} style={styles.dica}>
                Viu algo na rua? Toque no + rosa para avisar quem passa por aqui.
              </Text>
            ) : null}

            {camadas.transito ? <Legenda /> : null}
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
    left: 0,
    right: 0,
  },
  busca: {
    paddingHorizontal: spacing.mapGutter,
  },
  chipsScroll: {
    marginTop: 10,
    // Espaço para a sombra dos chips não ser cortada.
    paddingBottom: 12,
  },
  chips: {
    paddingHorizontal: spacing.mapGutter,
    gap: 8,
    paddingBottom: 4,
  },
  botoes: {
    position: 'absolute',
    right: spacing.mapGutter + 4,
  },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 2,
    paddingBottom: 14,
    minHeight: 64,
  },
  sinal: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  statusTextos: {
    flex: 1,
    marginRight: 8,
  },
  lista: {
    marginHorizontal: 12,
  },
  dica: {
    paddingHorizontal: 20,
  },
  legenda: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 16,
    paddingHorizontal: 20,
  },
  legendaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendaBarra: {
    width: 18,
    height: 6,
    borderRadius: 3,
  },
});
