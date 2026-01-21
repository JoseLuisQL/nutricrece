import { ScrollView } from 'react-native';
import { router } from 'expo-router';
import { YStack, XStack, Text } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';

interface SectionProps {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  title: string;
  children: React.ReactNode;
}

function Section({ icon, iconColor, title, children }: SectionProps) {
  return (
    <Card elevation="small" fullWidth marginBottom="$3">
      <XStack alignItems="center" gap="$2" marginBottom="$3">
        <YStack
          width={36}
          height={36}
          backgroundColor={`${iconColor}20`}
          borderRadius={18}
          alignItems="center"
          justifyContent="center"
        >
          <Feather name={icon} size={18} color={iconColor} />
        </YStack>
        <Text fontSize="$5" fontWeight="600" color="$textPrimary">
          {title}
        </Text>
      </XStack>
      {children}
    </Card>
  );
}

interface BulletPointProps {
  children: string;
}

function BulletPoint({ children }: BulletPointProps) {
  return (
    <XStack gap="$2" marginBottom="$2" alignItems="flex-start">
      <Text color="$primary" fontSize="$3">•</Text>
      <Text flex={1} fontSize="$3" color="$textSecondary" lineHeight={22}>
        {children}
      </Text>
    </XStack>
  );
}

export default function EducationScreen() {
  return (
    <YStack flex={1} backgroundColor="$background">
      {/* Header */}
      <XStack
        paddingHorizontal="$4"
        paddingVertical="$3"
        alignItems="center"
        gap="$3"
        backgroundColor="$background"
        borderBottomWidth={1}
        borderBottomColor="$borderColor"
      >
        <Button
          variant="outline"
          size="small"
          onPress={() => router.back()}
          paddingHorizontal="$2"
        >
          <Feather name="arrow-left" size={20} color="#666666" />
        </Button>
        <Text fontSize="$5" fontWeight="600" color="$textPrimary" flex={1}>
          Informacion sobre Anemia
        </Text>
      </XStack>

      <ScrollView
        contentContainerStyle={{ padding: 16 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Introduction */}
        <YStack marginBottom="$4">
          <Text fontSize="$3" color="$textSecondary" lineHeight={22}>
            La anemia es una condicion comun en ninos que puede afectar su
            desarrollo y bienestar. Aqui encontraras informacion importante
            para entender, prevenir y detectar la anemia en tus hijos.
          </Text>
        </YStack>

        {/* What is Anemia */}
        <Section icon="info" iconColor="#2196F3" title="¿Que es la Anemia?">
          <Text fontSize="$3" color="$textSecondary" lineHeight={22} marginBottom="$3">
            La anemia ocurre cuando el cuerpo no tiene suficientes globulos
            rojos sanos o hemoglobina para transportar oxigeno adecuadamente
            a los tejidos del cuerpo.
          </Text>
          <BulletPoint>
            La hemoglobina es una proteina rica en hierro en los globulos rojos
            que transporta oxigeno desde los pulmones al resto del cuerpo.
          </BulletPoint>
          <BulletPoint>
            La causa mas comun en ninos es la deficiencia de hierro, aunque
            puede tener otras causas como deficiencias vitaminicas.
          </BulletPoint>
          <BulletPoint>
            Los ninos entre 6 meses y 3 anos tienen mayor riesgo debido a su
            rapido crecimiento y necesidades nutricionales.
          </BulletPoint>
        </Section>

        {/* Symptoms */}
        <Section icon="alert-circle" iconColor="#FF9800" title="Sintomas">
          <Text fontSize="$3" color="$textSecondary" lineHeight={22} marginBottom="$3">
            Los sintomas de anemia pueden variar segun la gravedad. Es importante
            estar atento a las siguientes senales:
          </Text>
          <BulletPoint>
            Palidez en la piel, labios, unas y conjuntiva de los ojos
          </BulletPoint>
          <BulletPoint>
            Cansancio, fatiga y debilidad inusuales
          </BulletPoint>
          <BulletPoint>
            Irritabilidad y cambios de humor frecuentes
          </BulletPoint>
          <BulletPoint>
            Falta de apetito o deseo de comer sustancias no alimenticias (pica)
          </BulletPoint>
          <BulletPoint>
            Dificultad para concentrarse y bajo rendimiento escolar
          </BulletPoint>
          <BulletPoint>
            Manos y pies frios, mareos o dolores de cabeza
          </BulletPoint>
          <BulletPoint>
            Latidos cardiacos rapidos o irregulares
          </BulletPoint>
        </Section>

        {/* Prevention */}
        <Section icon="shield" iconColor="#4CAF50" title="Prevencion">
          <Text fontSize="$3" color="$textSecondary" lineHeight={22} marginBottom="$3">
            La prevencion es clave para evitar la anemia. Sigue estas
            recomendaciones:
          </Text>
          <BulletPoint>
            Asegura una alimentacion rica en hierro desde los primeros meses
            de alimentacion complementaria (a partir de los 6 meses).
          </BulletPoint>
          <BulletPoint>
            Mantener la lactancia materna exclusiva hasta los 6 meses y
            complementada hasta los 2 anos o mas.
          </BulletPoint>
          <BulletPoint>
            Realizar controles medicos periodicos que incluyan analisis de
            sangre para detectar anemia tempranamente.
          </BulletPoint>
          <BulletPoint>
            Seguir el esquema de suplementacion con hierro recomendado por el
            pediatra, especialmente en zonas de alta prevalencia de anemia.
          </BulletPoint>
          <BulletPoint>
            Evitar el consumo excesivo de leche de vaca en ninos pequenos, ya
            que puede interferir con la absorcion de hierro.
          </BulletPoint>
          <BulletPoint>
            Tratar las infecciones parasitarias que pueden causar perdida de
            sangre y contribuir a la anemia.
          </BulletPoint>
        </Section>

        {/* Nutrition */}
        <Section icon="heart" iconColor="#E91E63" title="Alimentacion Rica en Hierro">
          <Text fontSize="$3" color="$textSecondary" lineHeight={22} marginBottom="$3">
            Una dieta balanceada es fundamental para prevenir y tratar la
            anemia. Incluye estos alimentos:
          </Text>

          <Text fontSize="$3" fontWeight="600" color="$textPrimary" marginBottom="$2">
            Alimentos con hierro hemo (mejor absorcion):
          </Text>
          <BulletPoint>
            Carnes rojas magras (res, cordero)
          </BulletPoint>
          <BulletPoint>
            Higado y visceras (en cantidades moderadas)
          </BulletPoint>
          <BulletPoint>
            Pollo, pavo y otras aves
          </BulletPoint>
          <BulletPoint>
            Pescados y mariscos
          </BulletPoint>

          <Text fontSize="$3" fontWeight="600" color="$textPrimary" marginTop="$3" marginBottom="$2">
            Alimentos con hierro no hemo:
          </Text>
          <BulletPoint>
            Legumbres: lentejas, frijoles, garbanzos
          </BulletPoint>
          <BulletPoint>
            Vegetales de hoja verde: espinacas, acelgas, brocoli
          </BulletPoint>
          <BulletPoint>
            Cereales fortificados con hierro
          </BulletPoint>
          <BulletPoint>
            Frutos secos y semillas
          </BulletPoint>

          <Text fontSize="$3" fontWeight="600" color="$textPrimary" marginTop="$3" marginBottom="$2">
            Consejos para mejorar la absorcion:
          </Text>
          <BulletPoint>
            Acompana los alimentos ricos en hierro con vitamina C (naranja,
            limon, tomate, kiwi) para mejorar la absorcion.
          </BulletPoint>
          <BulletPoint>
            Evita dar te, cafe o lacteos junto con las comidas principales, ya
            que dificultan la absorcion del hierro.
          </BulletPoint>
        </Section>

        {/* Professional Disclaimer */}
        <Card
          elevation="none"
          fullWidth
          backgroundColor="$warning"
          borderWidth={1}
          borderColor="#FF9800"
          marginBottom="$4"
        >
          <XStack gap="$3" alignItems="flex-start">
            <YStack
              width={40}
              height={40}
              backgroundColor="#FF980020"
              borderRadius={20}
              alignItems="center"
              justifyContent="center"
            >
              <Feather name="alert-triangle" size={20} color="#FF9800" />
            </YStack>
            <YStack flex={1} gap="$2">
              <Text fontSize="$4" fontWeight="600" color="#E65100">
                Consulta Siempre a un Profesional
              </Text>
              <Text fontSize="$3" color="#5D4037" lineHeight={20}>
                Esta informacion es solo educativa y no reemplaza la consulta
                medica. Si sospechas que tu hijo puede tener anemia, consulta
                con su pediatra para un diagnostico y tratamiento adecuados.
                Solo un profesional de salud puede determinar si existe anemia
                mediante examenes de laboratorio.
              </Text>
            </YStack>
          </XStack>
        </Card>

        {/* Back button at bottom */}
        <Button
          variant="outline"
          size="large"
          fullWidth
          onPress={() => router.back()}
          marginBottom="$4"
        >
          <Text color="$textSecondary" fontWeight="600">
            Volver al Perfil
          </Text>
        </Button>
      </ScrollView>
    </YStack>
  );
}
