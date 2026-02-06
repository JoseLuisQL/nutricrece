import { memo, useEffect, useMemo, useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Platform, Image, Linking, Alert } from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { COLORS, RADIUS, SPACING, NEUMORPHISM, WEB_NEUMORPHISM } from '@components/children/shared';
import { getPublicEducationContent } from '@services/educationService';
import type { EducationPublicContentResponse } from '@/types';

const SECTION_ICONS: Record<string, keyof typeof Ionicons.glyphMap> = {
  what_is_study: 'information-circle',
  how_analysis_works: 'analytics',
  advantages: 'checkmark-circle',
  limitations: 'alert-circle',
};

const SECTION_COLORS: Record<string, { icon: string; bg: string }> = {
  what_is_study: { icon: COLORS.blue, bg: COLORS.blueLight },
  how_analysis_works: { icon: COLORS.primary, bg: COLORS.primaryLight },
  advantages: { icon: COLORS.success, bg: COLORS.successLight },
  limitations: { icon: COLORS.warning, bg: COLORS.warningLight },
};

const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Pressable style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Recursos sobre Anemia</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      <Image source={require('../../../../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
    </View>
  );
});

const SectionCard = memo(function SectionCard({
  title,
  content,
  index,
  sectionKey,
}: {
  title: string;
  content: string;
  index: number;
  sectionKey: string;
}) {
  const colors = SECTION_COLORS[sectionKey] ?? { icon: COLORS.primary, bg: COLORS.primaryLight };
  const iconName = SECTION_ICONS[sectionKey] ?? 'book-outline';

  return (
    <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(180 + index * 70).duration(300)}>
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconContainer, { backgroundColor: colors.bg }]}>
          <Ionicons name={iconName} size={18} color={colors.icon} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <Text style={styles.sectionContent}>{content}</Text>
    </Animated.View>
  );
});

function WebAction({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable style={({ pressed }) => [styles.webCancelBtn, pressed && styles.webCancelBtnPressed]} onPress={onPress}>
      <Ionicons name="arrow-back-outline" size={18} color={COLORS.textSecondary} />
      <Text style={styles.webCancelBtnText}>{label}</Text>
    </Pressable>
  );
}

export default function EducationScreen() {
  const media = useMedia();
  const [content, setContent] = useState<EducationPublicContentResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'network' | 'cache' | 'none'>('none');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError(null);
      const result = await getPublicEducationContent();
      if (!active) return;

      setContent(result.data);
      setSource(result.source);
      setError(result.error ?? null);
      setLoading(false);
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const methodSections = useMemo(() => content?.method_sections ?? [], [content]);

  const openExternalUrl = async (url: string) => {
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert('No se puede abrir el enlace', 'El enlace no es compatible en este dispositivo.');
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert('No se pudo abrir el enlace', 'Intenta nuevamente o copia el enlace en tu navegador.');
    }
  };

  if (loading) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.statusText}>Cargando información educativa...</Text>
      </View>
    );
  }

  if (!content) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.statusText}>{error ?? 'No hay contenido educativo disponible.'}</Text>
        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Text style={styles.secondaryButtonText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView contentContainerStyle={styles.webScrollContent} showsVerticalScrollIndicator={false}>
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View>
              <Text style={styles.webTitle}>{content.title}</Text>
              <Text style={styles.webSubtitle}>Versión {content.version} · Fuente: {source === 'cache' ? 'caché offline' : 'servidor'}</Text>
            </View>
            <WebAction label="Volver" onPress={() => router.back()} />
          </Animated.View>

          <Animated.View style={[styles.webIntroCard, isWeb && (WEB_NEUMORPHISM.card as never)]} entering={FadeInDown.delay(100).duration(300)}>
            <View style={styles.webIntroIcon}>
              <Ionicons name="book" size={28} color={COLORS.primary} />
            </View>
            <View style={styles.webIntroContent}>
              <Text style={styles.webIntroTitle}>Acerca del Método</Text>
              <Text style={styles.webIntroText}>{content.intro_text}</Text>
            </View>
          </Animated.View>

          <View style={styles.webSectionsGrid}>
            {methodSections.map((section, index) => (
              <SectionCard key={section.key} title={section.title} content={section.content} index={index} sectionKey={section.key} />
            ))}
          </View>

          {content.videos_enabled && content.videos.length > 0 && (
            <View style={styles.webResourcesCard}>
              <Text style={styles.webSectionTitle}>Videos tutoriales</Text>
              <View style={styles.webResourcesGrid}>
                {content.videos.map((video) => (
                  <Pressable key={video.id} style={styles.webResourceItem} onPress={() => { void openExternalUrl(video.external_url); }}>
                    <View style={styles.webResourceIcon}><Ionicons name="logo-youtube" size={20} color="#DC2626" /></View>
                    <View style={styles.webResourceText}>
                      <Text style={styles.webResourceTitle}>{video.title}</Text>
                      {!!video.description && <Text style={styles.webResourceDesc}>{video.description}</Text>}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}

          {content.faq_enabled && content.faqs.length > 0 && (
            <View style={styles.webResourcesCard}>
              <Text style={styles.webSectionTitle}>Preguntas frecuentes</Text>
              {content.faqs.map((faq) => (
                <View key={faq.id} style={styles.infoRow}>
                  <Text style={styles.infoTitle}>{faq.question}</Text>
                  <Text style={styles.infoText}>{faq.answer}</Text>
                </View>
              ))}
            </View>
          )}

          {content.glossary_enabled && content.glossary_terms.length > 0 && (
            <View style={styles.webResourcesCard}>
              <Text style={styles.webSectionTitle}>Glosario</Text>
              {content.glossary_terms.map((term) => (
                <View key={term.id} style={styles.infoRow}>
                  <Text style={styles.infoTitle}>{term.term}</Text>
                  <Text style={styles.infoText}>{term.definition}</Text>
                </View>
              ))}
            </View>
          )}

          {content.sources_enabled && content.sources.length > 0 && (
            <View style={styles.webResourcesCard}>
              <Text style={styles.webSectionTitle}>Fuentes científicas</Text>
              <View style={styles.webResourcesGrid}>
                {content.sources.map((sourceItem) => (
                  <Pressable key={sourceItem.id} style={styles.webResourceItem} onPress={() => { void openExternalUrl(sourceItem.external_url); }}>
                    <View style={styles.webResourceIcon}><Ionicons name="document-text-outline" size={20} color={COLORS.primary} /></View>
                    <View style={styles.webResourceText}>
                      <Text style={styles.webResourceTitle}>{sourceItem.title}</Text>
                      {!!sourceItem.citation && <Text style={styles.webResourceDesc}>{sourceItem.citation}</Text>}
                    </View>
                  </Pressable>
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header />
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Animated.View style={styles.card} entering={FadeIn.duration(300)}>
          <Text style={styles.description}>{content.intro_text}</Text>
          <Text style={styles.versionBadge}>Versión {content.version} · {source === 'cache' ? 'Caché offline' : 'Actualizado'}</Text>

          {methodSections.map((section, index) => (
            <SectionCard key={section.key} title={section.title} content={section.content} index={index} sectionKey={section.key} />
          ))}

          {content.videos_enabled && content.videos.length > 0 && (
            <View style={styles.groupBlock}>
              <Text style={styles.groupTitle}>VIDEOS TUTORIALES</Text>
              {content.videos.map((video) => (
                <Pressable key={video.id} style={styles.resourceItem} onPress={() => { void openExternalUrl(video.external_url); }}>
                  <View style={styles.resourceIconContainer}><Ionicons name="logo-youtube" size={18} color="#DC2626" /></View>
                  <View style={styles.resourceTextContainer}>
                    <Text style={styles.resourceTitle}>{video.title}</Text>
                    {!!video.description && <Text style={styles.resourceDescription}>{video.description}</Text>}
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {content.faq_enabled && content.faqs.length > 0 && (
            <View style={styles.groupBlock}>
              <Text style={styles.groupTitle}>FAQ</Text>
              {content.faqs.map((faq) => (
                <View key={faq.id} style={styles.infoCard}>
                  <Text style={styles.infoTitle}>{faq.question}</Text>
                  <Text style={styles.infoText}>{faq.answer}</Text>
                </View>
              ))}
            </View>
          )}

          {content.glossary_enabled && content.glossary_terms.length > 0 && (
            <View style={styles.groupBlock}>
              <Text style={styles.groupTitle}>GLOSARIO</Text>
              {content.glossary_terms.map((term) => (
                <View key={term.id} style={styles.infoCard}>
                  <Text style={styles.infoTitle}>{term.term}</Text>
                  <Text style={styles.infoText}>{term.definition}</Text>
                </View>
              ))}
            </View>
          )}

          {content.sources_enabled && content.sources.length > 0 && (
            <View style={styles.groupBlock}>
              <Text style={styles.groupTitle}>FUENTES CIENTÍFICAS</Text>
              {content.sources.map((sourceItem) => (
                <Pressable key={sourceItem.id} style={styles.resourceItem} onPress={() => { void openExternalUrl(sourceItem.external_url); }}>
                  <View style={styles.resourceIconContainer}><Ionicons name="document-text-outline" size={18} color={COLORS.primary} /></View>
                  <View style={styles.resourceTextContainer}>
                    <Text style={styles.resourceTitle}>{sourceItem.title}</Text>
                    {!!sourceItem.citation && <Text style={styles.resourceDescription}>{sourceItem.citation}</Text>}
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
            <Text style={styles.secondaryButtonText}>Volver al Perfil</Text>
          </Pressable>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neumorphBg },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.neumorphBg, padding: 20, gap: 12 },
  statusText: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center' },
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: 16 },
  backButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' },
  backButtonPressed: { backgroundColor: 'rgba(255,255,255,0.3)' },
  headerTitle: { fontSize: 18, fontWeight: '600', color: COLORS.white },
  headerPlaceholder: { width: 40 },
  logo: { width: 140, height: 50 },
  scrollView: { flex: 1, marginTop: -24 },
  scrollContent: { paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    ...NEUMORPHISM.raised,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  description: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22, textAlign: 'center', marginBottom: 8 },
  versionBadge: { fontSize: 12, color: COLORS.textMuted, textAlign: 'center', marginBottom: 16 },
  sectionCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  sectionIconContainer: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginLeft: 10, flex: 1 },
  sectionContent: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 21 },
  groupBlock: { marginTop: 8, marginBottom: 10 },
  groupTitle: { fontSize: 12, fontWeight: '600', color: COLORS.textMuted, letterSpacing: 0.5, marginBottom: 8 },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  resourceIconContainer: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  resourceTextContainer: { flex: 1, marginLeft: 10 },
  resourceTitle: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  resourceDescription: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  infoCard: { backgroundColor: COLORS.gray50, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 10, marginBottom: 8 },
  infoTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  infoText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 20 },
  secondaryButton: {
    alignSelf: 'center',
    marginTop: 8,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 22,
    ...NEUMORPHISM.raisedSoft,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  secondaryButtonText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  webContainer: { flex: 1, backgroundColor: COLORS.neumorphBg },
  webScrollContent: { padding: SPACING.xl, paddingBottom: 48 },
  webPageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.xl },
  webTitle: { fontSize: 32, fontWeight: '700', color: COLORS.textPrimary },
  webSubtitle: { fontSize: 14, color: COLORS.textSecondary, marginTop: 4 },
  webCancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webCancelBtnPressed: { backgroundColor: COLORS.border },
  webCancelBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  webIntroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webIntroIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: SPACING.md },
  webIntroContent: { flex: 1 },
  webIntroTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  webIntroText: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  webSectionsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md, marginBottom: SPACING.xl },
  webResourcesCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webSectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  webResourcesGrid: { gap: SPACING.sm },
  webResourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  webResourceIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primaryLight, alignItems: 'center', justifyContent: 'center' },
  webResourceText: { flex: 1 },
  webResourceTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 2 },
  webResourceDesc: { fontSize: 13, color: COLORS.textSecondary },
  infoRow: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
});
