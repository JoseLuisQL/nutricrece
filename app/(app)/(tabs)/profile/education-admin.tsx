import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { isWeb, useMedia } from 'tamagui';
import { COLORS, NEUMORPHISM, RADIUS, SPACING, WEB_NEUMORPHISM } from '@components/children/shared';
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

type SectionKey = 'content' | 'videos' | 'faq' | 'glossary' | 'sources';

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

const webStyles = {
  card: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  statCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
  },
  section: {
    boxShadow: WEB_NEUMORPHISM.card,
  },
  itemCard: {
    boxShadow: WEB_NEUMORPHISM.raisedSoft,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  button: {
    boxShadow: WEB_NEUMORPHISM.raised,
    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
  },
  input: {
    boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.06), inset -2px -2px 4px rgba(255,255,255,0.8)',
  },
  inputFocused: {
    boxShadow: 'inset 2px 2px 4px rgba(0,0,0,0.08), inset -2px -2px 4px rgba(255,255,255,0.9), 0 0 0 2px rgba(43, 139, 123, 0.2)',
  },
};

interface StatCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  value: number;
  label: string;
  delay: number;
}

const StatCard = memo(function StatCard({ icon, iconBg, iconColor, value, label, delay }: StatCardProps) {
  return (
    <Animated.View
      style={[styles.statCard, isWeb && webStyles.statCard as never]}
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <View style={[styles.statIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon} size={24} color={iconColor} />
      </View>
      <View>
        <Text style={styles.statValue}>{value}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </Animated.View>
  );
});

interface FormFieldProps {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
}

const FormField = memo(function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
}: FormFieldProps) {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={styles.formField}>
      <Text style={styles.formLabel}>{label}</Text>
      <TextInput
        style={[
          styles.formInput,
          multiline && styles.formInputMultiline,
          multiline && { minHeight: numberOfLines * 24 + 20 },
          isFocused && styles.formInputFocused,
          isWeb && (isFocused ? webStyles.inputFocused : webStyles.input) as never,
        ]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={COLORS.textMuted}
        multiline={multiline}
        numberOfLines={numberOfLines}
        textAlignVertical={multiline ? 'top' : 'center'}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
      />
    </View>
  );
});

interface ToggleSwitchProps {
  label: string;
  value: boolean;
  onToggle: () => void;
  icon: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
}

const ToggleSwitch = memo(function ToggleSwitch({ label, value, onToggle, icon, loading }: ToggleSwitchProps) {
  return (
    <Pressable
      style={[
        styles.toggleSwitch,
        value ? styles.toggleSwitchActive : styles.toggleSwitchInactive,
      ]}
      onPress={onToggle}
      disabled={loading}
    >
      <Ionicons
        name={icon}
        size={16}
        color={value ? COLORS.success : COLORS.textMuted}
      />
      <Text style={[styles.toggleLabel, value && styles.toggleLabelActive]}>
        {label}
      </Text>
      <View style={[styles.toggleIndicator, value && styles.toggleIndicatorActive]}>
        <Ionicons
          name={value ? 'checkmark' : 'close'}
          size={12}
          color={value ? COLORS.white : COLORS.textMuted}
        />
      </View>
    </Pressable>
  );
});

interface SectionHeaderProps {
  icon: keyof typeof Ionicons.glyphMap;
  iconBg: string;
  iconColor: string;
  title: string;
  count: number;
  onAdd: () => void;
  addLabel?: string;
}

const SectionHeader = memo(function SectionHeader({
  icon,
  iconBg,
  iconColor,
  title,
  count,
  onAdd,
  addLabel = 'Agregar',
}: SectionHeaderProps) {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        <View style={[styles.sectionIcon, { backgroundColor: iconBg }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <Text style={styles.sectionTitle}>{title}</Text>
        <View style={styles.countBadge}>
          <Text style={styles.countBadgeText}>{count}</Text>
        </View>
      </View>
      <Pressable
        style={({ pressed }) => [styles.addButton, pressed && styles.addButtonPressed]}
        onPress={onAdd}
      >
        <Ionicons name="add-circle" size={18} color={COLORS.white} />
        <Text style={styles.addButtonText}>{addLabel}</Text>
      </Pressable>
    </View>
  );
});

interface ItemActionsProps {
  isActive: boolean;
  onToggleActive: () => void;
  onSave: () => void;
  onDelete: () => void;
  saving?: boolean;
}

const ItemActions = memo(function ItemActions({
  isActive,
  onToggleActive,
  onSave,
  onDelete,
  saving,
}: ItemActionsProps) {
  return (
    <View style={styles.itemActions}>
      <Pressable
        style={[
          styles.statusBadge,
          isActive ? styles.statusBadgeActive : styles.statusBadgeInactive,
        ]}
        onPress={onToggleActive}
      >
        <Ionicons
          name={isActive ? 'checkmark-circle' : 'pause-circle'}
          size={14}
          color={isActive ? COLORS.success : COLORS.textMuted}
        />
        <Text style={[styles.statusBadgeText, isActive && styles.statusBadgeTextActive]}>
          {isActive ? 'Activo' : 'Inactivo'}
        </Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.actionBtn, styles.saveBtn, pressed && styles.actionBtnPressed]}
        onPress={onSave}
        disabled={saving}
      >
        <Ionicons name="save-outline" size={16} color={COLORS.primary} />
        <Text style={styles.saveBtnText}>{saving ? 'Guardando...' : 'Guardar'}</Text>
      </Pressable>
      <Pressable
        style={({ pressed }) => [styles.actionBtn, styles.deleteBtn, pressed && styles.actionBtnPressed]}
        onPress={onDelete}
      >
        <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
      </Pressable>
    </View>
  );
});

interface VideoItemCardProps {
  item: EducationVideoItem;
  onUpdate: (id: string, data: Partial<EducationVideoItem>) => void;
  onSave: (item: EducationVideoItem) => Promise<void>;
  onDelete: (id: string) => void;
}

const VideoItemCard = memo(function VideoItemCard({ item, onUpdate, onSave, onDelete }: VideoItemCardProps) {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(item);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar Video',
      `¿Estás seguro de eliminar "${item.title}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(item.id) },
      ]
    );
  };

  return (
    <Animated.View style={[styles.itemCard, isWeb && webStyles.itemCard as never]} entering={FadeInDown.duration(300)}>
      <View style={styles.itemCardGrid}>
        <View style={styles.itemCardField}>
          <Text style={styles.itemFieldLabel}>Título</Text>
          <TextInput
            style={[styles.itemInput, isWeb && webStyles.input as never]}
            value={item.title}
            onChangeText={(v) => onUpdate(item.id, { title: v })}
            placeholder="Título del video"
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
        <View style={styles.itemCardField}>
          <Text style={styles.itemFieldLabel}>URL del Video</Text>
          <TextInput
            style={[styles.itemInput, isWeb && webStyles.input as never]}
            value={item.external_url}
            onChangeText={(v) => onUpdate(item.id, { external_url: v })}
            placeholder="https://www.youtube.com/..."
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
      </View>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Descripción (opcional)</Text>
        <TextInput
          style={[styles.itemInput, styles.itemInputMultiline, isWeb && webStyles.input as never]}
          value={item.description ?? ''}
          onChangeText={(v) => onUpdate(item.id, { description: v })}
          placeholder="Breve descripción del contenido..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
        />
      </View>
      <ItemActions
        isActive={item.is_active}
        onToggleActive={() => onUpdate(item.id, { is_active: !item.is_active })}
        onSave={handleSave}
        onDelete={handleDelete}
        saving={saving}
      />
    </Animated.View>
  );
});

interface FaqItemCardProps {
  item: EducationFaqItem;
  onUpdate: (id: string, data: Partial<EducationFaqItem>) => void;
  onSave: (item: EducationFaqItem) => Promise<void>;
  onDelete: (id: string) => void;
}

const FaqItemCard = memo(function FaqItemCard({ item, onUpdate, onSave, onDelete }: FaqItemCardProps) {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(item);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar Pregunta',
      `¿Estás seguro de eliminar esta pregunta? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(item.id) },
      ]
    );
  };

  return (
    <Animated.View style={[styles.itemCard, isWeb && webStyles.itemCard as never]} entering={FadeInDown.duration(300)}>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Pregunta</Text>
        <TextInput
          style={[styles.itemInput, isWeb && webStyles.input as never]}
          value={item.question}
          onChangeText={(v) => onUpdate(item.id, { question: v })}
          placeholder="¿Cuál es tu pregunta?"
          placeholderTextColor={COLORS.textMuted}
        />
      </View>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Respuesta</Text>
        <TextInput
          style={[styles.itemInput, styles.itemInputMultiline, isWeb && webStyles.input as never]}
          value={item.answer}
          onChangeText={(v) => onUpdate(item.id, { answer: v })}
          placeholder="Escribe la respuesta aquí..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>
      <ItemActions
        isActive={item.is_active}
        onToggleActive={() => onUpdate(item.id, { is_active: !item.is_active })}
        onSave={handleSave}
        onDelete={handleDelete}
        saving={saving}
      />
    </Animated.View>
  );
});

interface GlossaryItemCardProps {
  item: EducationGlossaryItem;
  onUpdate: (id: string, data: Partial<EducationGlossaryItem>) => void;
  onSave: (item: EducationGlossaryItem) => Promise<void>;
  onDelete: (id: string) => void;
}

const GlossaryItemCard = memo(function GlossaryItemCard({ item, onUpdate, onSave, onDelete }: GlossaryItemCardProps) {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(item);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar Término',
      `¿Estás seguro de eliminar "${item.term}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(item.id) },
      ]
    );
  };

  return (
    <Animated.View style={[styles.itemCard, isWeb && webStyles.itemCard as never]} entering={FadeInDown.duration(300)}>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Término</Text>
        <TextInput
          style={[styles.itemInput, isWeb && webStyles.input as never]}
          value={item.term}
          onChangeText={(v) => onUpdate(item.id, { term: v })}
          placeholder="Término médico o técnico"
          placeholderTextColor={COLORS.textMuted}
        />
      </View>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Definición</Text>
        <TextInput
          style={[styles.itemInput, styles.itemInputMultiline, isWeb && webStyles.input as never]}
          value={item.definition}
          onChangeText={(v) => onUpdate(item.id, { definition: v })}
          placeholder="Explicación clara y concisa..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={3}
          textAlignVertical="top"
        />
      </View>
      <ItemActions
        isActive={item.is_active}
        onToggleActive={() => onUpdate(item.id, { is_active: !item.is_active })}
        onSave={handleSave}
        onDelete={handleDelete}
        saving={saving}
      />
    </Animated.View>
  );
});

interface SourceItemCardProps {
  item: EducationSourceItem;
  onUpdate: (id: string, data: Partial<EducationSourceItem>) => void;
  onSave: (item: EducationSourceItem) => Promise<void>;
  onDelete: (id: string) => void;
}

const SourceItemCard = memo(function SourceItemCard({ item, onUpdate, onSave, onDelete }: SourceItemCardProps) {
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave(item);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar Fuente',
      `¿Estás seguro de eliminar "${item.title}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => onDelete(item.id) },
      ]
    );
  };

  return (
    <Animated.View style={[styles.itemCard, isWeb && webStyles.itemCard as never]} entering={FadeInDown.duration(300)}>
      <View style={styles.itemCardGrid}>
        <View style={styles.itemCardField}>
          <Text style={styles.itemFieldLabel}>Título de la Fuente</Text>
          <TextInput
            style={[styles.itemInput, isWeb && webStyles.input as never]}
            value={item.title}
            onChangeText={(v) => onUpdate(item.id, { title: v })}
            placeholder="Nombre de la publicación"
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
        <View style={styles.itemCardField}>
          <Text style={styles.itemFieldLabel}>URL</Text>
          <TextInput
            style={[styles.itemInput, isWeb && webStyles.input as never]}
            value={item.external_url}
            onChangeText={(v) => onUpdate(item.id, { external_url: v })}
            placeholder="https://..."
            placeholderTextColor={COLORS.textMuted}
          />
        </View>
      </View>
      <View style={styles.itemCardFieldFull}>
        <Text style={styles.itemFieldLabel}>Citación (opcional)</Text>
        <TextInput
          style={[styles.itemInput, styles.itemInputMultiline, isWeb && webStyles.input as never]}
          value={item.citation ?? ''}
          onChangeText={(v) => onUpdate(item.id, { citation: v })}
          placeholder="Formato de citación académica..."
          placeholderTextColor={COLORS.textMuted}
          multiline
          numberOfLines={2}
          textAlignVertical="top"
        />
      </View>
      <ItemActions
        isActive={item.is_active}
        onToggleActive={() => onUpdate(item.id, { is_active: !item.is_active })}
        onSave={handleSave}
        onDelete={handleDelete}
        saving={saving}
      />
    </Animated.View>
  );
});

const EmptyItems = memo(function EmptyItems({ message }: { message: string }) {
  return (
    <View style={styles.emptyItems}>
      <Ionicons name="folder-open-outline" size={32} color={COLORS.textMuted} />
      <Text style={styles.emptyItemsText}>{message}</Text>
    </View>
  );
});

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

  const isWebView = Platform.OS === 'web' && media.gtMd;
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
      Alert.alert('Éxito', 'Los cambios han sido guardados y publicados.');
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleSection = async (sectionKey: SectionKey, value: boolean) => {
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

  const handleAddVideo = async () => {
    try {
      ensureToken();
      await createEducationVideo(token!, {
        title: 'Nuevo video',
        description: '',
        external_url: 'https://www.youtube.com/',
        sort_order: videosDraft.length + 1,
        is_active: true,
      });
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    }
  };

  const handleAddFaq = async () => {
    try {
      ensureToken();
      await createEducationFaq(token!, {
        question: 'Nueva pregunta frecuente',
        answer: 'Escribe la respuesta aquí',
        sort_order: faqDraft.length + 1,
        is_active: true,
      });
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    }
  };

  const handleAddGlossary = async () => {
    try {
      ensureToken();
      await createEducationGlossary(token!, {
        term: 'Nuevo término',
        definition: 'Define el término aquí',
        sort_order: glossaryDraft.length + 1,
        is_active: true,
      });
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    }
  };

  const handleAddSource = async () => {
    try {
      ensureToken();
      await createEducationSource(token!, {
        title: 'Nueva fuente científica',
        citation: '',
        external_url: 'https://www.who.int/',
        sort_order: sourcesDraft.length + 1,
        is_active: true,
      });
      await refresh();
    } catch (err) {
      Alert.alert('Error', formatFriendlyError(err));
    }
  };

  const updateVideoDraft = (id: string, data: Partial<EducationVideoItem>) => {
    setVideosDraft((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
  };

  const saveVideo = async (item: EducationVideoItem) => {
    ensureToken();
    await updateEducationVideo(token!, item.id, item);
    await refresh();
  };

  const deleteVideo = async (id: string) => {
    ensureToken();
    await deleteEducationVideo(token!, id);
    await refresh();
  };

  const updateFaqDraft = (id: string, data: Partial<EducationFaqItem>) => {
    setFaqDraft((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
  };

  const saveFaq = async (item: EducationFaqItem) => {
    ensureToken();
    await updateEducationFaq(token!, item.id, item);
    await refresh();
  };

  const deleteFaq = async (id: string) => {
    ensureToken();
    await deleteEducationFaq(token!, id);
    await refresh();
  };

  const updateGlossaryDraft = (id: string, data: Partial<EducationGlossaryItem>) => {
    setGlossaryDraft((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
  };

  const saveGlossary = async (item: EducationGlossaryItem) => {
    ensureToken();
    await updateEducationGlossary(token!, item.id, item);
    await refresh();
  };

  const deleteGlossary = async (id: string) => {
    ensureToken();
    await deleteEducationGlossary(token!, id);
    await refresh();
  };

  const updateSourceDraft = (id: string, data: Partial<EducationSourceItem>) => {
    setSourcesDraft((prev) => prev.map((x) => (x.id === id ? { ...x, ...data } : x)));
  };

  const saveSource = async (item: EducationSourceItem) => {
    ensureToken();
    await updateEducationSource(token!, item.id, item);
    await refresh();
  };

  const deleteSource = async (id: string) => {
    ensureToken();
    await deleteEducationSource(token!, id);
    await refresh();
  };

  const stats = useMemo(() => ({
    videos: videosDraft.filter((v) => v.is_active).length,
    videosTotal: videosDraft.length,
    faqs: faqDraft.filter((f) => f.is_active).length,
    faqsTotal: faqDraft.length,
    glossary: glossaryDraft.filter((g) => g.is_active).length,
    glossaryTotal: glossaryDraft.length,
    sources: sourcesDraft.filter((s) => s.is_active).length,
    sourcesTotal: sourcesDraft.length,
  }), [videosDraft, faqDraft, glossaryDraft, sourcesDraft]);

  if (!isWebView || !isAdmin) {
    return (
      <View style={styles.centerWrap}>
        <Ionicons name="desktop-outline" size={48} color={COLORS.textMuted} />
        <Text style={styles.statusText}>
          Este módulo está disponible solo para administradores en versión web.
        </Text>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Text style={styles.backBtnText}>Volver</Text>
        </Pressable>
      </View>
    );
  }

  if (loading) {
    return (
      <View style={styles.centerWrap}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.statusText}>Cargando módulo de educación...</Text>
      </View>
    );
  }

  if (error || !methodDraft) {
    return (
      <View style={styles.centerWrap}>
        <Ionicons name="warning-outline" size={48} color={COLORS.danger} />
        <Text style={styles.statusText}>{error ?? 'No se pudo cargar información.'}</Text>
        <Pressable style={styles.retryBtn} onPress={refresh}>
          <Ionicons name="refresh" size={18} color={COLORS.white} />
          <Text style={styles.retryBtnText}>Reintentar</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <Animated.View style={styles.pageHeader} entering={FadeIn.duration(400)}>
          <View>
            <Text style={styles.pageTitle}>Gestión de Contenido Educativo</Text>
            <Text style={styles.pageSubtitle}>
              Administra la información educativa sobre anemia para los usuarios
            </Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.headerBackBtn, pressed && styles.headerBackBtnPressed]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back-outline" size={18} color={COLORS.textSecondary} />
            <Text style={styles.headerBackBtnText}>Volver</Text>
          </Pressable>
        </Animated.View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard
            icon="videocam-outline"
            iconBg={COLORS.dangerLight}
            iconColor={COLORS.danger}
            value={stats.videosTotal}
            label="Videos"
            delay={100}
          />
          <StatCard
            icon="help-circle-outline"
            iconBg={COLORS.blueLight}
            iconColor={COLORS.blue}
            value={stats.faqsTotal}
            label="FAQs"
            delay={150}
          />
          <StatCard
            icon="book-outline"
            iconBg={COLORS.purpleLight}
            iconColor={COLORS.purple}
            value={stats.glossaryTotal}
            label="Glosario"
            delay={200}
          />
          <StatCard
            icon="document-text-outline"
            iconBg={COLORS.successLight}
            iconColor={COLORS.success}
            value={stats.sourcesTotal}
            label="Fuentes"
            delay={250}
          />
        </View>

        {/* Method Section */}
        <Animated.View
          style={[styles.sectionCard, isWeb && webStyles.section as never]}
          entering={FadeInDown.delay(300).duration(400)}
        >
          <View style={styles.methodHeader}>
            <View style={styles.methodHeaderLeft}>
              <View style={[styles.sectionIcon, { backgroundColor: COLORS.primaryLight }]}>
                <Ionicons name="library-outline" size={22} color={COLORS.primary} />
              </View>
              <Text style={styles.sectionTitle}>Acerca del Método</Text>
            </View>
            <View style={styles.versionBadge}>
              <Text style={styles.versionBadgeText}>v{version}</Text>
            </View>
          </View>

          <View style={styles.formGrid}>
            <FormField
              label="Título Principal"
              value={methodDraft.title}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, title: v } : p))}
              placeholder="Título de la sección educativa"
            />
            <FormField
              label="Texto de Introducción"
              value={methodDraft.intro_text}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, intro_text: v } : p))}
              placeholder="Descripción introductoria..."
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.formGrid}>
            <FormField
              label="¿Qué es el Estudio Preventivo?"
              value={methodDraft.what_is_study}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, what_is_study: v } : p))}
              placeholder="Explicación del estudio no invasivo..."
              multiline
              numberOfLines={4}
            />
            <FormField
              label="¿Cómo Funciona el Análisis?"
              value={methodDraft.how_analysis_works}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, how_analysis_works: v } : p))}
              placeholder="Descripción del proceso de análisis..."
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.formGrid}>
            <FormField
              label="Ventajas del Método"
              value={methodDraft.advantages_text}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, advantages_text: v } : p))}
              placeholder="Lista de ventajas..."
              multiline
              numberOfLines={4}
            />
            <FormField
              label="Limitaciones"
              value={methodDraft.limitations_text}
              onChangeText={(v) => setMethodDraft((p) => (p ? { ...p, limitations_text: v } : p))}
              placeholder="Limitaciones conocidas..."
              multiline
              numberOfLines={4}
            />
          </View>

          <View style={styles.togglesSection}>
            <Text style={styles.togglesSectionTitle}>Secciones Habilitadas</Text>
            <View style={styles.togglesGrid}>
              <ToggleSwitch
                label="Contenido Principal"
                value={methodDraft.is_active}
                onToggle={() => toggleSection('content', !methodDraft.is_active)}
                icon="document-text-outline"
                loading={saving}
              />
              <ToggleSwitch
                label="Videos"
                value={methodDraft.videos_enabled}
                onToggle={() => toggleSection('videos', !methodDraft.videos_enabled)}
                icon="videocam-outline"
                loading={saving}
              />
              <ToggleSwitch
                label="FAQ"
                value={methodDraft.faq_enabled}
                onToggle={() => toggleSection('faq', !methodDraft.faq_enabled)}
                icon="help-circle-outline"
                loading={saving}
              />
              <ToggleSwitch
                label="Glosario"
                value={methodDraft.glossary_enabled}
                onToggle={() => toggleSection('glossary', !methodDraft.glossary_enabled)}
                icon="book-outline"
                loading={saving}
              />
              <ToggleSwitch
                label="Fuentes"
                value={methodDraft.sources_enabled}
                onToggle={() => toggleSection('sources', !methodDraft.sources_enabled)}
                icon="link-outline"
                loading={saving}
              />
            </View>
          </View>

          <Pressable
            style={({ pressed }) => [styles.publishBtn, pressed && styles.publishBtnPressed, saving && styles.publishBtnDisabled]}
            onPress={saveMethod}
            disabled={saving}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={COLORS.white} />
            <Text style={styles.publishBtnText}>{saving ? 'Guardando...' : 'Guardar y Publicar'}</Text>
          </Pressable>
        </Animated.View>

        {/* Videos Section */}
        <Animated.View
          style={[styles.sectionCard, isWeb && webStyles.section as never]}
          entering={FadeInDown.delay(350).duration(400)}
        >
          <SectionHeader
            icon="videocam-outline"
            iconBg={COLORS.dangerLight}
            iconColor={COLORS.danger}
            title="Videos Tutoriales"
            count={stats.videosTotal}
            onAdd={handleAddVideo}
          />
          {videosDraft.length === 0 ? (
            <EmptyItems message="No hay videos. Agrega uno para comenzar." />
          ) : (
            <View style={styles.itemsList}>
              {videosDraft.map((item) => (
                <VideoItemCard
                  key={item.id}
                  item={item}
                  onUpdate={updateVideoDraft}
                  onSave={saveVideo}
                  onDelete={deleteVideo}
                />
              ))}
            </View>
          )}
        </Animated.View>

        {/* FAQ Section */}
        <Animated.View
          style={[styles.sectionCard, isWeb && webStyles.section as never]}
          entering={FadeInDown.delay(400).duration(400)}
        >
          <SectionHeader
            icon="help-circle-outline"
            iconBg={COLORS.blueLight}
            iconColor={COLORS.blue}
            title="Preguntas Frecuentes"
            count={stats.faqsTotal}
            onAdd={handleAddFaq}
          />
          {faqDraft.length === 0 ? (
            <EmptyItems message="No hay preguntas frecuentes. Agrega una para comenzar." />
          ) : (
            <View style={styles.itemsList}>
              {faqDraft.map((item) => (
                <FaqItemCard
                  key={item.id}
                  item={item}
                  onUpdate={updateFaqDraft}
                  onSave={saveFaq}
                  onDelete={deleteFaq}
                />
              ))}
            </View>
          )}
        </Animated.View>

        {/* Glossary Section */}
        <Animated.View
          style={[styles.sectionCard, isWeb && webStyles.section as never]}
          entering={FadeInDown.delay(450).duration(400)}
        >
          <SectionHeader
            icon="book-outline"
            iconBg={COLORS.purpleLight}
            iconColor={COLORS.purple}
            title="Glosario de Términos"
            count={stats.glossaryTotal}
            onAdd={handleAddGlossary}
          />
          {glossaryDraft.length === 0 ? (
            <EmptyItems message="No hay términos en el glosario. Agrega uno para comenzar." />
          ) : (
            <View style={styles.itemsList}>
              {glossaryDraft.map((item) => (
                <GlossaryItemCard
                  key={item.id}
                  item={item}
                  onUpdate={updateGlossaryDraft}
                  onSave={saveGlossary}
                  onDelete={deleteGlossary}
                />
              ))}
            </View>
          )}
        </Animated.View>

        {/* Sources Section */}
        <Animated.View
          style={[styles.sectionCard, isWeb && webStyles.section as never]}
          entering={FadeInDown.delay(500).duration(400)}
        >
          <SectionHeader
            icon="document-text-outline"
            iconBg={COLORS.successLight}
            iconColor={COLORS.success}
            title="Fuentes Científicas"
            count={stats.sourcesTotal}
            onAdd={handleAddSource}
          />
          {sourcesDraft.length === 0 ? (
            <EmptyItems message="No hay fuentes científicas. Agrega una para comenzar." />
          ) : (
            <View style={styles.itemsList}>
              {sourcesDraft.map((item) => (
                <SourceItemCard
                  key={item.id}
                  item={item}
                  onUpdate={updateSourceDraft}
                  onSave={saveSource}
                  onDelete={deleteSource}
                />
              ))}
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  scrollContent: {
    padding: SPACING.xl,
    paddingBottom: 60,
  },
  centerWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.neumorphBg,
    gap: 16,
    padding: 32,
  },
  statusText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 300,
  },
  backBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: COLORS.gray100,
    borderRadius: RADIUS.md,
  },
  backBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  retryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Page Header
  pageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.xl,
  },
  pageTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    maxWidth: 400,
  },
  headerBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.neumorphBg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...NEUMORPHISM.raisedSoft,
  },
  headerBackBtnPressed: {
    backgroundColor: COLORS.gray100,
  },
  headerBackBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Stats Row
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...NEUMORPHISM.raisedSoft,
  },
  statIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },

  // Section Card
  sectionCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...NEUMORPHISM.raised,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  sectionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  countBadge: {
    backgroundColor: COLORS.gray200,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Method Header
  methodHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  methodHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  versionBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
  },
  versionBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // Form
  formGrid: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  formField: {
    flex: 1,
  },
  formLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  formInput: {
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  formInputMultiline: {
    textAlignVertical: 'top',
  },
  formInputFocused: {
    borderColor: COLORS.primary,
  },

  // Toggles
  togglesSection: {
    marginTop: SPACING.md,
    marginBottom: SPACING.lg,
  },
  togglesSectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  togglesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  toggleSwitch: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    borderWidth: 1,
  },
  toggleSwitchActive: {
    backgroundColor: COLORS.successLight,
    borderColor: COLORS.success,
  },
  toggleSwitchInactive: {
    backgroundColor: COLORS.gray100,
    borderColor: COLORS.gray300,
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  toggleLabelActive: {
    color: COLORS.success,
  },
  toggleIndicator: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: COLORS.gray300,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleIndicatorActive: {
    backgroundColor: COLORS.success,
  },

  // Publish Button
  publishBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: RADIUS.md,
    alignSelf: 'flex-start',
    ...NEUMORPHISM.raised,
  },
  publishBtnPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  publishBtnDisabled: {
    opacity: 0.7,
  },
  publishBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Add Button
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  addButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.white,
  },

  // Items List
  itemsList: {
    gap: SPACING.md,
  },
  itemCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  itemCardGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  itemCardField: {
    flex: 1,
  },
  itemCardFieldFull: {
    marginBottom: SPACING.md,
  },
  itemFieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemInput: {
    backgroundColor: COLORS.neumorphBg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  itemInputMultiline: {
    minHeight: 60,
    textAlignVertical: 'top',
  },

  // Item Actions
  itemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  statusBadgeActive: {
    backgroundColor: COLORS.successLight,
  },
  statusBadgeInactive: {
    backgroundColor: COLORS.gray100,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  statusBadgeTextActive: {
    color: COLORS.success,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  actionBtnPressed: {
    opacity: 0.8,
  },
  saveBtn: {
    backgroundColor: COLORS.primaryLight,
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  deleteBtn: {
    backgroundColor: COLORS.dangerLight,
  },

  // Empty Items
  emptyItems: {
    alignItems: 'center',
    paddingVertical: SPACING.xxl,
    gap: SPACING.sm,
  },
  emptyItemsText: {
    fontSize: 14,
    color: COLORS.textMuted,
  },
});
