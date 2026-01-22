import { Stack } from 'expo-router';

export default function EvaluationsLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="select-child" />
      <Stack.Screen name="capture" />
      <Stack.Screen name="processing" />
      <Stack.Screen name="results" />
    </Stack>
  );
}
