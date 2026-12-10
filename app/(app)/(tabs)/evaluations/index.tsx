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
  FadeIn,
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import React from 'react';
import { useAuthStore } from '@stores/authStore';
import { getChildTerminology } from '@utils/childTerminology';
import {
  COLORS,
  RADIUS,
  SPACING,
  NEUMORPHISM,
  WEB_NEUMORPHISM,
  InfoTip,
} from '@components/children';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Step Card Component with neumorphism
interface StepCardProps {
  number: number;
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  color: string;
  bgColor: string;
  delay?: number;
}

const StepCard = memo(function StepCard({ 
  number, 
  icon, 
  title, 
  description, 
  color, 
  bgColor,
  delay = 0,
}: StepCardProps) {
  const [isHovered, setIsHovered] = React.useState(false);
  const [isPressed, setIsPressed] = React.useState(false);
  const isWebPlatform = Platform.OS === 'web';

  const getWebShadow = () => {
    if (isPressed) return WEB_NEUMORPHISM.pressed;
    if (isHovered) return WEB_NEUMORPHISM.card;
    return WEB_NEUMORPHISM.raisedSoft;
  };
  
  return (
    <Animated.View 
      style={styles.stepCardWrapper} 
      entering={FadeInDown.delay(delay).duration(400)}
    >
      <Pressable
        style={[
          styles.stepCard,
          !isPressed && NEUMORPHISM.raisedSoft,
          isPressed && NEUMORPHISM.pressed,
          isHovered && styles.stepCardHover,
          isWebPlatform && getWebShadow(),
        ]}
        onHoverIn={() => setIsHovered(true)}
        onHoverOut={() => setIsHovered(false)}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
      >
        <View style={[styles.stepNumber, { backgroundColor: COLORS.primary }]}>
          <Text style={styles.stepNumberText}>{number}</Text>
        </View>
        <View style={[styles.stepIconContainer, { backgroundColor: bgColor }]}>
          <Ionicons name={icon} size={28} color={color} />
        </View>
        <Text style={styles.stepTitle}>{title}</Text>
        <Text style={styles.stepDescription}>{description}</Text>
      </Pressable>
    </Animated.View>
  );
});

// Stats Card Component with neumorphism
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

export default function EvaluationsScreen() {
  const media = useMedia();
  const { user } = useAuthStore();
  const terminology = getChildTerminology(user?.role);
  
  const buttonScale = useSharedValue(1);
  const isButtonPressed = useSharedValue(false);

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

  const animatedButtonStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { scale: isButtonPressed.value ? withSpring(0.96, { damping: 15, stiffness: 300 }) : buttonScale.value }
      ],
    };
  });

  const handlePressIn = useCallback(() => {
    isButtonPressed.value = true;
  }, []);

  const handlePressOut = useCallback(() => {
    isButtonPressed.value = false;
  }, []);

  const handleNewEvaluation = useCallback(() => {
    router.push('/(app)/(tabs)/evaluations/select-child');
  }, []);

  const handleViewHistory = useCallback(() => {
    router.push('/(app)/(tabs)/history');
  }, []);

  const isWebPlatform = Platform.OS === 'web';

  // Web Layout with neumorphism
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
              <Text style={styles.webTitle}>Evaluaciones</Text>
              <Text style={styles.webSubtitle}>
                Realiza evaluaciones preventivas de anemia mediante análisis de imagen ocular
              </Text>
            </View>
            <Animated.View style={animatedButtonStyle}>
              <Pressable
                style={[
                  styles.webStartButton,
                  NEUMORPHISM.raisedSoft,
                  isWebPlatform && WEB_NEUMORPHISM.raised,
                ]}
                onPress={handleNewEvaluation}
                onPressIn={handlePressIn}
                onPressOut={handlePressOut}
              >
                <Ionicons name="scan" size={20} color={COLORS.white} />
                <Text style={styles.webStartButtonText}>Comenzar Evaluación</Text>
              </Pressable>
            </Animated.View>
          </Animated.View>

          {/* Stats Row */}
          <Animated.View style={styles.statsRow} entering={FadeInDown.delay(100).duration(400)}>
            <StatsCard 
              icon="analytics" 
              value="--" 
              label="Total evaluaciones" 
            />
            <StatsCard 
              icon="today" 
              value="--" 
              label="Evaluaciones hoy" 
              color="#F59E0B"
            />
            <StatsCard 
              icon="people" 
              value="--" 
              label={`${terminology.pluralCapitalized} registrados`}
              color="#3B82F6"
            />
          </Animated.View>

          {/* Section Header */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>¿Cómo funciona?</Text>
            <Text style={styles.sectionSubtitle}>Proceso simple en 3 pasos</Text>
          </View>

          {/* Steps Grid */}
          <View style={styles.stepsGrid}>
            <StepCard
              number={1}
              icon="person-outline"
              title={`Selecciona al ${terminology.singular}`}
              description={terminology.isParent
                ? 'Elige cuál de tus hijos será evaluado del listado registrado'
                : 'Elige cuál de los niños será evaluado del listado registrado'}
              color="#3B82F6"
              bgColor="#DBEAFE"
              delay={200}
            />
            <StepCard
              number={2}
              icon="camera-outline"
              title="Captura la imagen"
              description="Fotografía la conjuntiva ocular siguiendo las instrucciones en pantalla"
              color="#F59E0B"
              bgColor="#FEF3C7"
              delay={300}
            />
            <StepCard
              number={3}
              icon="checkmark-circle-outline"
              title="Recibe el resultado"
              description="Obtén una evaluación preventiva con nivel de riesgo y recomendaciones"
              color="#10B981"
              bgColor="#D1FAE5"
              delay={400}
            />
          </View>

          {/* History Link */}
          <Animated.View entering={FadeInDown.delay(500).duration(400)}>
            <Pressable
              style={[
                styles.webHistoryButton,
                NEUMORPHISM.raisedSoft,
                isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
              ]}
              onPress={handleViewHistory}
            >
              <View style={styles.webHistoryIconContainer}>
                <Ionicons name="time-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.webHistoryContent}>
                <Text style={styles.webHistoryTitle}>Historial de evaluaciones</Text>
                <Text style={styles.webHistorySubtitle}>Revisa evaluaciones anteriores y su evolución</Text>
              </View>
              <Ionicons name="arrow-forward" size={20} color={COLORS.primary} />
            </Pressable>
          </Animated.View>

          {/* Disclaimer */}
          <InfoTip 
            text="Esta evaluación es preventiva y educativa. No reemplaza un diagnóstico médico profesional. Consulta siempre con un especialista."
            style={{ marginTop: SPACING.xl }}
          />
        </ScrollView>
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
            {/* Hero Content */}
            <View style={styles.heroContent}>
              <View style={[styles.heroIconCircle, NEUMORPHISM.raised]}>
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
                style={[
                  styles.startButton,
                  NEUMORPHISM.raised,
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
          <View style={[
            styles.stepsCard,
            NEUMORPHISM.raisedSoft,
            isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
          ]}>
            <Text style={styles.stepsSectionTitle}>¿Cómo funciona?</Text>
            
            <View style={styles.stepsContainer}>
              <View style={styles.mobileStepCard}>
                <View style={[styles.mobileStepNumber, { backgroundColor: COLORS.primary }]}>
                  <Text style={styles.stepNumberText}>1</Text>
                </View>
                <View style={[styles.mobileStepIcon, { backgroundColor: '#DBEAFE' }]}>
                  <Ionicons name="person-outline" size={20} color="#3B82F6" />
                </View>
                <View style={styles.mobileStepContent}>
                  <Text style={styles.mobileStepTitle}>Selecciona al {terminology.singular}</Text>
                  <Text style={styles.mobileStepDescription}>
                    {terminology.isParent
                      ? 'Elige cuál de tus hijos será evaluado'
                      : 'Elige cuál de los niños será evaluado'}
                  </Text>
                </View>
              </View>
              
              <View style={styles.stepDivider} />
              
              <View style={styles.mobileStepCard}>
                <View style={[styles.mobileStepNumber, { backgroundColor: COLORS.primary }]}>
                  <Text style={styles.stepNumberText}>2</Text>
                </View>
                <View style={[styles.mobileStepIcon, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="camera-outline" size={20} color="#F59E0B" />
                </View>
                <View style={styles.mobileStepContent}>
                  <Text style={styles.mobileStepTitle}>Captura la imagen</Text>
                  <Text style={styles.mobileStepDescription}>Fotografía la conjuntiva ocular</Text>
                </View>
              </View>
              
              <View style={styles.stepDivider} />
              
              <View style={styles.mobileStepCard}>
                <View style={[styles.mobileStepNumber, { backgroundColor: COLORS.primary }]}>
                  <Text style={styles.stepNumberText}>3</Text>
                </View>
                <View style={[styles.mobileStepIcon, { backgroundColor: '#D1FAE5' }]}>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#10B981" />
                </View>
                <View style={styles.mobileStepContent}>
                  <Text style={styles.mobileStepTitle}>Recibe el resultado</Text>
                  <Text style={styles.mobileStepDescription}>Obtén recomendaciones preventivas</Text>
                </View>
              </View>
            </View>
          </View>

          {/* History Link */}
          <Pressable
            style={[
              styles.historyButton,
              NEUMORPHISM.raisedSoft,
              isWebPlatform && WEB_NEUMORPHISM.raisedSoft,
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
          <InfoTip 
            text="Evaluación preventiva y educativa. No reemplaza un diagnóstico médico profesional."
          />
        </View>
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
    backgroundColor: 'rgba(43, 139, 123, 0.85)',
    paddingTop: Platform.OS === 'ios' ? 60 : 48,
    paddingHorizontal: 24,
    paddingBottom: 32,
    alignItems: 'center',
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

  // Start Button - Mobile with neumorphism
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 50,
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 10,
    minWidth: 280,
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
    backgroundColor: COLORS.neumorphBg,
  },

  // Steps Card - Mobile with neumorphism
  stepsCard: {
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.xl,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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
  mobileStepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  mobileStepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  mobileStepIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mobileStepContent: {
    flex: 1,
  },
  mobileStepTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  mobileStepDescription: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  stepDivider: {
    height: 1,
    backgroundColor: 'rgba(0,0,0,0.06)',
    marginLeft: 74,
  },
  stepNumberText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },

  // History Button - Mobile with neumorphism
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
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

  // Web Styles with neumorphism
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
    maxWidth: 500,
  },

  // Web Start Button with neumorphism
  webStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.button,
    paddingVertical: 16,
    paddingHorizontal: 28,
    gap: 10,
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  webStartButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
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
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: COLORS.textMuted,
  },

  // Steps Grid - Web with neumorphism
  stepsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.xl,
    marginBottom: 32,
  },
  stepCardWrapper: {
    flex: 1,
    minWidth: 280,
    maxWidth: 400,
  },
  stepCard: {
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
  stepCardHover: {
    borderColor: COLORS.primary,
    transform: [{ translateY: -4 }],
  },
  stepNumber: {
    position: 'absolute',
    top: 16,
    left: 16,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.lg,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 8,
  },
  stepDescription: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },

  // Web History Button with neumorphism
  webHistoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.neumorphBg,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.6)',
    ...(Platform.OS === 'web' ? {
      transition: 'all 200ms cubic-bezier(0.4, 0, 0.2, 1)',
      cursor: 'pointer',
    } : {}),
  },
  webHistoryIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.lg,
  },
  webHistoryContent: {
    flex: 1,
  },
  webHistoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  webHistorySubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
});
