import { Tabs } from "expo-router";

export default function VaultLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="vault" options={{ title: "Vault" }} />
      <Tabs.Screen name="generator" options={{ title: "Generator" }} />
      <Tabs.Screen name="health" options={{ title: "Health" }} />
      <Tabs.Screen name="settings" options={{ title: "Settings" }} />
    </Tabs>
  );
}
