import type { TextStyle } from 'react-native';

/**
 * Sistema visual "Sinal" do SafeMove.
 *
 * As cores são as mesmas de sempre (rosa SafeMove + cores de sinalização do iOS).
 * O que muda é a linguagem: tipografia de placa de trânsito (Overpass, derivada da
 * Highway Gothic), controles flutuantes em cápsula e a nota de segurança como
 * elemento principal.
 */
export const colors = {
  accent: '#E11D48',
  /** Rosa pressionado / texto rosa sobre fundo rosado. */
  accentDeep: '#BE123C',
  red: '#FF3B30',
  /** Vermelho para TEXTO (contraste AA sobre branco e #F2F2F7). */
  redText: '#D70015',
  /** Laranja para TEXTO (contraste AA). */
  orangeText: '#C93400',
  orange: '#FF9500',
  green: '#34C759',
  greenText: '#248A3D',
  blue: '#007AFF',
  blueText: '#0062CC',
  label: '#000000',
  secondaryLabel: 'rgba(60,60,67,0.68)',
  tertiary: '#8E8E93',
  groupedBg: '#F2F2F7',
  separator: 'rgba(60,60,67,0.18)',
  background: '#FFFFFF',
  tabBarBg: 'rgba(255,255,255,0.94)',
  tabInactive: '#8E8E93',
  grabber: 'rgba(60,60,67,0.3)',
  gray: '#8E8E93',
  white: '#FFFFFF',
  /** Preenchimento neutro (trilhos, campos, segmentos vazios). */
  fill: 'rgba(120,120,128,0.14)',
  /** Fundo do card selecionado / realce suave do accent. */
  accentTint: 'rgba(225,29,72,0.08)',
  accentSoft: 'rgba(225,29,72,0.14)',
  redTint: 'rgba(255,59,48,0.12)',
  orangeTint: 'rgba(255,149,0,0.14)',
  greenTint: 'rgba(52,199,89,0.14)',
  blueTint: 'rgba(0,122,255,0.12)',
} as const;

export type ColorToken = keyof typeof colors;

/** Fundo suave e cor de ícone legível para cada cor de sinalização. */
export function tom(cor: string): { fundo: string; icone: string } {
  switch (cor) {
    case colors.red:
    case colors.redText:
      return { fundo: colors.redTint, icone: colors.redText };
    case colors.orange:
    case colors.orangeText:
      return { fundo: colors.orangeTint, icone: colors.orangeText };
    case colors.green:
    case colors.greenText:
      return { fundo: colors.greenTint, icone: colors.greenText };
    case colors.blue:
      return { fundo: colors.blueTint, icone: colors.blueText };
    case colors.accent:
      return { fundo: colors.accentSoft, icone: colors.accent };
    default:
      return { fundo: colors.fill, icone: cor };
  }
}

/** Nomes registrados pelo useFonts em app/_layout.tsx. */
export const fonts = {
  regular: 'Overpass_400Regular',
  medium: 'Overpass_500Medium',
  semibold: 'Overpass_600SemiBold',
  bold: 'Overpass_700Bold',
  extrabold: 'Overpass_800ExtraBold',
  black: 'Overpass_900Black',
} as const;

/**
 * Escala tipográfica. Cada peso é um arquivo de fonte próprio, então nenhum
 * estilo define fontWeight (no Android isso faria o sistema sintetizar o peso).
 */
export const type = {
  /** Título de tela. */
  display: { fontFamily: fonts.black, fontSize: 40, lineHeight: 44, letterSpacing: -1.4 },
  largeTitle: { fontFamily: fonts.black, fontSize: 34, lineHeight: 38, letterSpacing: -1 },
  title: { fontFamily: fonts.extrabold, fontSize: 27, lineHeight: 31, letterSpacing: -0.7 },
  sheetTitle: { fontFamily: fonts.extrabold, fontSize: 22, lineHeight: 27, letterSpacing: -0.4 },
  sectionTitle: { fontFamily: fonts.extrabold, fontSize: 19, lineHeight: 24, letterSpacing: -0.3 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  bodyStrong: { fontFamily: fonts.bold, fontSize: 17, lineHeight: 24, letterSpacing: -0.2 },
  secondary: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  secondaryStrong: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 21, letterSpacing: -0.1 },
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  captionStrong: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  tab: { fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.1 },
  stat: { fontFamily: fonts.black, fontSize: 30, lineHeight: 34, letterSpacing: -0.9 },
  /** A nota de segurança: o número que o app inteiro gira em torno. */
  score: { fontFamily: fonts.black, fontSize: 60, lineHeight: 62, letterSpacing: -2.6 },
} satisfies Record<string, TextStyle>;

/**
 * Raios em hierarquia: quanto mais "chrome" flutuante, mais redondo; quanto
 * mais conteúdo, mais contido.
 */
export const radii = {
  capsule: 999,
  searchBar: 26,
  pill: 99,
  mapButtons: 24,
  sheet: 28,
  card: 22,
  grouped: 20,
  field: 16,
  tile: 11,
  tileLarge: 16,
  button: 18,
} as const;

export const spacing = {
  gutter: 20,
  mapGutter: 12,
  rowPadding: 16,
  rowMinHeight: 56,
} as const;

/** Sombras em sintaxe CSS (suportada pelo React Native na nova arquitetura). */
export const shadows = {
  floating: '0px 10px 28px rgba(16,16,24,0.14), 0px 1px 3px rgba(16,16,24,0.10)',
  sheet: '0px 12px 40px rgba(16,16,24,0.18), 0px 1px 4px rgba(16,16,24,0.08)',
  pin: '0px 2px 6px rgba(0,0,0,0.30)',
  card: '0px 1px 2px rgba(16,16,24,0.06)',
  accent: '0px 8px 20px rgba(225,29,72,0.35)',
} as const;

export const hairline = 0.5;

export const ICON_STROKE = 2;

/** Tab bar flutuante em cápsula. */
export const TAB_BAR = {
  height: 64,
  /** Distância mínima da borda inferior em aparelhos sem safe area. */
  minBottom: 12,
  side: 16,
} as const;

/** Mantido por compatibilidade: altura da tab bar sem a safe area. */
export const TAB_BAR_BASE_HEIGHT = TAB_BAR.height;

export const motion = {
  press: { damping: 18, stiffness: 420, mass: 0.6 },
  fast: 180,
  base: 280,
} as const;
