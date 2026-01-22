import { memo, useCallback } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  StyleSheet, 
  Platform,
  Image,
  StatusBar,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
};

// Step Item Component
interface StepItemProps {
  number: number;
  title: string;
  description: string;
}

const StepItem = memo(function StepItem({ number, title, description }: StepItemProps) {
  return (
    <View style={styles.stepItem}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{number}</Text>
      </View>
      <View style={styles.stepContent}>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDescription}>{description}</Text>
      </View>
    </View>
  );
});

export default function EvaluationsScreen() {
  const media = useMedia();

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleViewHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  const handleGoBack = useCallback(() => {
    router.push('/(app)/(tabs)/home');
  }, []);

  // Form Content (shared between mobile and web)
  const renderContent = () => (
    <>
      {/* Title */}
      <Text style={styles.title}>Nueva Evaluacion</Text>
      <Text style={styles.subtitle}>Preventiva de Anemia</Text>

      {/* Hero Icon */}
      <View style={styles.heroContainer}>
        <View style={styles.heroIconCircle}>
          <Ionicons name="eye" size={48} color={COLORS.primary} />
        </View>
        <Text style={styles.heroText}>
          Evaluacion rapida y sin dolor mediante analisis de imagen ocular
        </Text>
      </View>

      {/* Start Button */}
      <Pressable
        style={({ pressed }) => [
          styles.startButton,
          pressed && styles.startButtonPressed,
        ]}
        onPress={handleNewEvaluation}
      >
        <Text style={styles.startButtonText}>COMENZAR EVALUACION</Text>
      </Pressable>

      {/* How it works section */}
      <View style={styles.stepsSection}>
        <Text style={styles.stepsSectionTitle}>Como funciona?</Text>
        <StepItem
          number={1}
          title="Selecciona al nino/a"
          description="Elige cual de tus hijos sera evaluado"
        />
        <StepItem
          number={2}
          title="Captura la imagen"
          description="Fotografia la conjuntiva ocular siguiendo las instrucciones"
        />
        <StepItem
          number={3}
          title="Recibe el resultado"
          description="Obten una evaluacion preventiva con recomendaciones"
        />
      </View>

      {/* History Button */}
      <Pressable
        style={({ pressed }) => [
          styles.historyButton,
          pressed && styles.historyButtonPressed,
        ]}
        onPress={handleViewHistory}
      >
        <View style={styles.historyIconContainer}>
          <Ionicons name="time-outline" size={22} color={COLORS.primary} />
        </View>
        <View style={styles.historyTextContainer}>
          <Text style={styles.historyTitle}>Ver Historial de Estudios</Text>
          <Text style={styles.historySubtitle}>Consulta evaluaciones anteriores</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
      </Pressable>

      {/* Disclaimer */}
      <View style={styles.disclaimer}>
        <Ionicons name="information-circle-outline" size={18} color={COLORS.primary} />
        <Text style={styles.disclaimerText}>
          <Text style={styles.disclaimerBold}>Importante: </Text>
          Esta evaluacion es preventiva y educativa. No reemplaza un diagnostico medico profesional.
        </Text>
      </View>
    </>
  );

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        {/* Left side - Content */}
        <ScrollView 
          style={styles.webFormSection}
          contentContainerStyle={styles.webFormScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webFormWrapper}>
            {/* Back Button */}
            <Pressable style={styles.webBackButton} onPress={handleGoBack}>
              <Ionicons name="arrow-back" size={20} color="#64748B" />
              <Text style={styles.webBackText}>Inicio</Text>
            </Pressable>

            {/* Title */}
            <Text style={styles.webTitle}>Nueva Evaluacion</Text>
            <Text style={styles.webSubtitle}>
              Realiza un estudio preventivo de anemia para tu hijo/a
            </Text>

            {/* Hero Section */}
            <View style={styles.webHeroCard}>
              <View style={styles.webHeroIcon}>
                <Ionicons name="eye" size={40} color={COLORS.white} />
              </View>
              <View style={styles.webHeroContent}>
                <Text style={styles.webHeroTitle}>Analisis de Imagen Ocular</Text>
                <Text style={styles.webHeroText}>
                  Evaluacion rapida y sin dolor mediante inteligencia artificial
                </Text>
              </View>
            </View>

            {/* Start Button */}
            <Pressable
              style={({ pressed }) => [
                styles.webStartButton,
                pressed && styles.webStartButtonPressed,
              ]}
              onPress={handleNewEvaluation}
            >
              <Ionicons name="play" size={18} color={COLORS.white} />
              <Text style={styles.webStartButtonText}>Comenzar Evaluacion</Text>
            </Pressable>

            {/* How it works */}
            <Text style={styles.webSectionTitle}>Como funciona?</Text>
            <View style={styles.webStepsContainer}>
              <StepItem
                number={1}
                title="Selecciona al nino/a"
                description="Elige cual de tus hijos sera evaluado"
              />
              <StepItem
                number={2}
                title="Captura la imagen"
                description="Fotografia la conjuntiva ocular"
              />
              <StepItem
                number={3}
                title="Recibe el resultado"
                description="Obten recomendaciones preventivas"
              />
            </View>

            {/* History Link */}
            <Pressable
              style={({ pressed }) => [
                styles.webHistoryButton,
                pressed && styles.webHistoryButtonPressed,
              ]}
              onPress={handleViewHistory}
            >
              <Ionicons name="time-outline" size={18} color={COLORS.primary} />
              <Text style={styles.webHistoryText}>Ver historial de evaluaciones</Text>
              <Ionicons name="arrow-forward" size={16} color={COLORS.primary} />
            </Pressable>

            {/* Disclaimer */}
            <Text style={styles.webDisclaimer}>
              Esta evaluacion es preventiva y educativa. No reemplaza un diagnostico medico profesional.
            </Text>
          </View>
        </ScrollView>

        {/* Right side - Illustration */}
        <View style={styles.webImageSection}>
          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.familyImage}
            resizeMode="cover"
          />
          <View style={styles.webImageGradient} />
          <View style={styles.webImageContent}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.webImageLogo}
              resizeMode="contain"
            />
            <Text style={styles.webImageTagline}>
              Cuidando la nutricion de tus pequenos
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // Mobile Layout
  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={handleGoBack}>
            <Ionicons name="arrow-back" size={24} color={COLORS.white} />
          </Pressable>
          <Image
            source={require('../../../../assets/images/logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Content Card */}
        <View style={styles.contentCard}>
          {renderContent()}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  scrollContent: {
    flexGrow: 1,
  },
  
  // Header
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 50,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  backButton: {
    position: 'absolute',
    left: 20,
    top: Platform.OS === 'ios' ? 60 : 40,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 180,
    height: 70,
  },

  // Content Card
  contentCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: 20,
    marginTop: -24,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
    marginBottom: 32,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 24,
  },

  // Hero
  heroContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  heroIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 3,
    borderColor: COLORS.primary,
  },
  heroText: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Start Button
  startButton: {
    backgroundColor: COLORS.primary,
    borderRadius: 28,
    paddingVertical: 18,
    alignItems: 'center',
    marginBottom: 28,
  },
  startButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  startButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Steps Section
  stepsSection: {
    marginBottom: 20,
  },
  stepsSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },

  // History Button
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
  },
  historyButtonPressed: {
    backgroundColor: '#D1EDE5',
  },
  historyIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  historySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Disclaimer
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  disclaimerText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  disclaimerBold: {
    fontWeight: '600',
    color: COLORS.textPrimary,
  },

  // Web Styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webFormSection: {
    flex: 1,
    maxWidth: 520,
    minWidth: 360,
    backgroundColor: COLORS.white,
  },
  webFormScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 64,
    paddingVertical: 48,
  },
  webFormWrapper: {
    width: '100%',
    maxWidth: 400,
  },
  webBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 40,
    alignSelf: 'flex-start',
  },
  webBackText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  webTitle: {
    fontSize: 24,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  webSubtitle: {
    fontSize: 15,
    color: '#6B7280',
    marginBottom: 32,
  },
  webHeroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    gap: 16,
  },
  webHeroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webHeroContent: {
    flex: 1,
  },
  webHeroTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
    marginBottom: 4,
  },
  webHeroText: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.85)',
    lineHeight: 18,
  },
  webStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: 8,
    paddingVertical: 14,
    marginBottom: 32,
    gap: 8,
  },
  webStartButtonPressed: {
    backgroundColor: COLORS.primaryDark,
  },
  webStartButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  webSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  webStepsContainer: {
    marginBottom: 24,
  },
  webHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    marginBottom: 24,
  },
  webHistoryButtonPressed: {
    opacity: 0.7,
  },
  webHistoryText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.primary,
  },
  webDisclaimer: {
    fontSize: 13,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 18,
  },
  webImageSection: {
    flex: 1,
    position: 'relative',
    display: 'flex',
  },
  webImageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 200,
    backgroundColor: 'transparent',
    zIndex: 1,
  },
  webImageContent: {
    position: 'absolute',
    bottom: 40,
    left: 40,
    zIndex: 2,
  },
  webImageLogo: {
    width: 160,
    height: 64,
    marginBottom: 8,
  },
  webImageTagline: {
    fontSize: 16,
    color: COLORS.white,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  familyImage: {
    width: '100%',
    height: '100%',
  },
});
