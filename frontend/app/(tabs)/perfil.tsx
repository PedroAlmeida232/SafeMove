import { router } from 'expo-router';
import { LifeBuoy, LogOut, ShieldCheck, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mensagemDeErro } from '../../src/api/client';
import { useAuth } from '../../src/auth/AuthProvider';
import Constants from 'expo-constants';

import { AppLogo } from '../../src/components/AppLogo';
import { Avatar } from '../../src/components/Avatar';
import { PressableScale } from '../../src/components/Pressable';
import { GroupedList } from '../../src/components/GroupedList';
import { IconTile } from '../../src/components/IconTile';
import { Row } from '../../src/components/Row';
import { ErrorState, Loading, Skeleton } from '../../src/components/StateViews';
import { Text } from '../../src/components/Text';
import { abrirLink, EMAIL_SUPORTE, escreverParaSuporte, URL_PRIVACIDADE } from '../../src/config/links';
import { useIdentidade } from '../../src/hooks/useIdentidade';
import { useEspacoTabBar } from '../../src/hooks/useMapaBottom';
import { colors, radii, spacing } from '../../src/theme/tokens';

const VERSAO = Constants.expoConfig?.version ?? '1.0.0';

export default function PerfilScreen() {
  const insets = useSafeAreaInsets();
  const espacoTabBar = useEspacoTabBar();
  const { carregando, sair, excluirConta } = useAuth();
  const [excluindo, setExcluindo] = useState(false);
  const { logado, nome, email, iniciais, perfil } = useIdentidade();

  const confirmarSaida = () =>
    Alert.alert('Sair da conta?', 'Você ainda poderá ver o mapa sem entrar.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: () => sair().catch(() => undefined) },
    ]);

  // Diretriz 5.1.1(v) da App Store: quem cria conta no app precisa conseguir excluí-la no app.
  const confirmarExclusao = () =>
    Alert.alert(
      'Excluir sua conta?',
      'Seus dados de cadastro serão apagados e você sairá do app. Essa ação não pode ser desfeita.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir conta',
          style: 'destructive',
          onPress: async () => {
            setExcluindo(true);
            try {
              await excluirConta();
              Alert.alert('Conta excluída', 'Seus dados foram apagados.');
            } catch (e) {
              Alert.alert('Não foi possível excluir', mensagemDeErro(e));
            } finally {
              setExcluindo(false);
            }
          },
        },
      ],
    );

  const sobre = (
    <GroupedList header="Sobre o SafeMove" style={styles.lista} separatorInset={64}>
      <Row
        title="Política de privacidade"
        left={<IconTile icon={ShieldCheck} color={colors.blue} />}
        chevron
        onPress={() => abrirLink(URL_PRIVACIDADE)}
      />
      <Row
        title="Ajuda e suporte"
        subtitle={EMAIL_SUPORTE ?? undefined}
        left={<IconTile icon={LifeBuoy} color={colors.green} />}
        chevron
        onPress={() => escreverParaSuporte('Suporte SafeMove')}
      />
    </GroupedList>
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.conteudo, { paddingTop: insets.top + 20, paddingBottom: espacoTabBar + 16 }]}
    >
      <Text variant="display" accessibilityRole="header">
        Perfil
      </Text>

      {carregando ? (
        <Loading />
      ) : !logado ? (
        <>
          <View style={styles.convite}>
            <AppLogo variant="glyph" size={56} color={colors.white} />
            <Text variant="title" color={colors.white} style={styles.conviteTitulo}>
              Ajude quem passa pelo mesmo caminho
            </Text>
            <Text variant="secondary" color="rgba(255,255,255,0.86)" style={styles.conviteTexto}>
              Entre para registrar ocorrências e confirmar o que outras pessoas viram.
            </Text>
            <PressableScale
              onPress={() => router.push('/login')}
              style={styles.conviteBotao}
              accessibilityRole="button"
              accessibilityLabel="Entrar"
            >
              <Text variant="bodyStrong" color={colors.accent}>
                Entrar
              </Text>
            </PressableScale>
          </View>
          {sobre}
        </>
      ) : (
        <>
          <View style={styles.cabecalho}>
            <Avatar initials={iniciais} size={72} />
            <View style={styles.flex}>
              {perfil.isPending && !nome ? (
                <>
                  <Skeleton width={160} height={22} />
                  <Skeleton width={200} height={15} style={styles.gap} />
                </>
              ) : (
                <>
                  <Text variant="title" numberOfLines={2}>
                    {nome ?? 'Usuário SafeMove'}
                  </Text>
                  {email ? (
                    <Text variant="secondary" color={colors.secondaryLabel} style={styles.gap} numberOfLines={1}>
                      {email}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </View>

          {perfil.isError ? (
            <ErrorState
              message={`Não foi possível carregar seu perfil. ${mensagemDeErro(perfil.error)}`}
              onRetry={() => perfil.refetch()}
            />
          ) : null}

          <GroupedList header="Conta" style={styles.lista} separatorInset={64}>
            <Row title="Sair" left={<IconTile icon={LogOut} color={colors.gray} />} onPress={confirmarSaida} />
          </GroupedList>

          {sobre}

          <GroupedList
            style={styles.lista}
            separatorInset={64}
            footer="Apaga seus dados de cadastro e encerra a sessão. Não dá para desfazer."
          >
            <Row
              title="Excluir conta"
              titleColor={colors.redText}
              left={<IconTile icon={Trash2} color={colors.red} />}
              right={excluindo ? <ActivityIndicator size="small" color={colors.tertiary} /> : undefined}
              onPress={excluindo ? undefined : confirmarExclusao}
              accessibilityHint="Apaga sua conta e seus dados de cadastro"
            />
          </GroupedList>
        </>
      )}

      <View style={styles.assinatura} accessible accessibilityLabel={`SafeMove, versão ${VERSAO}`}>
        <AppLogo size={28} />
        <Text variant="caption" color={colors.secondaryLabel}>
          SafeMove {VERSAO}, feito em São Paulo
        </Text>
      </View>
    </ScrollView>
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
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 24,
    marginBottom: 12,
  },
  convite: {
    marginTop: 24,
    padding: 24,
    borderRadius: radii.card,
    backgroundColor: colors.accent,
    overflow: 'hidden',
  },
  conviteTitulo: {
    marginTop: 18,
  },
  conviteTexto: {
    marginTop: 8,
  },
  conviteBotao: {
    marginTop: 22,
    height: 52,
    borderRadius: radii.button,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gap: {
    marginTop: 4,
  },
  lista: {
    marginTop: 28,
  },
  assinatura: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 40,
  },
});
