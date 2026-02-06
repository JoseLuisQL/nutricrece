import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useMedia } from 'tamagui';
import { COLORS, NEUMORPHISM, RADIUS, SPACING } from '@components/children/shared';
import { useAuthStore } from '@stores/authStore';
import type {
  EducationAdminContentResponse,
  EducationFaqItem,
  EducationGlossaryItem,
  EducationSourceItem,
  EducationVideoItem,
} from '@/types';
import {
  createEducationFaq,
  createEducationGlossary,
  createEducationSource,
  createEducationVideo,
  deleteEducationFaq,
  deleteEducationGlossary,
  deleteEducationSource,
  deleteEducationVideo,
  getAdminEducationContent,
  toggleEducationSection,
  updateEducationFaq,
  updateEducationGlossary,
  updateEducationMethod,
  updateEducationSource,
  updateEducationVideo,
} from '@services/educationService';

type EditableMethod = Pick<
  EducationAdminContentResponse,
  | 'title'
  | 'intro_text'
  | 'what_is_study'
  | 'how_analysis_works'
  | 'advantages_text'
  | 'limitations_text'
  | 'is_active'
  | 'videos_enabled'
  | 'faq_enabled'
  | 'glossary_enabled'
  | 'sources_enabled'
>;

function formatFriendlyError(err: unknown): string {
  const fallback = 'No se pudo cargar el módulo.';
  const raw = err instanceof Error ? err.message : fallback;
  const normalized = raw.toLowerCase();

  if (normalized.includes('mixed content') || normalized.includes('bloqueo del navegador por seguridad')) {
    return 'Tu navegador bloqueó la conexión por seguridad (HTTPS vs HTTP). Abre la app en HTTP local o configura la API con HTTPS.';
  }

  if (normalized.includes('failed to fetch') || normalized.includes('network request failed') || normalized.includes('error de conexión')) {
    return 'No se pudo conectar con el servidor. Verifica que la API esté ejecutándose y vuelve a intentar.';
  }

  return raw;
}

export default function EducationAdminScreen() {
  const media = useMedia();
  const { user, token } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [methodDraft, setMethodDraft] = useState<EditableMethod | null>(null);
  const [videosDraft, setVideosDraft] = useState<EducationVideoItem[]>([]);
  const [faqDraft, setFaqDraft] = useState<EducationFaqItem[]>([]);
  const [glossaryDraft, setGlossaryDraft] = useState<EducationGlossaryItem[]>([]);
  const [sourcesDraft, setSourcesDraft] = useState<EducationSourceItem[]>([]);
  const [version, setVersion] = useState(1);

  const isWeb = Platform.OS === 'web' && media.gtMd;
  const isAdmin = user?.role === 'admin';

  const refresh = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);

    try {
      const content = await getAdminEducationContent(token);
      setMethodDraft({
        title: content.title,
        intro_text: content.intro_text,
        what_is_study: content.what_is_study,
        how_analysis_works: content.how_analysis_works,
        advantages_text: content.advantages_text,
        limitations_text: content.limitations_text,
        is_active: content.is_active,
        videos_enabled: content.videos_enabled,
        faq_enabled: content.faq_enabled,
        glossary_enabled: content.glossary_enabled,
        sources_enabled: content.sources_enabled,
      });
      setVideosDraft(content.videos);
      setFaqDraft(content.faqs);
      setGlossaryDraft(content.glossary_terms);
      setSourcesDraft(content.sources);
      setVersion(content.version);
    } catch (err) {
      setError(formatFriendlyError(err));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const ensureToken = () => {
    if (!token) throw new Error('Sesión no válida.');
  };

  const saveMethod = async () => {
    if (!methodDraft) return;
    try {
      ensureToken();
      setSaving(true);
      await updateEducationMethod(token!, methodDraft);
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = async (
    sectionKey: 'content' | 'videos' | 'faq' | 'glossary' | 'sources',
    value: boolean
  ) => {
    try {
      ensureToken();
      setSaving(true);
      await toggleEducationSection(token!, sectionKey, value);
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const adminHeader = useMemo(
    () => (
      <Animated.View style={styles.pageHeader} entering={FadeIn.duration(250)}>
        <View>
          <Text style={styles.pageTitle}>Gestión de Contenido Educativo</Text>
          <Text style={styles.pageSubtitle}>Módulo web para administración profesional de información</Text>
        </View>
        <Pressable style={styles.secondaryButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back-outline" size={16} color={COLORS.textSecondary} />
          <Text style={styles.secondaryButtonText}>Volver</Text>
        </Pressable>
      </Animated.View>
    ),
    []
  );

  if (!isWeb || !isAdmin) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.statusText}>Este módulo está disponible solo para administradores en versión web.</Text>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.statusText}>Cargando módulo de educación...</Text>
      </View>
    );
  }

  if (error || !methodDraft) {
    return (
      <View style={styles.centerWrap}>
        <Text style={styles.statusText}>{error ?? 'No se pudo cargar información.'}</Text>
        <Pressable style={styles.primaryButton} onPress={refresh}>
          <Text style={styles.primaryButtonText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.contentWrap} showsVerticalScrollIndicator={false}>
        {adminHeader}

        <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(50).duration(250)}>
          <Text style={styles.sectionTitle}>Acerca del Método</Text>
          <Text style={styles.sectionSub}>Versión publicada: v{version}</Text>
          <TextInput style={styles.input} value={methodDraft.title} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, title: v } : p))} placeholder="Título" />
          <TextInput style={[styles.input, styles.textArea]} multiline value={methodDraft.intro_text} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, intro_text: v } : p))} placeholder="Introducción" />
          <TextInput style={[styles.input, styles.textArea]} multiline value={methodDraft.what_is_study} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, what_is_study: v } : p))} placeholder="Qué es estudio preventivo no invasivo" />
          <TextInput style={[styles.input, styles.textArea]} multiline value={methodDraft.how_analysis_works} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, how_analysis_works: v } : p))} placeholder="Cómo funciona el análisis" />
          <TextInput style={[styles.input, styles.textArea]} multiline value={methodDraft.advantages_text} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, advantages_text: v } : p))} placeholder="Ventajas" />
          <TextInput style={[styles.input, styles.textArea]} multiline value={methodDraft.limitations_text} onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, limitations_text: v } : p))} placeholder="Limitaciones" />

          <View style={styles.toggleRow}>
            {([
              ['content', methodDraft.is_active, 'Contenido principal'],
              ['videos', methodDraft.videos_enabled, 'Videos'],
              ['faq', methodDraft.faq_enabled, 'FAQ'],
              ['glossary', methodDraft.glossary_enabled, 'Glosario'],
              ['sources', methodDraft.sources_enabled, 'Fuentes'],
            ] as const).map(([key, current, label]) => (
              <Pressable key={key} style={[styles.chipBtn, current ? styles.chipBtnSuccess : styles.chipBtnMuted]} onPress={() => toggleSection(key, !current)}>
                <Text style={styles.chipBtnText}>{label}: {current ? 'ON' : 'OFF'}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable style={styles.primaryButton} onPress={saveMethod} disabled={saving}>
            <Text style={styles.primaryButtonText}>{saving ? 'Guardando...' : 'Guardar y Publicar'}</Text>
          </Pressable>
        </Animated.View>

        <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(100).duration(250)}>
          <View style={styles.sectionHeadRow}><Text style={styles.sectionTitle}>Videos tutoriales</Text><Pressable style={styles.addBtn} onPress={async () => { ensureToken(); await createEducationVideo(token!, { title: 'Nuevo video', description: '', external_url: 'https://www.youtube.com/', sort_order: videosDraft.length + 1, is_active: true }); await refresh(); }}><Text style={styles.addBtnText}>Agregar</Text></Pressable></View>
          {videosDraft.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <TextInput style={styles.input} value={item.title} onChangeText={(v) => setVideosDraft((p) => p.map((x) => x.id === item.id ? { ...x, title: v } : x))} placeholder="Título" />
              <TextInput style={styles.input} value={item.external_url} onChangeText={(v) => setVideosDraft((p) => p.map((x) => x.id === item.id ? { ...x, external_url: v } : x))} placeholder="URL externa" />
              <TextInput style={[styles.input, styles.textArea]} multiline value={item.description ?? ''} onChangeText={(v) => setVideosDraft((p) => p.map((x) => x.id === item.id ? { ...x, description: v } : x))} placeholder="Descripción" />
              <View style={styles.itemActionsRow}>
                <Pressable style={[styles.chipBtn, item.is_active ? styles.chipBtnSuccess : styles.chipBtnMuted]} onPress={() => setVideosDraft((p) => p.map((x) => x.id === item.id ? { ...x, is_active: !x.is_active } : x))}><Text style={styles.chipBtnText}>{item.is_active ? 'Activo' : 'Inactivo'}</Text></Pressable>
                <Pressable style={styles.primaryButtonSm} onPress={async () => { ensureToken(); await updateEducationVideo(token!, item.id, item); await refresh(); }}><Text style={styles.primaryButtonSmText}>Guardar</Text></Pressable>
                <Pressable style={styles.dangerButtonSm} onPress={async () => { ensureToken(); await deleteEducationVideo(token!, item.id); await refresh(); }}><Text style={styles.dangerButtonSmText}>Eliminar</Text></Pressable>
              </View>
            </View>
          ))}
        </Animated.View>

        <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(120).duration(250)}>
          <View style={styles.sectionHeadRow}><Text style={styles.sectionTitle}>FAQ</Text><Pressable style={styles.addBtn} onPress={async () => { ensureToken(); await createEducationFaq(token!, { question: 'Nueva pregunta frecuente', answer: 'Escribe la respuesta aquí', sort_order: faqDraft.length + 1, is_active: true }); await refresh(); }}><Text style={styles.addBtnText}>Agregar</Text></Pressable></View>
          {faqDraft.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <TextInput style={styles.input} value={item.question} onChangeText={(v) => setFaqDraft((p) => p.map((x) => x.id === item.id ? { ...x, question: v } : x))} placeholder="Pregunta" />
              <TextInput style={[styles.input, styles.textArea]} multiline value={item.answer} onChangeText={(v) => setFaqDraft((p) => p.map((x) => x.id === item.id ? { ...x, answer: v } : x))} placeholder="Respuesta" />
              <View style={styles.itemActionsRow}>
                <Pressable style={[styles.chipBtn, item.is_active ? styles.chipBtnSuccess : styles.chipBtnMuted]} onPress={() => setFaqDraft((p) => p.map((x) => x.id === item.id ? { ...x, is_active: !x.is_active } : x))}><Text style={styles.chipBtnText}>{item.is_active ? 'Activo' : 'Inactivo'}</Text></Pressable>
                <Pressable style={styles.primaryButtonSm} onPress={async () => { ensureToken(); await updateEducationFaq(token!, item.id, item); await refresh(); }}><Text style={styles.primaryButtonSmText}>Guardar</Text></Pressable>
                <Pressable style={styles.dangerButtonSm} onPress={async () => { ensureToken(); await deleteEducationFaq(token!, item.id); await refresh(); }}><Text style={styles.dangerButtonSmText}>Eliminar</Text></Pressable>
              </View>
            </View>
          ))}
        </Animated.View>

        <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(140).duration(250)}>
          <View style={styles.sectionHeadRow}><Text style={styles.sectionTitle}>Glosario</Text><Pressable style={styles.addBtn} onPress={async () => { ensureToken(); await createEducationGlossary(token!, { term: 'Nuevo término', definition: 'Define el término aquí', sort_order: glossaryDraft.length + 1, is_active: true }); await refresh(); }}><Text style={styles.addBtnText}>Agregar</Text></Pressable></View>
          {glossaryDraft.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <TextInput style={styles.input} value={item.term} onChangeText={(v) => setGlossaryDraft((p) => p.map((x) => x.id === item.id ? { ...x, term: v } : x))} placeholder="Término" />
              <TextInput style={[styles.input, styles.textArea]} multiline value={item.definition} onChangeText={(v) => setGlossaryDraft((p) => p.map((x) => x.id === item.id ? { ...x, definition: v } : x))} placeholder="Definición" />
              <View style={styles.itemActionsRow}>
                <Pressable style={[styles.chipBtn, item.is_active ? styles.chipBtnSuccess : styles.chipBtnMuted]} onPress={() => setGlossaryDraft((p) => p.map((x) => x.id === item.id ? { ...x, is_active: !x.is_active } : x))}><Text style={styles.chipBtnText}>{item.is_active ? 'Activo' : 'Inactivo'}</Text></Pressable>
                <Pressable style={styles.primaryButtonSm} onPress={async () => { ensureToken(); await updateEducationGlossary(token!, item.id, item); await refresh(); }}><Text style={styles.primaryButtonSmText}>Guardar</Text></Pressable>
                <Pressable style={styles.dangerButtonSm} onPress={async () => { ensureToken(); await deleteEducationGlossary(token!, item.id); await refresh(); }}><Text style={styles.dangerButtonSmText}>Eliminar</Text></Pressable>
              </View>
            </View>
          ))}
        </Animated.View>

        <Animated.View style={styles.sectionCard} entering={FadeInDown.delay(160).duration(250)}>
          <View style={styles.sectionHeadRow}><Text style={styles.sectionTitle}>Fuentes</Text><Pressable style={styles.addBtn} onPress={async () => { ensureToken(); await createEducationSource(token!, { title: 'Nueva fuente científica', citation: '', external_url: 'https://www.who.int/', sort_order: sourcesDraft.length + 1, is_active: true }); await refresh(); }}><Text style={styles.addBtnText}>Agregar</Text></Pressable></View>
          {sourcesDraft.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              <TextInput style={styles.input} value={item.title} onChangeText={(v) => setSourcesDraft((p) => p.map((x) => x.id === item.id ? { ...x, title: v } : x))} placeholder="Título" />
              <TextInput style={styles.input} value={item.external_url} onChangeText={(v) => setSourcesDraft((p) => p.map((x) => x.id === item.id ? { ...x, external_url: v } : x))} placeholder="URL" />
              <TextInput style={[styles.input, styles.textArea]} multiline value={item.citation ?? ''} onChangeText={(v) => setSourcesDraft((p) => p.map((x) => x.id === item.id ? { ...x, citation: v } : x))} placeholder="Cita" />
              <View style={styles.itemActionsRow}>
                <Pressable style={[styles.chipBtn, item.is_active ? styles.chipBtnSuccess : styles.chipBtnMuted]} onPress={() => setSourcesDraft((p) => p.map((x) => x.id === item.id ? { ...x, is_active: !x.is_active } : x))}><Text style={styles.chipBtnText}>{item.is_active ? 'Activo' : 'Inactivo'}</Text></Pressable>
                <Pressable style={styles.primaryButtonSm} onPress={async () => { ensureToken(); await updateEducationSource(token!, item.id, item); await refresh(); }}><Text style={styles.primaryButtonSmText}>Guardar</Text></Pressable>
                <Pressable style={styles.dangerButtonSm} onPress={async () => { ensureToken(); await deleteEducationSource(token!, item.id); await refresh(); }}><Text style={styles.dangerButtonSmText}>Eliminar</Text></Pressable>
              </View>
            </View>
          ))}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.neumorphBg },
  contentWrap: { padding: SPACING.xl, gap: SPACING.lg, paddingBottom: 42 },
  pageHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.sm },
  pageTitle: { fontSize: 30, fontWeight: '700', color: COLORS.textPrimary },
  pageSubtitle: { marginTop: 4, fontSize: 14, color: COLORS.textSecondary },
  sectionCard: { backgroundColor: COLORS.neumorphBg, borderRadius: RADIUS.xl, padding: SPACING.lg, ...NEUMORPHISM.raisedSoft, borderWidth: 1, borderColor: 'rgba(255,255,255,0.6)' },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  sectionSub: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 12 },
  sectionHeadRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  input: { backgroundColor: COLORS.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, paddingHorizontal: 12, paddingVertical: 10, color: COLORS.textPrimary, marginBottom: 10, fontSize: 14 },
  textArea: { minHeight: 92, textAlignVertical: 'top' },
  toggleRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  addBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADIUS.md },
  addBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  itemCard: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.lg, padding: 12, marginBottom: 10, backgroundColor: COLORS.gray50 },
  itemActionsRow: { marginTop: 4, flexDirection: 'row', gap: 8 },
  chipBtn: { paddingHorizontal: 10, paddingVertical: 8, borderRadius: RADIUS.md },
  chipBtnSuccess: { backgroundColor: COLORS.success },
  chipBtnMuted: { backgroundColor: COLORS.gray500 },
  chipBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '600' },
  primaryButton: { alignSelf: 'flex-start', backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: 16, paddingVertical: 10 },
  primaryButtonText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  primaryButtonSm: { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 8 },
  primaryButtonSmText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  dangerButtonSm: { backgroundColor: COLORS.danger, borderRadius: RADIUS.md, paddingHorizontal: 12, paddingVertical: 8 },
  dangerButtonSmText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  secondaryButton: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingHorizontal: 12, paddingVertical: 9, backgroundColor: COLORS.gray100, borderRadius: RADIUS.md },
  secondaryButtonText: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 13 },
  centerWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.neumorphBg, gap: 10, padding: 20 },
  statusText: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center' },
});
