import { StyleSheet, Text, View } from "react-native";

import { useAuth } from "@/auth/AuthContext";
import { MyJobs } from "@/jobs/MyJobs";
import { AccountBar } from "@/ui/AccountBar";
import { colors } from "@/ui/theme";

export default function HomeScreen() {
  const { session } = useAuth();

  if (session?.user.role === "Client") {
    return <MyJobs />;
  }

  return (
    <View style={styles.container}>
      <AccountBar />
      <Text style={styles.text}>The job feed is coming soon.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    flex: 1,
    gap: 24,
    padding: 24,
  },
  text: { color: colors.muted, fontSize: 16, textAlign: "center" },
});
