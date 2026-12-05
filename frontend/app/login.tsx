import { router, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentProps } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { mensagemDeErro, USE_MOCK } from '../src/api/client';
import { recuperarSenha } from '../src/api/hooks';
import { useAuth } from '../src/auth/AuthProvider';
import { AppLogo } from '../src/components/AppLogo';
import { PrimaryButton, TextButton } from '../src/components/Buttons';
import { SegmentedControl } from '../src/components/SegmentedControl';
import { Text } from '../src/components/Text';
import { abrirLink, URL_PRIVACIDADE } from '../src/config/links';
import { colors, radii, spacing, type as typography } from '../src/theme/tokens';

type Modo = 'entrar' | 'criar';

const MODOS: { value: Modo; label: string }[] = [
  { value: 'entrar', label: 'Entrar' },
  { value: 'criar', label: 'Criar conta' },
];

function Campo(props: ComponentProps<typeof TextInput> & { label: string }) {
  const { label, ...rest } = props;
  const [foco, setFoco] = useState(false);
  return (
    <View style={styles.campo}>
      <Text variant="captionStrong" color={colors.secondaryLabel} style={styles.campoLabel}>
        {label}
      </Text>
      <TextInput
        placeholderTextColor={colors.tertiary}
        style={[styles.input, foco && styles.inputFoco]}
        accessibilityLabel={label}
        onFocus={() => setFoco(true)}
        onBlur={() => setFoco(false)}
        {...rest}
      />
    </View>
  );
}

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const { entrar, criarConta } = useAuth();

  const [modo, setModo] = useState<Modo>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const senhaRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);

  const criando = modo === 'criar';

  const continuar = () => {
    if (next === '/reportar') router.replace('/reportar');
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const enviar = async () => {
    setErro(null);
    if (criando && !nome.trim()) {
      setErro('Informe seu nome.');
      return;
    }
    if (!email.trim() || !senha) {
      setErro('Preencha e-mail e senha.');
      return;
    }
    if (criando && senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    setEnviando(true);
    try {
      if (criando) await criarConta(nome, email, senha);
      else await entrar(email, senha);
      continuar();
    } catch (e) {
      setErro(mensagemDeErro(e));
    } finally {
      setEnviando(false);
    }
  };

  const esqueciSenha = async () => {
    setErro(null);
    if (!email.trim().includes('@')) {
      setErro('Digite seu e-mail acima para receber o link de redefinição.');
      emailRef.current?.focus();
      return;
    }
    try {
      await recuperarSenha(email);
      Alert.alert('Confira seu e-mail', `Se houver uma conta para ${email.trim()}, enviamos um link para criar uma nova senha.`);
    } catch (e) {
      setErro(mensagemDeErro(e));
    }
  };

  const fechar = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StatusBar style="light" />
      <ScrollView
        style={styles.fundo}
        contentContainerStyle={styles.rolagem}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <View style={styles.fechar}>
            <TextButton title="Agora não" weight="regular" color={colors.white} onPress={fechar} />
          </View>
          <AppLogo variant="glyph" size={64} color={colors.white} />
          <Text variant="display" color={colors.white} accessibilityRole="header" style={styles.titulo}>
            SafeMove
          </Text>
          <Text variant="body" color="rgba(255,255,255,0.9)" style={styles.subtitulo}>
            {criando
              ? 'Crie sua conta para registrar ocorrências e ajudar quem passa por São Paulo.'
              : next === '/reportar'
                ? 'Entre para registrar uma ocorrência.'
                : 'Saiba o risco do caminho antes de sair. Entre para registrar e confirmar ocorrências.'}
          </Text>
        </View>

        <View style={[styles.formulario, { paddingBottom: insets.bottom + 24 }]}>
          <SegmentedControl
            options={MODOS}
            value={modo}
            onChange={(m) => {
              setErro(null);
              setModo(m);
            }}
            accessibilityLabel="Entrar ou criar conta"
          />

          <View style={styles.campos}>
            {criando ? (
              <Campo
                label="Nome"
                value={nome}
                onChangeText={setNome}
                placeholder="Seu nome"
                autoComplete="name"
                textContentType="name"
                returnKeyType="next"
                onSubmitEditing={() => emailRef.current?.focus()}
              />
            ) : null}
            <Campo
              ref={emailRef}
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => senhaRef.current?.focus()}
            />
            <Campo
              ref={senhaRef}
              label="Senha"
              value={senha}
              onChangeText={setSenha}
              placeholder={criando ? 'Mínimo de 6 caracteres' : 'Sua senha'}
              secureTextEntry
              autoComplete={criando ? 'new-password' : 'current-password'}
              textContentType={criando ? 'newPassword' : 'password'}
              returnKeyType="go"
              onSubmitEditing={enviar}
            />
          </View>

          {erro ? (
            <Text variant="secondary" color={colors.redText} style={styles.erro} accessibilityLiveRegion="polite">
              {erro}
            </Text>
          ) : null}

          {USE_MOCK ? (
            <Text variant="caption" color={colors.secondaryLabel} style={styles.demo}>
              Modo demonstração: qualquer e-mail e senha com 6+ caracteres funcionam.
            </Text>
          ) : null}

          <PrimaryButton
            title={criando ? 'Criar conta' : 'Entrar'}
            onPress={enviar}
            loading={enviando}
            style={styles.botao}
          />
          {criando ? (
            <Text variant="caption" color={colors.secondaryLabel} style={styles.termos}>
              Ao criar a conta, você concorda com a{' '}
              <Text
                variant="captionStrong"
                color={colors.accent}
                onPress={() => abrirLink(URL_PRIVACIDADE)}
                accessibilityRole="link"
              >
                Política de Privacidade
              </Text>
              .
            </Text>
          ) : (
            <TextButton title="Esqueci minha senha" weight="regular" onPress={esqueciSenha} style={styles.alternar} />
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.accent,
  },
  fundo: {
    flex: 1,
    backgroundColor: colors.accent,
  },
  rolagem: {
    flexGrow: 1,
  },
  hero: {
    paddingHorizontal: spacing.gutter + 4,
    paddingBottom: 36,
  },
  fechar: {
    alignSelf: 'flex-end',
    marginBottom: 12,
    marginRight: -4,
  },
  titulo: {
    marginTop: 18,
  },
  subtitulo: {
    marginTop: 8,
    maxWidth: 340,
  },
  formulario: {
    flexGrow: 1,
    backgroundColor: colors.background,
    borderTopLeftRadius: radii.sheet,
    borderTopRightRadius: radii.sheet,
    paddingHorizontal: spacing.gutter,
    paddingTop: 24,
  },
  campos: {
    marginTop: 20,
    gap: 14,
  },
  campo: {
    gap: 6,
  },
  campoLabel: {
    paddingHorizontal: 4,
  },
  input: {
    ...typography.body,
    height: 54,
    borderRadius: radii.field,
    backgroundColor: colors.groupedBg,
    paddingHorizontal: 16,
    color: colors.label,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  inputFoco: {
    borderColor: colors.accent,
    backgroundColor: colors.background,
  },
  erro: {
    marginTop: 14,
    textAlign: 'center',
  },
  demo: {
    marginTop: 14,
    textAlign: 'center',
  },
  botao: {
    marginTop: 24,
  },
  alternar: {
    alignSelf: 'center',
    marginTop: 8,
  },
  termos: {
    textAlign: 'center',
    marginTop: 14,
    paddingHorizontal: 16,
  },
});
