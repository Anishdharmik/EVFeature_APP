import { Stack } from 'expo-router';

export default function Layout() {
  return (
    <Stack screenOptions={{ headerTitle: "EV Feature App" }}>
      <Stack.Screen name="index" options={{ title: "Login" }} />
      <Stack.Screen name="home" options={{ title: "Record Summary" }} />
      <Stack.Screen name="selection" options={{ title: "Review & Save" }} />
    </Stack>
  );
}