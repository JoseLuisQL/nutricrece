import { Stack } from 'expo-router';

export default function EvaluationsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: {
          backgroundColor: '#FFFFFF',
        },
        headerTintColor: '#2B8B7B',
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Evaluaciones',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="select-child"
        options={{
          title: 'Seleccionar Niño',
          presentation: 'card',
        }}
      />
      <Stack.Screen
        name="capture"
        options={{
          title: 'Captura de Imagen',
          headerShown: false,
          presentation: 'fullScreenModal',
        }}
      />
      <Stack.Screen
        name="processing"
        options={{
          title: 'Procesando',
          headerShown: false,
          presentation: 'fullScreenModal',
          gestureEnabled: false,
        }}
      />
      <Stack.Screen
        name="results"
        options={{
          title: 'Resultado',
          presentation: 'card',
          headerBackTitle: 'Volver',
        }}
      />
    </Stack>
  );
}
