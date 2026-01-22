import { memo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  Platform,
  Image,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { isWeb, useMedia } from 'tamagui';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, FadeInDown, Layout } from 'react-native-reanimated';

const COLORS = {
  primary: '#2B8B7B',
  primaryDark: '#1E6B5E',
  primaryLight: '#E8F5F0',
  white: '#FFFFFF',
  black: '#1A1A1A',
  gray: '#6B7280',
  grayLight: '#F3F4F6',
  textPrimary: '#1F2937',
  textSecondary: '#6B7280',
  textMuted: '#9CA3AF',
  border: '#E5E7EB',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  success: '#10B981',
  successLight: '#D1FAE5',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  blue: '#3B82F6',
  blueLight: '#DBEAFE',
  pink: '#EC4899',
  pinkLight: '#FCE7F3',
};

// Section data type
interface SectionData {
  id: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBgColor: string;
  title: string;
  content: string;
  bullets: string[];
  subSections?: {
    title: string;
    bullets: string[];
  }[];
}

// Educational content sections
const SECTIONS: SectionData[] = [
  {
    id: 'what-is',
    icon: 'information-circle',
    iconColor: COLORS.blue,
    iconBgColor: COLORS.blueLight,
    title: '¿Que es la Anemia?',
    content:
      'La anemia ocurre cuando el cuerpo no tiene suficientes globulos rojos sanos o hemoglobina para transportar oxigeno adecuadamente a los tejidos del cuerpo.',
    bullets: [
      'La hemoglobina es una proteina rica en hierro en los globulos rojos que transporta oxigeno desde los pulmones al resto del cuerpo.',
      'La causa mas comun en ninos es la deficiencia de hierro, aunque puede tener otras causas como deficiencias vitaminicas.',
      'Los ninos entre 6 meses y 3 anos tienen mayor riesgo debido a su rapido crecimiento y necesidades nutricionales.',
    ],
  },
  {
    id: 'symptoms',
    icon: 'alert-circle',
    iconColor: COLORS.warning,
    iconBgColor: COLORS.warningLight,
    title: 'Sintomas',
    content:
      'Los sintomas de anemia pueden variar segun la gravedad. Es importante estar atento a las siguientes senales:',
    bullets: [
      'Palidez en la piel, labios, unas y conjuntiva de los ojos',
      'Cansancio, fatiga y debilidad inusuales',
      'Irritabilidad y cambios de humor frecuentes',
      'Falta de apetito o deseo de comer sustancias no alimenticias (pica)',
      'Dificultad para concentrarse y bajo rendimiento escolar',
      'Manos y pies frios, mareos o dolores de cabeza',
      'Latidos cardiacos rapidos o irregulares',
    ],
  },
  {
    id: 'prevention',
    icon: 'shield-checkmark',
    iconColor: COLORS.success,
    iconBgColor: COLORS.successLight,
    title: 'Prevencion',
    content: 'La prevencion es clave para evitar la anemia. Sigue estas recomendaciones:',
    bullets: [
      'Asegura una alimentacion rica en hierro desde los primeros meses de alimentacion complementaria (a partir de los 6 meses).',
      'Mantener la lactancia materna exclusiva hasta los 6 meses y complementada hasta los 2 anos o mas.',
      'Realizar controles medicos periodicos que incluyan analisis de sangre para detectar anemia tempranamente.',
      'Seguir el esquema de suplementacion con hierro recomendado por el pediatra, especialmente en zonas de alta prevalencia de anemia.',
      'Evitar el consumo excesivo de leche de vaca en ninos pequenos, ya que puede interferir con la absorcion de hierro.',
      'Tratar las infecciones parasitarias que pueden causar perdida de sangre y contribuir a la anemia.',
    ],
  },
  {
    id: 'nutrition',
    icon: 'nutrition',
    iconColor: COLORS.pink,
    iconBgColor: COLORS.pinkLight,
    title: 'Alimentacion Rica en Hierro',
    content:
      'Una dieta balanceada es fundamental para prevenir y tratar la anemia. Incluye estos alimentos:',
    bullets: [],
    subSections: [
      {
        title: 'Alimentos con hierro hemo (mejor absorcion):',
        bullets: [
          'Carnes rojas magras (res, cordero)',
          'Higado y visceras (en cantidades moderadas)',
          'Pollo, pavo y otras aves',
          'Pescados y mariscos',
        ],
      },
      {
        title: 'Alimentos con hierro no hemo:',
        bullets: [
          'Legumbres: lentejas, frijoles, garbanzos',
          'Vegetales de hoja verde: espinacas, acelgas, brocoli',
          'Cereales fortificados con hierro',
          'Frutos secos y semillas',
        ],
      },
      {
        title: 'Consejos para mejorar la absorcion:',
        bullets: [
          'Acompana los alimentos ricos en hierro con vitamina C (naranja, limon, tomate, kiwi) para mejorar la absorcion.',
          'Evita dar te, cafe o lacteos junto con las comidas principales, ya que dificultan la absorcion del hierro.',
        ],
      },
    ],
  },
];

// External resources
const EXTERNAL_RESOURCES = [
  {
    id: 'minsa',
    title: 'Ministerio de Salud - Peru',
    description: 'Plan Nacional de Lucha Contra la Anemia',
    url: 'https://www.gob.pe/minsa',
    icon: 'globe-outline' as keyof typeof Ionicons.glyphMap,
  },
  {
    id: 'oms',
    title: 'Organizacion Mundial de la Salud',
    description: 'Informacion global sobre anemia',
    url: 'https://www.who.int/es/health-topics/anaemia',
    icon: 'globe-outline' as keyof typeof Ionicons.glyphMap,
  },
  {
    id: 'unicef',
    title: 'UNICEF',
    description: 'Nutricion infantil y anemia',
    url: 'https://www.unicef.org/es/nutricion',
    icon: 'globe-outline' as keyof typeof Ionicons.glyphMap,
  },
];

// Header Component - Curved green header with logo (matching other modules)
const Header = memo(function Header() {
  return (
    <View style={styles.header}>
      <View style={styles.headerTop}>
        <Pressable
          style={({ pressed }) => [styles.backButton, pressed && styles.backButtonPressed]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color={COLORS.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Recursos sobre Anemia</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      <Image
        source={require('../../../../assets/images/logo.png')}
        style={styles.logo}
        resizeMode="contain"
      />
    </View>
  );
});

// Book Icon Component
const BookIcon = memo(function BookIcon() {
  return (
    <Animated.View style={styles.iconContainer} entering={FadeIn.delay(100).duration(400)}>
      <View style={styles.iconCircle}>
        <Ionicons name="book" size={40} color={COLORS.primary} />
      </View>
    </Animated.View>
  );
});

// Web Header Component
const WebHeader = memo(function WebHeader() {
  return (
    <View style={styles.webHeaderRow}>
      <Pressable
        style={({ pressed }) => [styles.webBackButton, pressed && styles.webBackButtonPressed]}
        onPress={() => router.back()}
      >
        <Ionicons name="arrow-back" size={20} color={COLORS.textSecondary} />
      </Pressable>
      <View style={styles.webHeaderText}>
        <Text style={styles.webTitle}>Recursos sobre Anemia</Text>
        <Text style={styles.webSubtitle}>Informacion educativa sobre prevencion y sintomas</Text>
      </View>
    </View>
  );
});

// Bullet Point Component
interface BulletPointProps {
  text: string;
}

const BulletPoint = memo(function BulletPoint({ text }: BulletPointProps) {
  return (
    <View style={styles.bulletContainer}>
      <View style={styles.bulletDot} />
      <Text style={styles.bulletText}>{text}</Text>
    </View>
  );
});

// Section Component
interface SectionProps {
  section: SectionData;
  index: number;
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const Section = memo(function Section({ section, index }: SectionProps) {
  return (
    <Animated.View
      style={styles.sectionCard}
      entering={FadeInDown.delay(200 + index * 100)
        .duration(400)
        .springify()}
      layout={Layout.springify()}
    >
      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <View style={[styles.sectionIconContainer, { backgroundColor: section.iconBgColor }]}>
          <View style={[styles.sectionIconInner, { backgroundColor: section.iconColor }]}>
            <Ionicons name={section.icon} size={18} color={COLORS.white} />
          </View>
        </View>
        <Text style={styles.sectionTitle}>{section.title}</Text>
      </View>

      {/* Section Content */}
      <Text style={styles.sectionContent}>{section.content}</Text>

      {/* Bullets */}
      {section.bullets.map((bullet, bulletIndex) => (
        <BulletPoint key={`${section.id}-bullet-${bulletIndex}`} text={bullet} />
      ))}

      {/* Sub-sections (for Nutrition section) */}
      {section.subSections?.map((subSection, subIndex) => (
        <View key={`${section.id}-sub-${subIndex}`} style={styles.subSection}>
          <Text style={styles.subSectionTitle}>{subSection.title}</Text>
          {subSection.bullets.map((bullet, bulletIndex) => (
            <BulletPoint key={`${section.id}-sub-${subIndex}-bullet-${bulletIndex}`} text={bullet} />
          ))}
        </View>
      ))}
    </Animated.View>
  );
});

// External Resource Item Component
interface ResourceItemProps {
  resource: (typeof EXTERNAL_RESOURCES)[0];
  index: number;
}

const ResourceItem = memo(function ResourceItem({ resource, index }: ResourceItemProps) {
  const handlePress = () => {
    Linking.openURL(resource.url);
  };

  return (
    <AnimatedPressable
      style={({ pressed }) => [styles.resourceItem, pressed && styles.resourceItemPressed]}
      onPress={handlePress}
      entering={FadeInDown.delay(600 + index * 100)
        .duration(400)
        .springify()}
      layout={Layout.springify()}
    >
      <View style={styles.resourceIconContainer}>
        <View style={styles.resourceIconInner}>
          <Ionicons name={resource.icon} size={18} color={COLORS.white} />
        </View>
      </View>
      <View style={styles.resourceTextContainer}>
        <Text style={styles.resourceTitle}>{resource.title}</Text>
        <Text style={styles.resourceDescription}>{resource.description}</Text>
      </View>
      <View style={styles.resourceArrowContainer}>
        <Ionicons name="open-outline" size={16} color={COLORS.primary} />
      </View>
    </AnimatedPressable>
  );
});

// Disclaimer Card Component
const DisclaimerCard = memo(function DisclaimerCard({ delay }: { delay: number }) {
  return (
    <Animated.View
      style={styles.disclaimerCard}
      entering={FadeIn.delay(delay).duration(400)}
    >
      <View style={styles.disclaimerIconContainer}>
        <Ionicons name="warning" size={24} color={COLORS.warning} />
      </View>
      <View style={styles.disclaimerContent}>
        <Text style={styles.disclaimerTitle}>Consulta Siempre a un Profesional</Text>
        <Text style={styles.disclaimerText}>
          Esta informacion es solo educativa y no reemplaza la consulta medica. Si sospechas
          que tu hijo puede tener anemia, consulta con su pediatra para un diagnostico y
          tratamiento adecuados.
        </Text>
      </View>
    </Animated.View>
  );
});

export default function EducationScreen() {
  const media = useMedia();

  // Web Layout - Centered card approach
  if (isWeb && media.gtMd) {
    return (
      <View style={styles.webContainer}>
        <ScrollView
          contentContainerStyle={styles.webScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.webCard}>
            {/* Header */}
            <WebHeader />

            {/* Book Icon */}
            <BookIcon />

            {/* Description */}
            <Animated.View entering={FadeIn.delay(150).duration(400)} style={styles.descriptionContainer}>
              <Text style={styles.description}>
                La anemia es una condicion comun en ninos que puede afectar su desarrollo y bienestar.
                Aqui encontraras informacion importante para entender, prevenir y detectar la anemia
                en tus hijos.
              </Text>
            </Animated.View>

            {/* Sections */}
            {SECTIONS.map((section, index) => (
              <Section key={section.id} section={section} index={index} />
            ))}

            {/* External Resources Section */}
            <Animated.View
              entering={FadeIn.delay(600).duration(400)}
              style={styles.externalResourcesHeader}
            >
              <Text style={styles.externalResourcesTitle}>ENLACES EXTERNOS</Text>
            </Animated.View>

            {EXTERNAL_RESOURCES.map((resource, index) => (
              <ResourceItem key={resource.id} resource={resource} index={index} />
            ))}

            {/* Disclaimer */}
            <DisclaimerCard delay={900} />

            {/* Back button */}
            <Animated.View entering={FadeIn.delay(1000).duration(400)}>
              <Pressable
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.secondaryButtonPressed,
                ]}
                onPress={() => router.back()}
              >
                <Text style={styles.secondaryButtonText}>Volver al Perfil</Text>
              </Pressable>
            </Animated.View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // Mobile Layout - Curved header with floating card
  return (
    <View style={styles.container}>
      {/* Curved Header */}
      <Header />

      {/* Floating Card */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={styles.card} entering={FadeIn.duration(400)}>
          {/* Book Icon */}
          <BookIcon />

          {/* Description */}
          <Animated.View entering={FadeIn.delay(150).duration(400)} style={styles.descriptionContainer}>
            <Text style={styles.description}>
              La anemia es una condicion comun en ninos que puede afectar su desarrollo y bienestar.
              Aqui encontraras informacion importante para entender, prevenir y detectar la anemia.
            </Text>
          </Animated.View>

          {/* Sections */}
          {SECTIONS.map((section, index) => (
            <Section key={section.id} section={section} index={index} />
          ))}

          {/* External Resources Section */}
          <Animated.View
            entering={FadeIn.delay(600).duration(400)}
            style={styles.externalResourcesHeader}
          >
            <Text style={styles.externalResourcesTitle}>ENLACES EXTERNOS</Text>
          </Animated.View>

          {EXTERNAL_RESOURCES.map((resource, index) => (
            <ResourceItem key={resource.id} resource={resource} index={index} />
          ))}

          {/* Disclaimer */}
          <DisclaimerCard delay={900} />

          {/* Back button */}
          <Animated.View entering={FadeIn.delay(1000).duration(400)}>
            <Pressable
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.secondaryButtonPressed,
              ]}
              onPress={() => router.back()}
            >
              <Text style={styles.secondaryButtonText}>Volver al Perfil</Text>
            </Pressable>
          </Animated.View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  // Container styles
  container: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },

  // Header - Curved green header with logo (matching other modules)
  header: {
    backgroundColor: COLORS.primary,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 40,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  backButtonPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: COLORS.white,
  },
  headerPlaceholder: {
    width: 40,
  },
  logo: {
    width: 140,
    height: 50,
  },

  // ScrollView for floating card
  scrollView: {
    flex: 1,
    marginTop: -24,
  },
  scrollContent: {
    paddingBottom: 32,
  },

  // Floating Card (matching other modules)
  card: {
    backgroundColor: COLORS.white,
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 8,
  },

  // Icon Container
  iconContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Description
  descriptionContainer: {
    marginBottom: 24,
  },
  description: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },

  // Section Card
  sectionCard: {
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionIconInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginLeft: 12,
    flex: 1,
  },
  sectionContent: {
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 22,
    marginBottom: 12,
  },

  // Bullet Points
  bulletContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.primary,
    marginTop: 7,
    marginRight: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },

  // Sub-sections
  subSection: {
    marginTop: 12,
  },
  subSectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },

  // External Resources
  externalResourcesHeader: {
    marginTop: 8,
    marginBottom: 12,
  },
  externalResourcesTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
  },
  resourceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.grayLight,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  resourceItemPressed: {
    backgroundColor: COLORS.border,
  },
  resourceIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceIconInner: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resourceTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  resourceTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  resourceDescription: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  resourceArrowContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Disclaimer Card
  disclaimerCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: COLORS.warningLight,
    borderRadius: 16,
    padding: 16,
    marginTop: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  disclaimerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclaimerContent: {
    flex: 1,
    marginLeft: 12,
  },
  disclaimerTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#92400E',
    marginBottom: 4,
  },
  disclaimerText: {
    fontSize: 13,
    color: '#78350F',
    lineHeight: 20,
  },

  // Buttons
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.grayLight,
    paddingVertical: 14,
    borderRadius: 28,
  },
  secondaryButtonPressed: {
    backgroundColor: COLORS.border,
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Web Layout - Centered card approach (matching other modules)
  webContainer: {
    flex: 1,
    backgroundColor: COLORS.primaryLight,
  },
  webScrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    padding: 32,
  },
  webCard: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 40,
    width: '100%',
    maxWidth: 700,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.15,
    shadowRadius: 32,
    elevation: 12,
  },
  webHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 32,
  },
  webBackButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.grayLight,
    marginRight: 16,
  },
  webBackButtonPressed: {
    backgroundColor: COLORS.border,
  },
  webHeaderText: {
    flex: 1,
  },
  webTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  webSubtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
