import { StyleSheet } from 'react-native';

const light = { background: '#fff8ef', surface: '#fffdf8', ink: '#421f37', muted: '#6d4d61', line: '#eddccf' };
const dark = { background: '#211b2c', surface: '#2d2439', ink: '#fff3fa', muted: '#d9bfd3', line: '#53445d' };

export const palettes = {
  lavender: {
    light: { ...light, accent: '#d2b4e6', soft: '#f0e3f7', edge: '#a583bc', accentInk: '#381e42' },
    dark: { ...dark, accent: '#bca0d6', soft: '#382d49', edge: '#9174a9', accentInk: '#211b2c' },
  },
  green: {
    light: { ...light, accent: '#b8cc88', soft: '#edf1d8', edge: '#82994c', accentInk: '#283615' },
    dark: { ...dark, background: '#19221a', surface: '#263627', line: '#435640', accent: '#a4bc72', soft: '#2d3c29', edge: '#778b50', accentInk: '#19221a' },
  },
  orange: {
    light: { ...light, accent: '#f0b17a', soft: '#feeade', edge: '#c47e48', accentInk: '#472817' },
    dark: { ...dark, background: '#2a2018', surface: '#3b2b21', line: '#604734', accent: '#eba761', soft: '#493323', edge: '#ae753d', accentInk: '#2a2018' },
  },
};

export type Theme = keyof typeof palettes;
export type Appearance = 'system' | 'light' | 'dark';

export function createStyles(p: typeof palettes.lavender.light) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: p.background },
    shell: { flex: 1, width: '100%', maxWidth: 560, alignSelf: 'center' },
    container: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 22, gap: 13 },
    split: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
    brand: { color: p.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.8 },
    badge: { color: p.ink, backgroundColor: p.soft, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 18, fontWeight: '800' },
    sectionHeader: { gap: 5, paddingVertical: 3 },
    sectionTitle: { color: p.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
    sectionSubtitle: { color: p.muted, fontSize: 15, lineHeight: 21 },
    hero: { backgroundColor: p.soft, borderRadius: 28, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', minHeight: 184 },
    orb: { position: 'absolute', width: 174, height: 174, borderRadius: 100, borderWidth: 12, borderColor: p.surface },
    heroOrb: { opacity: 0.75 },
    heroImage: { alignSelf: 'center', width: 180, height: 180 },
    breathImage: { width: 149, height: 149 },
    progressHero: { backgroundColor: p.soft, borderRadius: 22, alignItems: 'center' },
    progressImage: { width: 120, height: 120 },
    centerTitle: { color: p.ink, fontSize: 23, fontWeight: '900', textAlign: 'center' },
    card: { backgroundColor: p.surface, borderWidth: 1, borderColor: p.line, borderRadius: 20, padding: 14, gap: 10 },
    cardTitle: { color: p.ink, fontWeight: '800', fontSize: 16 },
    cardBody: { color: p.muted, fontSize: 14, lineHeight: 20 },
    grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    statCard: { flex: 1, minWidth: 85, padding: 11, gap: 4, borderRadius: 16, backgroundColor: p.soft },
    statLabel: { color: p.muted, fontSize: 12, fontWeight: '700' },
    statValue: { color: p.ink, fontSize: 21, fontWeight: '900' },
    statHint: { color: p.muted, fontSize: 12, lineHeight: 17 },
    button: { minHeight: 49, paddingHorizontal: 12, borderRadius: 16, borderWidth: 1, borderBottomWidth: 4, alignItems: 'center', justifyContent: 'center' },
    buttonPrimary: { backgroundColor: p.accent, borderColor: p.edge },
    buttonSecondary: { backgroundColor: p.surface, borderColor: p.line },
    buttonCompact: { minHeight: 44 },
    buttonPressed: { opacity: 0.65 },
    buttonText: { color: p.accentInk, fontSize: 15, fontWeight: '800', textAlign: 'center' },
    buttonSecondaryText: { color: p.ink },
    choices: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
    choice: { minHeight: 44, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, paddingHorizontal: 11, borderRadius: 12, borderWidth: 1, borderColor: p.line, backgroundColor: p.surface },
    choiceSelected: { backgroundColor: p.soft, borderColor: p.edge },
    choiceText: { color: p.ink, fontSize: 13, fontWeight: '800' },
    swatch: { width: 13, height: 13, borderRadius: 7 },
    timerCard: { borderRadius: 17, backgroundColor: p.surface, padding: 10, alignItems: 'center' },
    timer: { color: p.ink, fontSize: 49, fontWeight: '900', fontVariant: ['tabular-nums'] },
    track: { height: 10, overflow: 'hidden', borderRadius: 6, backgroundColor: p.soft },
    fill: { height: '100%', borderRadius: 6, backgroundColor: p.edge },
    dots: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
    dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: p.soft },
    dotActive: { backgroundColor: p.accent },
    week: { flexDirection: 'row', justifyContent: 'space-between', gap: 2 },
    day: { flex: 1, alignItems: 'center', gap: 4 },
    dayDot: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: p.soft },
    sessionRow: { paddingVertical: 8, gap: 3, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: p.line },
    navBar: { flexDirection: 'row', padding: 7, gap: 3, borderTopWidth: 1, borderTopColor: p.line, backgroundColor: p.surface },
    navItem: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: 'transparent' },
  });
}
