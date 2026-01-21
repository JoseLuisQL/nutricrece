import { useState } from 'react';
import { Modal, Alert, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { YStack, XStack, Text, Separator, ScrollView } from 'tamagui';
import { Feather } from '@expo/vector-icons';
import { Card } from '@components/ui/Card';
import { Button } from '@components/ui/Button';
import { Input } from '@components/ui/Input';
import { useAuthStore } from '@stores/authStore';
import type { UserRole } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

// Role display labels in Spanish
const ROLE_LABELS: Record<UserRole, string> = {
  parent: 'Padre/Madre',
  health_tech: 'Tecnico de Salud',
  nutritionist: 'Nutricionista',
  researcher: 'Investigador',
  admin: 'Administrador',
};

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
  const { user, token, logout, setUser } = useAuthStore();
  const [editNameVisible, setEditNameVisible] = useState(false);
  const [changePasswordVisible, setChangePasswordVisible] = useState(false);
  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  const handleEducation = () => {
    router.push('/(app)/(tabs)/profile/education');
  };

  const openEditName = () => {
    setFirstName(user?.first_name || '');
    setLastName(user?.last_name || '');
    setErrors({});
    setEditNameVisible(true);
  };

  const openChangePassword = () => {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setErrors({});
    setChangePasswordVisible(true);
  };

  const handleSaveName = async () => {
    const newErrors: Record<string, string> = {};
    if (!firstName.trim()) {
      newErrors.firstName = 'El nombre es requerido';
    }
    if (!lastName.trim()) {
      newErrors.lastName = 'El apellido es requerido';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/me`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        Alert.alert('Error', data.detail || 'Error al actualizar el perfil');
        return;
      }

      const updatedUser = await response.json();
      setUser(updatedUser);
      setEditNameVisible(false);
      Alert.alert('Exito', 'Perfil actualizado correctamente');
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async () => {
    const newErrors: Record<string, string> = {};
    if (!currentPassword) {
      newErrors.currentPassword = 'La contrasena actual es requerida';
    }
    if (!newPassword) {
      newErrors.newPassword = 'La nueva contrasena es requerida';
    } else if (newPassword.length < 8) {
      newErrors.newPassword = 'La contrasena debe tener al menos 8 caracteres';
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirma la nueva contrasena';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Las contrasenas no coinciden';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/users/me/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        if (data.detail === 'Current password is incorrect') {
          setErrors({ currentPassword: 'La contrasena actual es incorrecta' });
        } else {
          Alert.alert('Error', data.detail || 'Error al cambiar la contrasena');
        }
        return;
      }

      setChangePasswordVisible(false);
      Alert.alert('Exito', 'Contrasena cambiada correctamente');
    } catch {
      Alert.alert('Error', 'Error de conexion. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView flex={1} backgroundColor="$background">
      <YStack flex={1} padding="$4">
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
              <XStack
                backgroundColor="#E3F2FD"
                paddingHorizontal="$2"
                paddingVertical="$1"
                borderRadius="$2"
                alignSelf="flex-start"
                marginTop="$1"
              >
                <Text fontSize="$2" color="#1565C0" fontWeight="500">
                  {user?.role ? ROLE_LABELS[user.role] : ''}
                </Text>
              </XStack>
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
          CUENTA
        </Text>

        {/* Edit Name */}
        <MenuItem
          icon="edit-2"
          iconColor="#4CAF50"
          title="Editar Nombre"
          subtitle="Cambiar tu nombre y apellido"
          onPress={openEditName}
        />

        {/* Change Password */}
        <MenuItem
          icon="lock"
          iconColor="#FF9800"
          title="Cambiar Contrasena"
          subtitle="Actualiza tu contrasena de acceso"
          onPress={openChangePassword}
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

      {/* Edit Name Modal */}
      <Modal
        visible={editNameVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditNameVisible(false)}
      >
        <YStack flex={1} backgroundColor="$background" padding="$4">
          <XStack justifyContent="space-between" alignItems="center" marginBottom="$4">
            <Text fontSize="$5" fontWeight="600" color="$textPrimary">
              Editar Nombre
            </Text>
            <Button variant="outline" size="small" onPress={() => setEditNameVisible(false)}>
              <Feather name="x" size={20} color="#757575" />
            </Button>
          </XStack>

          <YStack gap="$4">
            <Input
              label="Nombre"
              placeholder="Tu nombre"
              value={firstName}
              onChangeText={setFirstName}
              errorMessage={errors.firstName}
              fullWidth
            />
            <Input
              label="Apellido"
              placeholder="Tu apellido"
              value={lastName}
              onChangeText={setLastName}
              errorMessage={errors.lastName}
              fullWidth
            />

            <Button
              variant="primary"
              size="large"
              fullWidth
              onPress={handleSaveName}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text color="white" fontWeight="600">
                  Guardar Cambios
                </Text>
              )}
            </Button>
          </YStack>
        </YStack>
      </Modal>

      {/* Change Password Modal */}
      <Modal
        visible={changePasswordVisible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setChangePasswordVisible(false)}
      >
        <YStack flex={1} backgroundColor="$background" padding="$4">
          <XStack justifyContent="space-between" alignItems="center" marginBottom="$4">
            <Text fontSize="$5" fontWeight="600" color="$textPrimary">
              Cambiar Contrasena
            </Text>
            <Button variant="outline" size="small" onPress={() => setChangePasswordVisible(false)}>
              <Feather name="x" size={20} color="#757575" />
            </Button>
          </XStack>

          <YStack gap="$4">
            <Input
              label="Contrasena Actual"
              placeholder="Tu contrasena actual"
              type="password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              errorMessage={errors.currentPassword}
              fullWidth
            />
            <Input
              label="Nueva Contrasena"
              placeholder="Minimo 8 caracteres"
              type="password"
              value={newPassword}
              onChangeText={setNewPassword}
              errorMessage={errors.newPassword}
              fullWidth
            />
            <Input
              label="Confirmar Nueva Contrasena"
              placeholder="Repite la nueva contrasena"
              type="password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              errorMessage={errors.confirmPassword}
              fullWidth
            />

            <Button
              variant="primary"
              size="large"
              fullWidth
              onPress={handleChangePassword}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text color="white" fontWeight="600">
                  Cambiar Contrasena
                </Text>
              )}
            </Button>
          </YStack>
        </YStack>
      </Modal>
    </ScrollView>
  );
}
