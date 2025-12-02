import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
} from "react-native";

import Clipboard from "@react-native-clipboard/clipboard";
import { requestAllCallPermissions } from "../utils/permissions";
import { COLORS, APP_NAME, ROOM_ID_LENGTH } from "../utils/constants";

export default function WelcomeScreen({ navigation }) {
  const [roomId, setRoomId] = useState("");
  const [generatedRoom, setGeneratedRoom] = useState(null);

  const askPermissions = async () => {
    const ok = await requestAllCallPermissions();
    if (!ok) alert("Permissions required for calling.");
  };

  useEffect(() => { askPermissions(); }, []);

  const generateRoomId = () => {
    return Math.random().toString(36).substr(2, ROOM_ID_LENGTH).toUpperCase();
  };

  const handleCreateRoom = () => {
    const id = generateRoomId();
    setGeneratedRoom(id);
    // user will then press START CALL after copying
  };

  const startCall = () => {
    navigation.navigate("Call", { roomId: generatedRoom, isCreator: true });
  };

  const handleCopy = () => {
    Clipboard.setString(generatedRoom);
    alert("Room ID copied");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg, padding: 20 }}>
      <View style={{ flex: 1, justifyContent: "center" }}>

        {/* Title */}
        <Text
          style={{
            color: COLORS.white,
            textAlign: "center",
            fontSize: 32,
            fontWeight: "bold",
            marginBottom: 40,
          }}
        >
          {APP_NAME}
        </Text>

        {/* CREATE ROOM */}
        <TouchableOpacity
          onPress={handleCreateRoom}
          style={{
            backgroundColor: COLORS.primary,
            padding: 16,
            borderRadius: 12,
            marginBottom: 20,
          }}
        >
          <Text style={{ color: COLORS.white, textAlign: "center", fontSize: 18 }}>
            Create Secure Room
          </Text>
        </TouchableOpacity>

        {/* SHOW GENERATED ROOM CODE */}
        {generatedRoom && (
          <View
            style={{
              padding: 16,
              backgroundColor: COLORS.card,
              borderRadius: 10,
              marginBottom: 20,
            }}
          >
            <Text
              style={{
                color: COLORS.white,
                fontSize: 20,
                fontWeight: "600",
                textAlign: "center",
              }}
            >
              Room ID: {generatedRoom}
            </Text>

            <TouchableOpacity
              onPress={handleCopy}
              style={{
                marginTop: 10,
                padding: 10,
                backgroundColor: COLORS.primary,
                borderRadius: 10,
              }}
            >
              <Text style={{ textAlign: "center", color: "#fff" }}>
                Copy Room ID
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={startCall}
              style={{
                marginTop: 10,
                padding: 12,
                backgroundColor: COLORS.primary,
                borderRadius: 10,
              }}
            >
              <Text style={{ textAlign: "center", color: "#fff", fontSize: 18 }}>
                Start Call
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* JOIN ROOM */}
        <TextInput
          value={roomId}
          onChangeText={setRoomId}
          placeholder="Enter Room ID"
          placeholderTextColor={COLORS.gray}
          style={{
            borderWidth: 1,
            borderColor: COLORS.gray,
            padding: 14,
            borderRadius: 10,
            color: COLORS.white,
            marginBottom: 20,
          }}
        />

        <TouchableOpacity
          onPress={() => {
            if (!roomId.trim()) return alert("Enter valid Room ID");
            navigation.navigate("Call", { roomId, isCreator: false });
          }}
          style={{
            backgroundColor: COLORS.card,
            padding: 16,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: COLORS.white, textAlign: "center", fontSize: 18 }}>
            Join Room
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
