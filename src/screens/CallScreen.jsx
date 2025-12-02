import React, { useEffect, useRef, useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Text,
} from "react-native";
import {
  RTCView,
  mediaDevices,
  RTCPeerConnection,
} from "react-native-webrtc";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  PhoneOff,
  Camera,
  Mic,
  MicOff,
  CameraOff,
  RefreshCw,
} from "lucide-react-native";
import { requestVideoAudioPermission } from "../utils/permissions";
import { useNavigation } from "@react-navigation/native";

export default function CallScreen({ route }) {
  const { roomId } = route.params;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();

  const pc = useRef(null);
  const localStream = useRef(null);

  const [isMuted, setIsMuted] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);

  const [localVideoSrc, setLocalVideoSrc] = useState(null);
  const [cameraFacing, setCameraFacing] = useState("front");

  useEffect(() => {
    setupCall();
    return () => endCall();
  }, []);

  const setupCall = async () => {
    const permission = await requestVideoAudioPermission();
    if (!permission) {
      alert("Camera & Microphone permission required");
      navigation.goBack();
      return;
    }

    // 1️⃣ Get Local Media
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video: {
        facingMode: cameraFacing, // front/back
      },
    });

    localStream.current = stream;
    setLocalVideoSrc(stream.toURL());

    // 2️⃣ PeerConnection Setup
    pc.current = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    // 3️⃣ Add Tracks Safely
    stream.getTracks().forEach((track) => {
      pc.current.addTrack(track, stream);
    });
  };

  const endCall = () => {
    try {
      if (localStream.current) {
        localStream.current.getTracks().forEach((t) => t.stop());
      }
      if (pc.current) pc.current.close();
    } catch (e) {}
    navigation.goBack();
  };

  const toggleMic = () => {
    const audioTrack = localStream.current?.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = !audioTrack.enabled;
      setIsMuted(!audioTrack.enabled);
    }
  };

  const toggleCamera = () => {
    const videoTrack = localStream.current?.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = !videoTrack.enabled;
      setCameraEnabled(videoTrack.enabled);
    }
  };

  const switchCamera = async () => {
    const videoTrack = localStream.current?.getVideoTracks()[0];

    if (!videoTrack || !videoTrack._switchCamera) {
      console.warn("Camera switch not supported");
      return;
    }

    try {
      videoTrack._switchCamera();
      setCameraFacing((prev) => (prev === "front" ? "back" : "front"));
    } catch (e) {
      console.log("Camera switch failed", e);
    }
  };

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}
    >
      {/* Remote Video Placeholder */}
      <View style={styles.remoteContainer}>
        <Text style={{ color: "#ccc" }}>Waiting for peer to join...</Text>
      </View>

      {/* Self Local Video + Camera Off Overlay */}
      <View style={styles.selfWrapper}>
        {cameraEnabled && localVideoSrc ? (
          <RTCView
            streamURL={localVideoSrc}
            style={styles.selfView}
            objectFit="cover"
          />
        ) : (
          <View style={[styles.selfView, styles.cameraOffBox]}>
            <CameraOff size={40} color="#fff" />
            <Text style={{ color: "#fff", marginTop: 5 }}>Camera Off</Text>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {/* Mute */}
        <TouchableOpacity style={styles.circleBtn} onPress={toggleMic}>
          {isMuted ? (
            <MicOff size={26} color="white" />
          ) : (
            <Mic size={26} color="white" />
          )}
        </TouchableOpacity>

        {/* End Call */}
        <TouchableOpacity style={[styles.circleBtn, styles.endBtn]} onPress={endCall}>
          <PhoneOff size={28} color="white" />
        </TouchableOpacity>

        {/* Toggle Camera */}
        <TouchableOpacity style={styles.circleBtn} onPress={toggleCamera}>
          {cameraEnabled ? (
            <Camera size={26} color="white" />
          ) : (
            <CameraOff size={26} color="white" />
          )}
        </TouchableOpacity>

        {/* Flip Camera */}
        <TouchableOpacity style={styles.circleBtn} onPress={switchCamera}>
          <RefreshCw size={26} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },

  remoteContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  selfWrapper: {
    position: "absolute",
    bottom: 130,
    right: 20,
  },

  selfView: {
    width: 130,
    height: 180,
    borderRadius: 12,
    backgroundColor: "#222",
    overflow: "hidden",
  },

  cameraOffBox: {
    backgroundColor: "#444",
    justifyContent: "center",
    alignItems: "center",
  },

  controls: {
    width: "100%",
    position: "absolute",
    bottom: 40,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
  },

  circleBtn: {
    width: 60,
    height: 60,
    borderRadius: 40,
    backgroundColor: "#333",
    justifyContent: "center",
    alignItems: "center",
  },

  endBtn: {
    backgroundColor: "#D63031",
  },
});
