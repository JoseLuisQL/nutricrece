import { Stack } from 'expo-router';

export default function ChildrenLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: '#2196F3',
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Mis Niños',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="new"
        options={{
          title: 'Registrar Niño',
          presentation: 'card',
        }}
      />
    </Stack>
  );
}
