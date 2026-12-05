import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Check, MapPin } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mensagemDeErro } from '../../src/api/client';
import { useCriarOcorrencia } from '../../src/api/hooks';
import type { TipoOcorrencia } from '../../src/api/types';
import { useAuth } from '../../src/auth/AuthProvider';
import { PrimaryButton } from '../../src/components/Buttons';
import { GroupedList } from '../../src/components/GroupedList';
import { IconTile } from '../../src/components/IconTile';
import { AjustarLocal } from '../../src/components/map/AjustarLocal';
import { ModalNavBar } from '../../src/components/ModalNavBar';
import { PressableScale } from '../../src/components/Pressable';
import { Row } from '../../src/components/Row';
import { Text } from '../../src/components/Text';
import { useEndereco } from '../../src/hooks/useEndereco';
import { useLocation } from '../../src/state/LocationProvider';
import { temConteudoImproprio } from '../../src/utils/moderacao';
import { colors, radii, spacing, tom, type as typography } from '../../src/theme/tokens';
import type { Coordenada } from '../../src/utils/geo';
import { META_OCORRENCIA, TIPOS_OCORRENCIA } from '../../src/utils/ocorrencia';

const MAX_DESCRICAO = 500;
const GAP = 10;

function CardTipo({
  tipo,
  selecionado,
  largura,
  onPress,
}: {
  tipo: TipoOcorrencia;
  selecionado: boolean;
  largura: number;
  onPress: () => void;
}) {
  const { rotulo, icone: Icone, cor } = META_OCORRENCIA[tipo];
  const t = tom(cor);
  return (
    <PressableScale
      onPress={onPress}
      scaleTo={0.95}
      accessibilityRole="radio"
      accessibilityState={{ selected: selecionado, checked: selecionado }}
      accessibilityLabel={rotulo}
      style={[styles.card, { width: largura }, selecionado && styles.cardSelecionado]}
    >
      <View style={[styles.cardIcone, { backgroundColor: selecionado ? cor : t.fundo }]}>
        <Icone size={22} color={selecionado ? colors.white : t.icone} strokeWidth={2.2} />
      </View>
      <Text variant="captionStrong" color={colors.label} style={styles.cardRotulo} numberOfLines={1}>
        {rotulo}
      </Text>
      {selecionado ? (
        <View style={styles.check}>
          <Check size={12} color={colors.white} strokeWidth={3.5} />
        </View>
      ) : null}
    </PressableScale>
  );
}

export default function NovaOcorrenciaScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { usuario, carregando: carregandoAuth } = useAuth();
  const { posicao: posicaoReal, centro, foraDeSaoPaulo } = useLocation();
  // Fora de São Paulo não sugerimos a posição atual: a API só aceita ocorrências na cidade.
  const posicao = foraDeSaoPaulo ? null : posicaoReal;
  const criar = useCriarOcorrencia();

  const [tipo, setTipo] = useState<TipoOcorrencia | null>(null);
  const [descricao, setDescricao] = useState('');
  const [ponto, setPonto] = useState<Coordenada | null>(posicao);
  const [ajustado, setAjustado] = useState(false);
  const [mapaAberto, setMapaAberto] = useState(false);
  const [erroTexto, setErroTexto] = useState<string | null>(null);
  const { endereco, carregando: carregandoEndereco } = useEndereco(ponto);

  // Quando a posição chega depois de abrir o modal, usa-a (se o usuário não ajustou).
  useEffect(() => {
    if (!ajustado && posicao && !ponto) setPonto(posicao);
  }, [posicao, ajustado, ponto]);

  // O login é exigido para reportar.
  useEffect(() => {
    if (!carregandoAuth && !usuario) router.replace({ pathname: '/login', params: { next: '/reportar' } });
  }, [carregandoAuth, usuario]);

  const larguraCard = (width - spacing.gutter * 2 - GAP * 2) / 3;
  const podeEnviar = tipo !== null && ponto !== null && !criar.isPending;

  const enviar = () => {
    if (!tipo || !ponto) return;
    const texto = descricao.trim();
    if (texto && temConteudoImproprio(texto)) {
      setErroTexto('A descrição tem palavras ofensivas. Revise o texto antes de enviar.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
      return;
    }
    setErroTexto(null);
    criar.mutate(
      { tipo, latitude: ponto.latitude, longitude: ponto.longitude, ...(texto ? { descricao: texto } : {}) },
      {
        onSuccess: (o) => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          router.replace({
            pathname: '/reportar/enviada',
            params: {
              tipo: o.tipo,
              rua: endereco?.rua ?? 'este local',
              lat: String(o.latitude),
              lng: String(o.longitude),
            },
          });
        },
        onError: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
        },
      },
    );
  };

  const subtituloLocal = [ajustado ? 'Local ajustado no mapa' : posicao ? 'Localização atual' : 'Toque para escolher', endereco?.bairro]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.container}>
      <ModalNavBar
        title="Nova ocorrência"
        leftLabel="Cancelar"
        onLeft={() => router.back()}
        rightLabel="Enviar"
        onRight={enviar}
        rightDisabled={!podeEnviar}
      />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={[styles.conteudo, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text variant="title" accessibilityRole="header" style={styles.pergunta}>
            O que aconteceu?
          </Text>
          <View style={styles.grade} accessibilityRole="radiogroup">
            {TIPOS_OCORRENCIA.map((t) => (
              <CardTipo key={t} tipo={t} selecionado={tipo === t} largura={larguraCard} onPress={() => setTipo(t)} />
            ))}
          </View>

          <GroupedList header="Onde foi?" style={styles.secao} separatorInset={64}>
            <Row
              title={
                ponto
                  ? carregandoEndereco && !endereco
                    ? 'Buscando endereço…'
                    : endereco?.rua ?? 'Endereço não identificado'
                  : 'Escolher no mapa'
              }
              subtitle={subtituloLocal}
              left={<IconTile icon={MapPin} color={colors.accent} />}
              right={carregandoEndereco ? <ActivityIndicator size="small" color={colors.tertiary} /> : undefined}
              chevron
              onPress={() => setMapaAberto(true)}
              accessibilityHint="Abre o mapa para ajustar o local"
            />
          </GroupedList>

          <Text variant="sectionTitle" accessibilityRole="header" style={[styles.secaoTitulo, styles.secao]}>
            Quer contar mais?
          </Text>
          <View style={styles.descricaoBox}>
            <TextInput
              value={descricao}
              onChangeText={(t) => {
                setDescricao(t);
                if (erroTexto) setErroTexto(null);
              }}
              maxLength={MAX_DESCRICAO}
              multiline
              placeholder="Conte o que você viu (opcional)"
              placeholderTextColor={colors.tertiary}
              style={styles.descricao}
              textAlignVertical="top"
              accessibilityLabel="Descrição"
            />
            <Text variant="caption" color={colors.tertiary} style={styles.contador}>
              {descricao.length}/{MAX_DESCRICAO}
            </Text>
          </View>

          <Text variant="caption" color={colors.secondaryLabel} style={styles.aviso}>
            Sua ocorrência fica visível para outras pessoas, sem seu nome. Não escreva dados pessoais nem ofensas.
          </Text>

          {erroTexto || criar.error ? (
            <Text variant="secondary" color={colors.redText} style={styles.erro} accessibilityLiveRegion="polite">
              {erroTexto ?? mensagemDeErro(criar.error)}
            </Text>
          ) : null}

          <PrimaryButton
            title="Enviar ocorrência"
            onPress={enviar}
            disabled={tipo === null || ponto === null}
            loading={criar.isPending}
            style={styles.botao}
            accessibilityHint={tipo === null ? 'Escolha o tipo de ocorrência primeiro' : undefined}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <AjustarLocal
        visible={mapaAberto}
        inicial={ponto ?? centro}
        onCancel={() => setMapaAberto(false)}
        onConfirm={(c) => {
          setPonto(c);
          setAjustado(true);
          setMapaAberto(false);
        }}
      />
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
  conteudo: {
    paddingHorizontal: spacing.gutter,
    paddingTop: 8,
  },
  pergunta: {
    marginBottom: 16,
  },
  secaoTitulo: {
    paddingHorizontal: 4,
    marginBottom: 10,
  },
  secao: {
    marginTop: 28,
  },
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GAP,
  },
  card: {
    height: 104,
    borderRadius: radii.card,
    backgroundColor: colors.groupedBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: 6,
  },
  cardSelecionado: {
    borderColor: colors.accent,
    backgroundColor: colors.background,
  },
  cardIcone: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRotulo: {
    marginTop: 10,
  },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descricaoBox: {
    backgroundColor: colors.groupedBg,
    borderRadius: radii.card,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 8,
  },
  descricao: {
    ...typography.body,
    color: colors.label,
    minHeight: 96,
    padding: 0,
  },
  contador: {
    textAlign: 'right',
    marginTop: 4,
  },
  aviso: {
    marginTop: 10,
    paddingHorizontal: 4,
  },
  erro: {
    marginTop: 16,
    textAlign: 'center',
  },
  botao: {
    marginTop: 24,
  },
});
