import { router } from 'expo-router';
import { YStack, XStack, Text, Separator } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { useAuthStore } from '@stores/authStore';

interface MenuItemProps {
  icon: keyof typeof Feather.glyphMap;
  iconColor: string;
  title: string;
  subtitle?: string;
  onPress: () => void;
}

function MenuItem({ icon, iconColor, title, subtitle, onPress }: MenuItemProps) {
  return (
    <Card
      pressable
      elevation="small"
      fullWidth
      marginBottom="$2"
      onPress={onPress}
    >
      <XStack alignItems="center" gap="$3">
        <YStack
          width={44}
          height={44}
          backgroundColor={`${iconColor}15`}
          borderRadius={22}
          alignItems="center"
          justifyContent="center"
        >
          <Feather name={icon} size={22} color={iconColor} />
        </YStack>
        <YStack flex={1} gap="$1">
          <Text fontSize="$4" fontWeight="500" color="$textPrimary">
            {title}
          </Text>
          {subtitle && (
            <Text fontSize="$2" color="$textSecondary">
              {subtitle}
            </Text>
          )}
        </YStack>
        <Feather name="chevron-right" size={20} color="#9E9E9E" />
      </XStack>
    </Card>
  );
}

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleEducation = () => {
    router.push('/(app)/(tabs)/profile/education');
  };

  return (
    <YStack flex={1} backgroundColor="$background" padding="$4">
      {/* Header */}
      <YStack marginBottom="$4">
        <Text fontSize="$6" fontWeight="700" color="$textPrimary" marginBottom="$2">
          Perfil
        </Text>
      </YStack>

      {/* User Info Card */}
      <Card elevation="medium" fullWidth marginBottom="$4">
        <XStack alignItems="center" gap="$3">
          <YStack
            width={64}
            height={64}
            backgroundColor="$primary"
            borderRadius={32}
            alignItems="center"
            justifyContent="center"
          >
            <Feather name="user" size={32} color="white" />
          </YStack>
          <YStack flex={1} gap="$1">
            <Text fontSize="$5" fontWeight="600" color="$textPrimary">
              {user?.first_name} {user?.last_name}
            </Text>
            <Text fontSize="$3" color="$textSecondary">
              {user?.email}
            </Text>
          </YStack>
        </XStack>
      </Card>

      {/* Section Title */}
      <Text
        fontSize="$3"
        fontWeight="600"
        color="$textMuted"
        marginBottom="$2"
        marginLeft="$1"
      >
        RECURSOS
      </Text>

      {/* Menu Items */}
      <MenuItem
        icon="book-open"
        iconColor="#2196F3"
        title="Informacion sobre Anemia"
        subtitle="Aprende sobre prevencion y sintomas"
        onPress={handleEducation}
      />

      <Separator marginVertical="$3" />

      {/* Section Title */}
      <Text
        fontSize="$3"
        fontWeight="600"
        color="$textMuted"
        marginBottom="$2"
        marginLeft="$1"
      >
        CUENTA
      </Text>

      {/* Logout Button */}
      <Button
        variant="danger"
        size="large"
        fullWidth
        onPress={handleLogout}
      >
        <XStack gap="$2" alignItems="center">
          <Feather name="log-out" size={18} color="white" />
          <Text color="white" fontWeight="600">
            Cerrar Sesion
          </Text>
        </XStack>
      </Button>
    </YStack>
  );
}
