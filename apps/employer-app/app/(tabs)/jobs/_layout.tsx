import { Stack } from 'expo-router';

export default function JobsLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="create" options={{ headerShown: true, title: 'Neuer Job' }} />
      <Stack.Screen name="[id]" options={{ headerShown: true, title: 'Job Detail' }} />
    </Stack>
  );
}
