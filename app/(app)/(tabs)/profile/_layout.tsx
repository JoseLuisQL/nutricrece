import { Stack } from 'expo-router';

export default function ProfileLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="edit-name" />
      <Stack.Screen name="change-password" />
      <Stack.Screen name="education" />
      <Stack.Screen name="education-admin" />
      <Stack.Screen name="reports" />
    </Stack>
  );
}
