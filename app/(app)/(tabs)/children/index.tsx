import { useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  Platform,
  Image,
} from 'react-native';
import { router, useFocusEffect, Href } from 'expo-router';
import { Spinner, isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useAuthStore } from '@stores/authStore';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import {
  downloadChildrenImportTemplate,
  fetchAllChildren,
  importChildrenFile,
  type NativeImportFile,
} from '@services/childrenService';
import { getChildTerminology } from '@utils/childTerminology';
import {
  COLORS,
  SHADOWS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  calculateAge,
  getGenderColors,
  ChildAvatar,
  EmptyState,
  ActionButton,
  InfoTip,
} from '@components/children';
import type { Child } from '@/types';

// Header Component - Mobile only
const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

// Child Card for Grid (Web) with neumorphic effect
interface WebChildCardProps {
  child: Child;
  onPress: () => void;
  delay?: number;
}

const WebChildCard = memo(function WebChildCard({ child, onPress, delay = 0 }: WebChildCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const age = calculateAge(child.birth_date);
  const { main, light, label, icon } = getGenderColors(child.gender);

  const getWebShadow = () => {
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.card;
    return WEB_NEUMORPHISM.raisedSoft;
  };

  return (
    <Animated.View style={styles.webCardWrapper} entering={FadeInDown.delay(delay).duration(400)}>
      <Pressable
        style={[
          styles.webChildCard,
          !isPressed && NEUMORPHISM.raisedSoft,
          isPressed && NEUMORPHISM.pressed,
          isHovered && styles.webChildCardHover,
          Platform.OS === 'web' && getWebShadow(),
        ]}
        onPress={onPress}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        accessibilityRole="button"
        accessibilityLabel={`Ver detalles de ${child.name}`}
      >
        {/* Avatar */}
        <View style={[styles.webAvatarContainer, { backgroundColor: light }]}>
          <View style={[styles.webAvatar, { backgroundColor: main }]}>
            <Ionicons name={icon} size={28} color={COLORS.white} />
          </View>
        </View>

        {/* Info */}
        <View style={styles.webCardContent}>
          <Text style={styles.webChildName} numberOfLines={1}>{child.name}</Text>
          <Text style={styles.webChildDetails}>
            {age} {age === 1 ? 'año' : 'años'} · {label}
          </Text>
        </View>

        {/* Action */}
        <View style={[styles.webViewButton, isHovered && styles.webViewButtonHover]}>
          <Text style={[styles.webViewButtonText, isHovered && styles.webViewButtonTextHover]}>
            Ver perfil
          </Text>
          <Ionicons 
            name="arrow-forward" 
            size={14} 
            color={isHovered ? COLORS.white : COLORS.primary} 
          />
        </View>
      </Pressable>
    </Animated.View>
  );
});

// Child Card for List (Mobile) with neumorphic pressed effect
interface ChildCardProps {
  child: Child;
  onPress: () => void;
}

const ChildCard = memo(function ChildCard({ child, onPress }: ChildCardProps) {
  const [isPressed, setIsPressed] = useState(false);
  const age = calculateAge(child.birth_date);
  const { main, label } = getGenderColors(child.gender);

  return (
    <Pressable
      style={[
        styles.childCard,
        !isPressed && NEUMORPHISM.raisedSoft,
        isPressed && NEUMORPHISM.pressed,
        Platform.OS === 'web' && (isPressed ? WEB_NEUMORPHISM.pressed : WEB_NEUMORPHISM.raisedSoft),
      ]}
      onPress={onPress}
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      accessibilityRole="button"
      accessibilityLabel={`Ver detalles de ${child.name}`}
    >
      <View style={[styles.avatar, { backgroundColor: main }]}>
        <Ionicons name={child.gender === 'male' ? 'male' : 'female'} size={20} color={COLORS.white} />
      </View>
      <View style={styles.childInfo}>
        <Text style={styles.childName} numberOfLines={1}>{child.name}</Text>
        <Text style={styles.childDetails}>
          {age} {age === 1 ? 'año' : 'años'} · {label}
        </Text>
      </View>
      <View style={styles.chevronContainer}>
        <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
      </View>
    </Pressable>
  );
});

// Stats Card Component with neumorphic style
interface StatsCardProps {
  icon: keyof typeof Ionicons.glyphMap;
  value: string | number;
  label: string;
  color?: string;
}

const StatsCard = memo(function StatsCard({ icon, value, label, color = COLORS.primary }: StatsCardProps) {
  const isWebPlatform = Platform.OS === 'web';
  
  return (
    <View style={[
      styles.statsCard,
      NEUMORPHISM.raisedSoft,
      isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
    ]}>
      <View style={[styles.statsIconContainer, { backgroundColor: `${color}15` }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.statsValue}>{value}</Text>
      <Text style={styles.statsLabel}>{label}</Text>
    </View>
  );
});

export default function ChildrenScreen() {
  const [children, setChildren] = useState<Child[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [importFeedback, setImportFeedback] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);
  const { user } = useAuthStore();
  const media = useMedia();
  const terminology = getChildTerminology(user?.role);

  const fetchChildren = useCallback(async (showLoading = true) => {
    if (showLoading) setIsLoading(true);
    setError(null);

    try {
      const result = await fetchAllChildren();
      if (result.error) {
        setError(result.error);
        return;
      }
      setChildren(result.children);
    } catch {
      setError('No se pudieron cargar los registros.');
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchChildren();
  }, [fetchChildren]);

  useFocusEffect(
    useCallback(() => {
      fetchChildren(false);
    }, [fetchChildren])
  );

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    fetchChildren(false);
  }, [fetchChildren]);

  const handleAddChild = useCallback(() => {
    router.push('/(app)/(tabs)/children/new');
  }, []);

  const handleDownloadTemplate = useCallback(async () => {
    setIsDownloadingTemplate(true);
    setImportFeedback(null);

    try {
      if (Platform.OS === 'web') {
        const result = await downloadChildrenImportTemplate();
        if (!result.success || !result.blob) {
          setImportFeedback({
            type: 'error',
            message: result.error || 'No se pudo descargar la plantilla.',
          });
          return;
        }

        const objectUrl = URL.createObjectURL(result.blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = result.filename || 'plantilla_ninos.xlsx';
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(objectUrl);
        setImportFeedback({
          type: 'success',
          message: 'Plantilla descargada. Complétala y luego impórtala desde esta pantalla.',
        });
        return;
      }

      if (!FileSystem.documentDirectory) {
        setImportFeedback({
          type: 'error',
          message: 'No se pudo acceder al almacenamiento del dispositivo.',
        });
        return;
      }

      const csvTemplate = 'id,nombre,fecha_nacimiento,genero\n';
      const fileUri = `${FileSystem.documentDirectory}plantilla_ninos.csv`;
      await FileSystem.writeAsStringAsync(fileUri, csvTemplate);

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: 'Guardar plantilla de importación',
        });
      }

      setImportFeedback({
        type: 'success',
        message: 'Plantilla CSV generada. Usa el menú del sistema para guardarla o compartirla.',
      });
    } catch {
      setImportFeedback({
        type: 'error',
        message: 'No se pudo descargar la plantilla.',
      });
    } finally {
      setIsDownloadingTemplate(false);
    }
  }, []);

  const submitImportFile = useCallback(async (file: File | NativeImportFile) => {
    if (!/\.(csv|xlsx)$/i.test(file.name)) {
      setImportFeedback({
        type: 'error',
        message: 'Selecciona un archivo .csv o .xlsx.',
      });
      return;
    }

    setIsImporting(true);
    setImportFeedback(null);

    try {
      const response = await importChildrenFile(file);
      if (!response.success || !response.result) {
        setImportFeedback({
          type: 'error',
          message: response.error || 'No se pudo importar el archivo.',
        });
        return;
      }

      const summary = response.result;
      const firstErrors = summary.errors
        .slice(0, 2)
        .map((item) => `Fila ${item.row}: ${item.message}`)
        .join(' · ');
      const baseMessage = (
        `Importación completada: ${summary.created_count} creados, `
        + `${summary.updated_count} actualizados`
      );
      const errorMessage = summary.error_count > 0
        ? `, ${summary.error_count} con error. ${firstErrors}`
        : '.';

      setImportFeedback({
        type: summary.error_count > 0 ? 'info' : 'success',
        message: `${baseMessage}${errorMessage}`,
      });
      await fetchChildren(false);
    } catch {
      setImportFeedback({
        type: 'error',
        message: 'No se pudo importar el archivo.',
      });
    } finally {
      setIsImporting(false);
    }
  }, [fetchChildren]);

  const handleImportFile = useCallback(async () => {
    if (isImporting) return;

    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
      input.onchange = (event) => {
        const file = (event.target as HTMLInputElement).files?.[0];
        if (file) void submitImportFile(file);
      };
      input.click();
      return;
    }

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'text/comma-separated-values',
          'application/csv',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ],
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets?.[0]) {
        const asset = result.assets[0];
        await submitImportFile({
          uri: asset.uri,
          name: asset.name,
          type: asset.mimeType,
        });
      }
    } catch {
      setImportFeedback({
        type: 'error',
        message: 'No se pudo seleccionar el archivo.',
      });
    }
  }, [isImporting, submitImportFile]);

  const handleChildPress = useCallback((childId: string) => {
    router.push(`/(app)/(tabs)/children/${childId}` as Href);
  }, []);

  const renderImportFeedback = () => {
    if (!importFeedback) return null;

    const feedbackColor = importFeedback.type === 'error'
      ? COLORS.danger
      : importFeedback.type === 'info'
        ? COLORS.warning
        : COLORS.success;
    const feedbackIcon = importFeedback.type === 'error'
      ? 'alert-circle'
      : importFeedback.type === 'info'
        ? 'information-circle'
        : 'checkmark-circle';

    return (
      <View style={[styles.importFeedback, { borderColor: feedbackColor }]}
      >
        <Ionicons name={feedbackIcon} size={18} color={feedbackColor} />
        <Text style={[styles.importFeedbackText, { color: feedbackColor }]}
        >
          {importFeedback.message}
        </Text>
      </View>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <View style={styles.centerContainer}>
        <Spinner size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Cargando...</Text>
      </View>
    );
  }

  // Error state
  if (error) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.errorIconContainer}>
          <Ionicons name="alert-circle" size={48} color={COLORS.danger} />
        </View>
        <Text style={styles.errorText}>{error}</Text>
        <ActionButton 
          label="Reintentar" 
          onPress={() => fetchChildren()} 
          variant="secondary"
        />
      </View>
    );
  }

  // Calculate stats
  const maleCount = children.filter(c => c.gender === 'male').length;
  const femaleCount = children.filter(c => c.gender === 'female').length;

  // Web Layout - Full width dashboard
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Page Header */}
          <Animated.View style={styles.webPageHeader} entering={FadeIn.duration(400)}>
            <View style={styles.webTitleSection}>
              <Text style={styles.webTitle}>{terminology.listTitle}</Text>
              <Text style={styles.webSubtitle}>
                Gestiona los perfiles de {terminology.possessivePlural} y realiza evaluaciones
              </Text>
            </View>
            <View style={styles.webHeaderActions}>
              <ActionButton
                label="Plantilla"
                onPress={handleDownloadTemplate}
                icon="download-outline"
                variant="secondary"
                loading={isDownloadingTemplate}
              />
              <ActionButton
                label="Importar"
                onPress={handleImportFile}
                icon="cloud-upload-outline"
                variant="secondary"
                loading={isImporting}
              />
              <ActionButton
                label={terminology.addLabel}
                onPress={handleAddChild}
                icon="add"
                size="lg"
              />
            </View>
          </Animated.View>

          <Text style={styles.importHelpText}>
            Formatos admitidos: .csv y .xlsx. Usa id para actualizar; si está vacío, se busca por nombre exacto y si no existe se crea.
          </Text>
          {renderImportFeedback()}

          {/* Stats Row */}
          {children.length > 0 && (
            <Animated.View style={styles.statsRow} entering={FadeInDown.delay(100).duration(400)}>
              <StatsCard 
                icon="people" 
                value={children.length} 
                label={`${terminology.pluralCapitalized} registrados`}
              />
              <StatsCard 
                icon="male" 
                value={maleCount} 
                label={terminology.isParent ? 'Hijos' : 'Niños'}
                color={COLORS.male}
              />
              <StatsCard 
                icon="female" 
                value={femaleCount} 
                label={terminology.isParent ? 'Hijas' : 'Niñas'}
                color={COLORS.female}
              />
            </Animated.View>
          )}

          {/* Content */}
          {children.length === 0 ? (
            <View style={styles.emptyStateContainer}>
              <EmptyState
                icon="people-outline"
                title={terminology.isParent ? 'No tienes hijos registrados' : 'No hay niños registrados'}
                subtitle={terminology.isParent
                  ? 'Agrega a tus hijos para comenzar a realizar evaluaciones de anemia preventivas.'
                  : 'Registra niños para comenzar a realizar evaluaciones de anemia preventivas.'}
                actionLabel={terminology.addLabel}
                onAction={handleAddChild}
              />
            </View>
          ) : (
            <>
              {/* Section Header */}
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Perfiles</Text>
                <Text style={styles.sectionCount}>{children.length} {children.length === 1 ? 'perfil' : 'perfiles'}</Text>
              </View>

              {/* Grid */}
              <View style={[styles.webGrid, { gap: SPACING.xl }]}>
                {children.map((child, index) => (
                  <WebChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleChildPress(child.id)}
                    delay={150 + index * 50}
                  />
                ))}
              </View>

              {/* Info Footer */}
              <InfoTip 
                text="Selecciona un perfil para ver detalles, historial de evaluaciones y realizar nuevas evaluaciones."
                style={{ marginTop: SPACING.xxxl }}
              />
            </>
          )}
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      <Header />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[COLORS.primary]}
            tintColor={COLORS.primary}
          />
        }
      >
        <Animated.View 
          style={[
            styles.card,
            NEUMORPHISM.raised,
            Platform.OS === 'web' && WEB_NEUMORPHISM.card,
          ]} 
          entering={FadeIn.duration(400)}
        >
          {/* Card Header */}
          <View style={styles.cardHeader}>
            <View>
              <Text style={styles.cardTitle}>{terminology.listTitle}</Text>
              <Text style={styles.cardSubtitle}>
                {terminology.registeredCount(children.length)}
              </Text>
            </View>
            <Pressable
              style={({ pressed }) => [
                styles.addButton, 
                pressed && styles.addButtonPressed,
                NEUMORPHISM.raisedSoft,
              ]}
              onPress={handleAddChild}
              accessibilityRole="button"
              accessibilityLabel={terminology.addAccessibilityLabel}
            >
              <Ionicons name="add" size={18} color={COLORS.white} />
            </Pressable>
          </View>

          <View style={styles.mobileImportActions}>
            <ActionButton
              label="Plantilla"
              onPress={handleDownloadTemplate}
              icon="download-outline"
              variant="outline"
              size="sm"
              loading={isDownloadingTemplate}
              style={{ flex: 1 }}
            />
            <ActionButton
              label="Importar"
              onPress={handleImportFile}
              icon="cloud-upload-outline"
              variant="secondary"
              size="sm"
              loading={isImporting}
              style={{ flex: 1 }}
            />
          </View>
          <Text style={styles.importHelpText}>
            Formatos admitidos: .csv y .xlsx. Usa id para actualizar; si está vacío, se busca por nombre exacto y si no existe se crea.
          </Text>
          {renderImportFeedback()}

          {/* Children List or Empty State */}
          {children.length === 0 ? (
            <EmptyState
              icon="people-outline"
              title={terminology.isParent ? 'No tienes hijos registrados' : 'No hay niños registrados'}
              subtitle={terminology.isParent
                ? 'Agrega a tus hijos para comenzar a realizar evaluaciones.'
                : 'Registra niños para comenzar a realizar evaluaciones.'}
              actionLabel={terminology.addLabel}
              onAction={handleAddChild}
            />
          ) : (
            <>
              <View style={styles.childrenList}>
                {children.map((child) => (
                  <ChildCard
                    key={child.id}
                    child={child}
                    onPress={() => handleChildPress(child.id)}
                  />
                ))}
              </View>
              <InfoTip 
                text={`Toca en un perfil para ver detalles y realizar evaluaciones.`}
                style={{ marginTop: SPACING.xl }}
              />
            </>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xxl,
    gap: SPACING.lg,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  errorIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.dangerLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  errorText: {
    fontSize: 16,
    color: COLORS.danger,
    textAlign: 'center',
  },

  // Header - Mobile
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  logo: {
    width: 180,
    height: 70,
  },

  // ScrollView
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Card - Mobile with neumorphism
  card: {
    backgroundColor: COLORS.neumorphBg,
    marginHorizontal: 16,
    borderRadius: RADIUS.card,
    padding: SPACING.xxl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  mobileImportActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  importHelpText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 17,
    marginBottom: SPACING.md,
  },
  importFeedback: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: SPACING.sm,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.lg,
    backgroundColor: COLORS.white,
  },
  importFeedbackText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },

  // Add button - Mobile with neumorphism
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },

  // Children list - Mobile
  childrenList: {
    gap: SPACING.md,
  },

  // Child Card - Mobile with neumorphism
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    gap: SPACING.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  childInfo: {
    flex: 1,
  },
  childName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  childDetails: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  chevronContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Web Layout - Full Width Dashboard
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
  },
  webScrollContent: {
    flexGrow: 1,
    paddingHorizontal: 48,
    paddingVertical: 40,
  },

  // Web Page Header
  webPageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 32,
    paddingBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.06)',
  },
  webTitleSection: {
    flex: 1,
  },
  webHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    maxWidth: 520,
  },
  webTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    lineHeight: 24,
  },

  // Stats Row with neumorphism
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.xl,
    marginBottom: 40,
  },
  statsCard: {
    flex: 1,
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
  },
  statsIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  statsValue: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  statsLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },

  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  sectionCount: {
    fontSize: 14,
    color: COLORS.textMuted,
  },

  // Web Grid - Responsive
  webGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  // Web Child Card Wrapper
  webCardWrapper: {
    width: '100%',
    maxWidth: 320,
    minWidth: 260,
    flexGrow: 1,
    flexBasis: '23%',
  },

  // Web Child Card with neumorphism
  webChildCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: SPACING.xxl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    height: '100%',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  webChildCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -4 }],
  },

  // Web Avatar
  webAvatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  webAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Web Card Content
  webCardContent: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  webChildName: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
    textAlign: 'center',
  },
  webChildDetails: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },

  // Web View Button
  webViewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    gap: 6,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms ease-out',
    } : {}),
  },
  webViewButtonHover: {
    backgroundColor: COLORS.primary,
  },
  webViewButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  webViewButtonTextHover: {
    color: COLORS.white,
  },

  // Empty State Container
  emptyStateContainer: {
    flex: 1,
    minHeight: 400,
  },
});
