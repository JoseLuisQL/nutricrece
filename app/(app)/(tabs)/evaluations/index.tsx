import { memo, useCallback, useEffect } from 'react';
import { 
  View, 
  Text, 
  ScrollView, 
  Pressable, 
  StyleSheet, 
  Platform,
  Image,
  StatusBar,
  ImageBackground,
  Dimensions,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
  runOnJS,
} from 'react-native-reanimated';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  background: '#F8FAFB',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  overlay: 'rgba(43, 139, 123, 0.85)',
  overlayLight: 'rgba(43, 139, 123, 0.75)',
};

interface StepCardProps {
  number: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
}

const StepCard = memo(function StepCard({ number, icon, title, description }: StepCardProps) {
  return (
    <View style={styles.stepCard}>
      <View style={styles.stepNumberContainer}>
        <Text style={styles.stepNumber}>{number}</Text>
      </View>
      <View style={styles.stepIconContainer}>
        <Ionicons name={icon} size={24} color={COLORS.primary} />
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
  
  // Animated button scale for pulse effect
  const buttonScale = useSharedValue(1);
  const isPressed = useSharedValue(false);

  // Start pulse animation on mount
  useEffect(() => {
    buttonScale.value = withRepeat(
      withSequence(
        withTiming(1.03, { duration: 1200, easing: Easing.inOut(Easing.ease) }),
        withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.ease) })
      ),
      -1,
      true
    );
  }, []);

  // Animated style for button
  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: isPressed.value ? withSpring(0.96, { damping: 15, stiffness: 300 }) : buttonScale.value }
      ],
    };
  });

  const handlePressIn = useCallback(() => {
    isPressed.value = true;
  }, []);

  const handlePressOut = useCallback(() => {
    isPressed.value = false;
  }, []);

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleViewHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  // Web Layout
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView 
          style={styles.webFormSection}
          contentContainerStyle={styles.webFormScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webFormWrapper}>
            {/* Hero Section with Background */}
            <View style={styles.webHeroCard}>
              <ImageBackground
                source={require('../../../../assets/images/ilustracion_familia.png')}
                style={styles.webHeroBackground}
                imageStyle={styles.webHeroBackgroundImage}
              >
                <View style={styles.webHeroOverlay}>
                  <View style={styles.webHeroIconCircle}>
                    <Image
                      source={require('../../../../assets/images/logo.png')}
                      style={styles.webHeroLogo}
                      resizeMode="contain"
                    />
                  </View>
                  <Text style={styles.webHeroTitle}>Nueva Evaluación de Anemia</Text>
                  <Text style={styles.webHeroSubtitle}>
                    Análisis rápido y sin dolor mediante inteligencia artificial
                  </Text>
                </View>
              </ImageBackground>
            </View>

            {/* CTA Button - Animated */}
            <Animated.View
              entering={FadeInUp.delay(200).duration(500).springify()}
              style={animatedButtonStyle}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.webStartButton,
                  pressed && styles.webStartButtonPressed,
                ]}
                onPress={handleNewEvaluation}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
              >
                <Ionicons name="scan" size={22} color={COLORS.primary} />
                <Text style={styles.webStartButtonText}>Comenzar Evaluación</Text>
              </Pressable>
            </Animated.View>

            {/* Steps Section */}
            <View style={styles.webStepsSection}>
              <Text style={styles.webStepsTitle}>¿Cómo funciona?</Text>
              
              <StepCard
                number={1}
                icon="person-outline"
                title="Selecciona al niño/a"
                description="Elige cuál de tus hijos será evaluado"
              />
              <StepCard
                number={2}
                icon="camera-outline"
                title="Captura la imagen"
                description="Fotografía la conjuntiva ocular siguiendo las instrucciones"
              />
              <StepCard
                number={3}
                icon="checkmark-circle-outline"
                title="Recibe el resultado"
                description="Obtén una evaluación preventiva con recomendaciones"
              />
            </View>

            {/* History Button */}
            <Pressable
              style={({ pressed }) => [
                styles.webHistoryButton,
                pressed && styles.webHistoryButtonPressed,
              ]}
              onPress={handleViewHistory}
            >
              <Ionicons name="time-outline" size={20} color={COLORS.primary} />
              <Text style={styles.webHistoryText}>Ver historial de evaluaciones</Text>
              <Ionicons name="arrow-forward" size={18} color={COLORS.primary} />
            </Pressable>

            {/* Disclaimer */}
            <View style={styles.webDisclaimer}>
              <Ionicons name="information-circle-outline" size={16} color={COLORS.textMuted} />
              <Text style={styles.webDisclaimerText}>
                Esta evaluación es preventiva y educativa. No reemplaza un diagnóstico médico profesional.
              </Text>
            </View>
          </View>
        </ScrollView>

        {/* Right Image Section */}
        <View style={styles.webImageSection}>
          <Image
            source={require('../../../../assets/images/ilustracion_familia.png')}
            style={styles.familyImage}
            resizeMode="cover"
          />
          <View style={styles.webImageOverlay} />
          <View style={styles.webImageContent}>
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.webImageLogo}
              resizeMode="contain"
            />
            <Text style={styles.webImageTagline}>
              Cuidando la nutrición de tus pequeños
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
        bounces={false}
      >
        {/* Hero Section with Background Image */}
        <ImageBackground
          source={require('../../../../assets/images/ilustracion_familia.png')}
          style={styles.heroBackground}
          imageStyle={styles.heroBackgroundImage}
        >
          <View style={styles.heroOverlay}>
            {/* Logo */}
            <Image
              source={require('../../../../assets/images/logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
            
            {/* Hero Content */}
            <View style={styles.heroContent}>
              <View style={styles.heroIconCircle}>
                <Image
                  source={require('../../../../assets/images/logo.png')}
                  style={styles.heroLogo}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.heroTitle}>Nueva Evaluación</Text>
              <Text style={styles.heroTitleSecond}>de Anemia</Text>
              <Text style={styles.heroSubtitle}>
                Análisis rápido y sin dolor mediante imagen ocular
              </Text>
            </View>

            {/* CTA Button - Animated */}
            <Animated.View
              entering={FadeInUp.delay(300).duration(600).springify()}
              style={animatedButtonStyle}
            >
              <Pressable
                style={({ pressed }) => [
                  styles.startButton,
                  pressed && styles.startButtonPressed,
                ]}
                onPress={handleNewEvaluation}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
              >
                <Ionicons name="scan" size={22} color={COLORS.primary} />
                <Text style={styles.startButtonText}>COMENZAR EVALUACIÓN</Text>
              </Pressable>
            </Animated.View>
          </View>
        </ImageBackground>

        {/* Content Section */}
        <View style={styles.contentSection}>
          {/* How it works - Compact Card */}
          <View style={styles.stepsCard}>
            <Text style={styles.stepsSectionTitle}>¿Cómo funciona?</Text>
            
            <View style={styles.stepsContainer}>
              <StepCard
                number={1}
                icon="person-outline"
                title="Selecciona al niño/a"
                description="Elige cuál de tus hijos será evaluado"
              />
              <View style={styles.stepDivider} />
              <StepCard
                number={2}
                icon="camera-outline"
                title="Captura la imagen"
                description="Fotografía la conjuntiva ocular"
              />
              <View style={styles.stepDivider} />
              <StepCard
                number={3}
                icon="checkmark-circle-outline"
                title="Recibe el resultado"
                description="Obtén recomendaciones preventivas"
              />
            </View>
          </View>

          {/* History Link */}
          <Pressable
            style={({ pressed }) => [
              styles.historyButton,
              pressed && styles.historyButtonPressed,
            ]}
            onPress={handleViewHistory}
          >
            <View style={styles.historyIconContainer}>
              <Ionicons name="time-outline" size={20} color={COLORS.white} />
            </View>
            <View style={styles.historyTextContainer}>
              <Text style={styles.historyTitle}>Historial de evaluaciones</Text>
              <Text style={styles.historySubtitle}>Revisa evaluaciones anteriores</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.primary} />
          </Pressable>

          {/* Disclaimer */}
          <View style={styles.disclaimer}>
            <View style={styles.disclaimerIcon}>
              <Ionicons name="shield-checkmark" size={14} color={COLORS.primary} />
            </View>
            <Text style={styles.disclaimerText}>
              Evaluación preventiva y educativa. No reemplaza un diagnóstico médico profesional.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Hero Section with Background
  heroBackground: {
    width: '100%',
    minHeight: 420,
  },
  heroBackgroundImage: {
    resizeMode: 'cover',
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
  },
  logo: {
    width: 140,
    height: 48,
    marginBottom: 24,
  },
  heroContent: {
    alignItems: 'center',
    marginBottom: 28,
  },
  heroIconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  heroLogo: {
    width: 70,
    height: 70,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
  },
  heroTitleSecond: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 12,
  },
  heroSubtitle: {
    fontSize: 15,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 22,
    maxWidth: 280,
  },

  // Start Button - White pill on overlay
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 50,
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
    minWidth: 280,
  },
  startButtonPressed: {
    backgroundColor: COLORS.primaryLight,
    transform: [{ scale: 0.98 }],
  },
  startButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Content Section
  contentSection: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
    backgroundColor: COLORS.background,
  },

  // Steps Card - Single container
  stepsCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  stepsContainer: {
    marginTop: 4,
  },
  stepsSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
    textAlign: 'center',
  },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  stepDivider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginLeft: 40,
  },
  stepNumberContainer: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
  },
  stepIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  stepDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },

  // History Button
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  historyButtonPressed: {
    backgroundColor: COLORS.primaryLight,
  },
  historyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  historyTextContainer: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  historySubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },

  // Disclaimer
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primaryLight,
    borderRadius: 12,
    padding: 12,
    gap: 10,
  },
  disclaimerIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 16,
  },

  // Web Styles
  webContainer: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: COLORS.white,
  },
  webFormSection: {
    flex: 1,
    maxWidth: 580,
    minWidth: 420,
    backgroundColor: COLORS.white,
  },
  webFormScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 56,
    paddingVertical: 48,
  },
  webFormWrapper: {
    width: '100%',
    maxWidth: 460,
  },

  // Web Hero Card with Background
  webHeroCard: {
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 24,
  },
  webHeroBackground: {
    width: '100%',
    height: 220,
  },
  webHeroBackgroundImage: {
    borderRadius: 20,
  },
  webHeroOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  webHeroIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  webHeroLogo: {
    width: 52,
    height: 52,
  },
  webHeroTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.white,
    marginBottom: 8,
    textAlign: 'center',
  },
  webHeroSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
    lineHeight: 20,
  },

  // Web Start Button
  webStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 50,
    paddingVertical: 18,
    marginBottom: 36,
    gap: 12,
    borderWidth: 2,
    borderColor: COLORS.primary,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
  },
  webStartButtonPressed: {
    backgroundColor: COLORS.primaryLight,
    transform: [{ scale: 0.98 }],
  },
  webStartButtonText: {
    color: COLORS.primary,
    fontSize: 17,
    fontWeight: '700',
  },

  // Web Steps Section
  webStepsSection: {
    marginBottom: 28,
  },
  webStepsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 16,
    textAlign: 'center',
  },

  // Web History Button
  webHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    marginBottom: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  webHistoryButtonPressed: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  webHistoryText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.primary,
  },

  // Web Disclaimer
  webDisclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  webDisclaimerText: {
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Web Image Section
  webImageSection: {
    flex: 1,
    position: 'relative',
  },
  webImageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.overlayLight,
  },
  webImageContent: {
    position: 'absolute',
    bottom: 48,
    left: 48,
    zIndex: 2,
  },
  webImageLogo: {
    width: 180,
    height: 72,
    marginBottom: 12,
  },
  webImageTagline: {
    fontSize: 18,
    fontWeight: '500',
    color: COLORS.white,
    textShadowColor: 'rgba(0,0,0,0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  familyImage: {
    width: '100%',
    height: '100%',
  },
});
