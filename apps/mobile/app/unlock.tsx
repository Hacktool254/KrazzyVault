import { View, Text, StyleSheet } from "react-native";

// TODO: implement biometric + master password unlock
export default function UnlockScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>KrazzyVault</Text>
      <Text style={styles.sub}>Enter master password to unlock</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#0a0a0a" },
  title: { fontSize: 32, fontWeight: "700", color: "#fff", marginBottom: 8 },
  sub: { fontSize: 16, color: "#888" },
});
