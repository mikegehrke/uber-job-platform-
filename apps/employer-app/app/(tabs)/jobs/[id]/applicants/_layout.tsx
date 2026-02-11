import { Stack } from 'expo-router';

export default function ApplicantsLayout() {
  return (
    <Stack screenOptions={{ headerShown: true }}>
      <Stack.Screen name="index" options={{ title: 'Bewerber' }} />
      <Stack.Screen name="[applicantId]" options={{ title: 'Bewerber-Detail' }} />
    </Stack>
  );
}
