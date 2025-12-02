import React, { useEffect } from "react";
import { View, Text, StyleSheet } from "react-native";

export default function SplashScreen({ navigation }) {
  useEffect(() => {
    setTimeout(() => navigation.replace("Welcome"), 1000);
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>MeetP2P</Text>
      <Text style={styles.sub}>Secure Peer to Peer Calls</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#000",
  },
  title: {
    fontSize: 40,
    fontWeight: "700",
    color: "#fff",
  },
  sub: {
    marginTop: 10,
    fontSize: 16,
    color: "#aaa",
  },
});
