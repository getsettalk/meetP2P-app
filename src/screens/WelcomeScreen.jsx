import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
} from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";
import { useNavigation } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Copy, Trash2, RefreshCw } from "lucide-react-native";
import Toast from "react-native-toast-message";

import { COLORS, APP_NAME, ROOM_ID_LENGTH } from "../utils/constants";
import { requestAllCallPermissions } from "../utils/permissions";
import { useWS } from "../providers/WebSocketProvider";

export default function WelcomeScreen() {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { joinRoom, onMessage, isConnected } = useWS();

  const [roomId, setRoomId] = useState("");
  const [generatedRoom, setGeneratedRoom] = useState(null);
  const [isCreator, setIsCreator] = useState(false);

  useEffect(() => {
    askPermissions();
  }, []);

  const askPermissions = async () => {
    const ok = await requestAllCallPermissions();
    if (!ok) alert("Permissions required for calling.");
  };

  const generateRoomId = () =>
    Math.random().toString(36).substr(2, ROOM_ID_LENGTH).toUpperCase();

  const handleCreateRoom = () => {
    const id = generateRoomId();
    setGeneratedRoom(id);
    setIsCreator(true);
    Toast.show({ type: "info", text1: "Room ID generated", text2: id });
  };

  const handleCopy = () => {
    if (!generatedRoom) return;
    Clipboard.setString(generatedRoom);
    Toast.show({ type: "success", text1: "Room ID copied" });
  };

  const handleRemoveRoom = () => {
    setGeneratedRoom(null);
    setIsCreator(false);
    Toast.show({ type: "info", text1: "Created room removed" });
  };

  const startCall = () => {
    if (!generatedRoom) return alert("Generate a room first!");
    if (!isConnected) return alert("Signaling server not connected!");
    joinRoom(generatedRoom);
  };

  // Listen for WebSocket events
  useEffect(() => {
    const unsubscribe = onMessage((data) => {
      switch (data.type) {
        case "joined":
          if (data.roomId === (generatedRoom || roomId)) {
            Toast.show({ type: "success", text1: "Room joined successfully" });
            navigation.navigate("Call", {
              roomId: data.roomId,
              isCreator: data.isCreator,
            });
          }
          break;

        case "peer-joined":
          Toast.show({ type: "info", text1: "Peer joined your room" });
          break;

        case "full":
          Toast.show({ type: "error", text1: "Room is full" });
          handleRemoveRoom();
          break;

        case "error":
          Toast.show({ type: "error", text1: data.reason || "Unknown error" });
          break;

        default:
          break;
      }
    });

    return unsubscribe;
  }, [generatedRoom, roomId]);

  const handleJoinRoom = () => {
    if (!roomId.trim()) return alert("Enter valid Room ID");
    if (generatedRoom && roomId === generatedRoom && isCreator) {
      return alert("You cannot join your own room as a participant.");
    }
    if (!isConnected) return alert("Signaling server not connected!");
    joinRoom(roomId);
  };

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: COLORS.bg,
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
        padding: 20,
      }}
    >
      <View style={{ flex: 1, justifyContent: "center" }}>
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
        <View
          style={{
            padding: 16,
            backgroundColor: COLORS.card,
            borderRadius: 12,
            marginBottom: 20,
            alignItems: "center",
          }}
        >
          {generatedRoom ? (
            <>
              <Text
                style={{
                  color: COLORS.white,
                  fontSize: 20,
                  fontWeight: "600",
                  textAlign: "center",
                  marginBottom: 10,
                }}
              >
                Room ID: {generatedRoom}
              </Text>
              <View style={{ flexDirection: "row", justifyContent: "space-between", width: "100%" }}>
                <TouchableOpacity
                  onPress={handleCopy}
                  style={{
                    flex: 1,
                    marginRight: 5,
                    padding: 10,
                    backgroundColor: COLORS.primary,
                    borderRadius: 10,
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Copy size={16} color="#fff" style={{ marginRight: 5 }} />
                  <Text style={{ color: "#fff" }}>Copy</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleRemoveRoom}
                  style={{
                    flex: 1,
                    marginLeft: 5,
                    padding: 10,
                    backgroundColor: "#D63031",
                    borderRadius: 10,
                    flexDirection: "row",
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <Trash2 size={16} color="#fff" style={{ marginRight: 5 }} />
                  <Text style={{ color: "#fff" }}>Remove</Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                onPress={startCall}
                style={{
                  marginTop: 10,
                  padding: 12,
                  backgroundColor: COLORS.primary,
                  borderRadius: 10,
                  width: "100%",
                }}
              >
                <Text style={{ textAlign: "center", color: "#fff", fontSize: 18 }}>
                  Start Call
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              onPress={handleCreateRoom}
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: COLORS.primary,
                padding: 16,
                borderRadius: 12,
                width: "100%",
              }}
            >
              <Text style={{ color: "#fff", fontSize: 18, textAlign: "center" }}>Create Secure Room</Text>
              <RefreshCw size={20} color="#fff" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          )}
        </View>

        {/* JOIN ROOM */}
        <TextInput
          value={roomId}
          onChangeText={setRoomId}
          placeholder="Enter Room ID to join"
          placeholderTextColor={COLORS.gray}
          style={{
            borderWidth: 1,
            borderColor: COLORS.gray,
            padding: 16,
            borderRadius: 12,
            color: COLORS.white,
            marginBottom: 20,
            textAlign: "center",
          }}
        />

        <TouchableOpacity
          onPress={handleJoinRoom}
          disabled={!roomId.trim()}
          style={{
            backgroundColor: roomId.trim() ? "#27AE60" : "#27AE6080",
            padding: 16,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: COLORS.white, textAlign: "center", fontSize: 18 }}>Join Room</Text>
        </TouchableOpacity>
      </View>
      <Toast />
    </View>
  );
}
