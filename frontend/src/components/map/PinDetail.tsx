import { router } from 'expo-router';
import { Camera, Eye, Flag, MapPin, Route, X } from 'lucide-react-native';
import { useState, type ReactNode } from 'react';
import { ActionSheetIOS, Alert, Platform, StyleSheet, View } from 'react-native';

import { mensagemDeErro } from '../../api/client';
import { useConfirmarOcorrencia } from '../../api/hooks';
import type { Incidente, Ocorrencia, Radar } from '../../api/types';
import { useAuth } from '../../auth/AuthProvider';
import { escreverParaSuporte } from '../../config/links';
import { ocultarOcorrencia } from '../../state/ocultas';
import { colors } from '../../theme/tokens';
import { haQuantoTempo, segundosParaMinutos } from '../../utils/format';
import type { Coordenada } from '../../utils/geo';
import { corIncidente, rotuloCategoria } from '../../utils/incidente';
import { ICONE_INCIDENTE, META_OCORRENCIA } from '../../utils/ocorrencia';
import { PrimaryButton } from '../Buttons';
import { IconTile } from '../IconTile';
import { Touchable } from '../Pressable';
import { Text } from '../Text';

export type Selecao =
  | { tipo: 'ocorrencia'; item: Ocorrencia }
  | { tipo: 'incidente'; item: Incidente }
  | { tipo: 'radar'; item: Radar }
  | { tipo: 'lugar'; titulo: string; subtitulo: string; coordenada: Coordenada };

type Props = {
  selecao: Selecao;
  onClose: () => void;
};

function Cabecalho({
  tile,
  titulo,
  subtitulo,
  onClose,
}: {
  tile: ReactNode;
  titulo: string;
  subtitulo: string;
  onClose: () => void;
}) {
  return (
    <View style={styles.header}>
      {tile}
      <View style={styles.headerTexts}>
        <Text variant="sheetTitle" numberOfLines={2} accessibilityRole="header">
          {titulo}
        </Text>
        <Text variant="secondary" color={colors.secondaryLabel} numberOfLines={2} style={styles.headerSub}>
          {subtitulo}
        </Text>
      </View>
      <Touchable onPress={onClose} style={styles.close} accessibilityRole="button" accessibilityLabel="Fechar">
        <View style={styles.closeCircle}>
          <X size={16} color={colors.label} strokeWidth={2.6} />
        </View>
      </Touchable>
    </View>
  );
}

/**
 * Diretriz 1.2 da App Store (conteúdo gerado por usuários): toda ocorrência pode ser
 * denunciada (vai para o e-mail de suporte) ou ocultada só para quem está vendo.
 */
function opcoesDeDenuncia(item: Ocorrencia, onClose: () => void) {
  const denunciar = () => {
    ocultarOcorrencia(item.id);
    onClose();
    escreverParaSuporte(
      `Denúncia de ocorrência #${item.id}`,
      [
        `Ocorrência: #${item.id} (${item.tipo})`,
        `Registrada em: ${item.criadoEm}`,
        item.descricao ? `Texto: "${item.descricao}"` : null,
        '',
        'Motivo da denúncia (falsa, ofensiva, dados pessoais, outro):',
        '',
      ]
        .filter((l) => l !== null)
        .join('\n'),
    );
  };
  const ocultar = () => {
    ocultarOcorrencia(item.id);
    onClose();
  };

  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: 'Esta ocorrência é falsa ou ofensiva?',
        options: ['Denunciar ocorrência', 'Ocultar para mim', 'Cancelar'],
        destructiveButtonIndex: 0,
        cancelButtonIndex: 2,
      },
      (i) => (i === 0 ? denunciar() : i === 1 ? ocultar() : undefined),
    );
    return;
  }
  Alert.alert('Esta ocorrência é falsa ou ofensiva?', undefined, [
    { text: 'Denunciar ocorrência', style: 'destructive', onPress: denunciar },
    { text: 'Ocultar para mim', onPress: ocultar },
    { text: 'Cancelar', style: 'cancel' },
  ]);
}

function DetalheOcorrencia({ item, onClose }: { item: Ocorrencia; onClose: () => void }) {
  const meta = META_OCORRENCIA[item.tipo];
  const { usuario } = useAuth();
  const confirmar = useConfirmarOcorrencia();
  const [confirmadas, setConfirmadas] = useState(item.confirmacoes);
  const [feito, setFeito] = useState(false);

  const euTambemVi = () => {
    if (!usuario) {
      router.push({ pathname: '/login', params: { next: '/' } });
      return;
    }
    confirmar.mutate(item.id, {
      onSuccess: (o) => {
        setConfirmadas(o.confirmacoes);
        setFeito(true);
      },
    });
  };

  const confirmacoesTexto =
    confirmadas === 0 ? 'Nenhuma confirmação' : confirmadas === 1 ? '1 confirmação' : `${confirmadas} confirmações`;

  return (
    <View>
      <Cabecalho
        tile={<IconTile icon={meta.icone} color={meta.cor} size="large" />}
        titulo={meta.rotulo}
        subtitulo={`Reportada ${haQuantoTempo(item.criadoEm)}, ${confirmacoesTexto.toLowerCase()}`}
        onClose={onClose}
      />
      {item.descricao ? (
        <Text variant="body" style={styles.descricao}>
          {item.descricao}
        </Text>
      ) : null}
      {confirmar.error ? (
        <Text variant="caption" color={colors.redText} style={styles.feedback} accessibilityLiveRegion="polite">
          {mensagemDeErro(confirmar.error)}
        </Text>
      ) : null}
      {feito ? (
        <Text variant="captionStrong" color={colors.greenText} style={styles.feedback} accessibilityLiveRegion="polite">
          Obrigado! Sua confirmação ajuda quem passa por aqui.
        </Text>
      ) : (
        <PrimaryButton
          title="Eu também vi"
          icon={Eye}
          onPress={euTambemVi}
          loading={confirmar.isPending}
          style={styles.button}
          accessibilityHint={usuario ? undefined : 'Você precisará entrar na sua conta'}
        />
      )}
      <Touchable
        onPress={() => opcoesDeDenuncia(item, onClose)}
        style={styles.denunciar}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel="Denunciar ou ocultar esta ocorrência"
      >
        <Flag size={14} color={colors.secondaryLabel} strokeWidth={2} />
        <Text variant="caption" color={colors.secondaryLabel}>
          Denunciar ou ocultar
        </Text>
      </Touchable>
    </View>
  );
}

function DetalheIncidente({ item, onClose }: { item: Incidente; onClose: () => void }) {
  const partes = [haQuantoTempo(item.atualizadoEm)];
  if (item.atrasoSegundos && item.atrasoSegundos > 0) {
    partes.push(`+${segundosParaMinutos(item.atrasoSegundos)} min de atraso`);
  }
  return (
    <View>
      <Cabecalho
        tile={<IconTile icon={ICONE_INCIDENTE[item.categoria]} color={corIncidente(item)} size="large" />}
        titulo={item.via ? `${rotuloCategoria(item.categoria)} na ${item.via}` : rotuloCategoria(item.categoria)}
        subtitulo={partes.join(', ')}
        onClose={onClose}
      />
      {item.descricao ? (
        <Text variant="body" style={styles.descricao}>
          {item.descricao}
        </Text>
      ) : null}
    </View>
  );
}

function DetalheRadar({ item, onClose }: { item: Radar; onClose: () => void }) {
  return (
    <Cabecalho
      tile={<IconTile icon={Camera} color={colors.blue} size="large" />}
      titulo="Radar"
      subtitulo={item.velocidadeMax ? `Velocidade máxima ${item.velocidadeMax} km/h` : 'Velocidade máxima não informada'}
      onClose={onClose}
    />
  );
}

function DetalheLugar({
  titulo,
  subtitulo,
  coordenada,
  onClose,
}: {
  titulo: string;
  subtitulo: string;
  coordenada: Coordenada;
  onClose: () => void;
}) {
  return (
    <View>
      <Cabecalho
        tile={<IconTile icon={MapPin} color={colors.accent} size="large" />}
        titulo={titulo}
        subtitulo={subtitulo}
        onClose={onClose}
      />
      <PrimaryButton
        title="Planejar rota até aqui"
        icon={Route}
        style={styles.button}
        onPress={() =>
          router.navigate({
            pathname: '/rotas',
            params: {
              destLat: String(coordenada.latitude),
              destLng: String(coordenada.longitude),
              destLabel: titulo,
            },
          })
        }
      />
    </View>
  );
}

/** Card exibido na sheet ao tocar num pino. */
export function PinDetail({ selecao, onClose }: Props) {
  switch (selecao.tipo) {
    case 'ocorrencia':
      return <DetalheOcorrencia key={selecao.item.id} item={selecao.item} onClose={onClose} />;
    case 'incidente':
      return <DetalheIncidente item={selecao.item} onClose={onClose} />;
    case 'radar':
      return <DetalheRadar item={selecao.item} onClose={onClose} />;
    case 'lugar':
      return (
        <DetalheLugar
          titulo={selecao.titulo}
          subtitulo={selecao.subtitulo}
          coordenada={selecao.coordenada}
          onClose={onClose}
        />
      );
  }
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 10,
    paddingTop: 2,
    gap: 14,
  },
  headerSub: {
    marginTop: 2,
  },
  headerTexts: {
    flex: 1,
  },
  close: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.groupedBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  descricao: {
    marginHorizontal: 20,
    marginTop: 16,
    padding: 16,
    borderRadius: 16,
    backgroundColor: colors.groupedBg,
    overflow: 'hidden',
  },
  feedback: {
    paddingHorizontal: 20,
    marginTop: 14,
  },
  button: {
    marginHorizontal: 20,
    marginTop: 18,
  },
  denunciar: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 12,
    marginTop: 4,
  },
});
