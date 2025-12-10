import React, { useEffect, useRef, useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Text,
} from "react-native";
import { RTCView, mediaDevices, RTCPeerConnection, MediaStream } from "react-native-webrtc";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { PhoneOff, Camera, Mic, MicOff, CameraOff, RefreshCw } from "lucide-react-native";
import { requestVideoAudioPermission } from "../utils/permissions";
import { useNavigation } from "@react-navigation/native";
import { useWS } from "../providers/WebSocketProvider";

export default function CallScreen({ route }) {
  const { roomId, isCreator } = route.params;
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { sendOffer, sendAnswer, sendIceCandidate, leaveRoom, onMessage, joinRoom } = useWS();

  const pc = useRef(null);
  const localStream = useRef(null);
  const remoteStream = useRef(null); // single remote stream reference
  const offerSent = useRef(false);

  const [localVideoSrc, setLocalVideoSrc] = useState(null);
  const [remoteVideoSrc, setRemoteVideoSrc] = useState(null);
  console.log("remoteVideoSrc", remoteVideoSrc)
  const [cameraFacing, setCameraFacing] = useState("front");
  const [isMuted, setIsMuted] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(true);
  const [peerConnected, setPeerConnected] = useState(false);

  useEffect(() => {
    let unsubscribe;
    (async () => {
      unsubscribe = await initCall();
    })();

    return () => {
      leaveRoom();
      endCall();
      unsubscribe && unsubscribe();
    };
  }, []);

  const initCall = async () => {
    const permission = await requestVideoAudioPermission();
    if (!permission) {
      alert("Camera & Microphone permission required");
      navigation.goBack();
      return;
    }

    // 1️⃣ Setup PeerConnection
    pc.current = new RTCPeerConnection({ iceServers: [{ urls: "stun:stun1.l.google.com:19302" }] });

  pc.current.ontrack = (event) => {
  console.log("[PC] ontrack event:", event);

  // Create remote stream if not exists
  if (!remoteStream.current) {
    remoteStream.current = new MediaStream();
  }

  // Add incoming track to remote stream
  const incomingTrack = event.track;
  if (!remoteStream.current.getTracks().find(t => t.id === incomingTrack.id)) {
    remoteStream.current.addTrack(incomingTrack);
  }

  // Only update state once (so RTCView gets correct URL)
  if (!remoteVideoSrc && remoteStream.current.getVideoTracks().length > 0) {
    setRemoteVideoSrc(remoteStream.current.toURL());
    setPeerConnected(true);
    console.log("[REMOTE] Video track added");
  }
};


    pc.current.onicecandidate = (event) => {
      if (event.candidate) {
        console.log("[ICE] Sending candidate:", event.candidate);
        sendIceCandidate(roomId, event.candidate);
      }
    };

    // 2️⃣ WebSocket messages
    const unsubscribeWS = onMessage(async (data) => {
      if (!data || data.roomId !== roomId) return;
      console.log("[WS RECEIVED]", data);

      switch (data.type) {
        case "offer":
          if (!isCreator) {
            console.log("[JOINER] Received offer");
            await pc.current.setRemoteDescription(data.offer);
            const answer = await pc.current.createAnswer();
            await pc.current.setLocalDescription(answer);
            console.log("[JOINER] Sending answer");
            sendAnswer(roomId, answer);
          }
          break;

        case "answer":
          if (isCreator) {
            console.log("[CREATOR] Received answer");
            await pc.current.setRemoteDescription(data.answer);
          }
          break;

        case "candidate":
          if (data.candidate) {
            try {
              await pc.current.addIceCandidate(data.candidate);
              console.log("[ICE] Candidate added");
            } catch (e) {
              console.log("[ICE] Failed to add candidate", e);
            }
          }
          break;

        case "peer-joined":
          console.log("[WS] Peer joined");
          if (isCreator && !offerSent.current) {
            offerSent.current = true;
            const offer = await pc.current.createOffer();
            await pc.current.setLocalDescription(offer);
            sendOffer(roomId, offer);
            console.log("[CREATOR] Offer sent to joiner");
          }
          break;

        case "peer-left":
          console.log("[WS] Peer left");
          setPeerConnected(false);
          break;
      }
    });

    // 3️⃣ Get local stream
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video: { facingMode: cameraFacing },
    });
    localStream.current = stream;
    setLocalVideoSrc(stream.toURL());
    console.log("[LOCAL] Stream ready", stream.getTracks().map(t => t.kind));

    // Add local tracks to PC
    stream.getTracks().forEach((track) => {
      pc.current.addTrack(track, stream);
      console.log(`[PC] Added local track: ${track.kind}`);
    });

    // 4️⃣ Join room AFTER setup
    joinRoom(roomId);

    return unsubscribeWS;
  };

  const endCall = () => {
    try {
      localStream.current?.getTracks().forEach(t => t.stop());
      pc.current?.close();
    } catch (e) {
      console.log("[CALL END] Error:", e);
    }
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

  const switchCamera = () => {
    const videoTrack = localStream.current?.getVideoTracks()[0];
    if (videoTrack?._switchCamera) {
      videoTrack._switchCamera();
      setCameraFacing(prev => (prev === "front" ? "back" : "front"));
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.remoteContainer}>
        {peerConnected && remoteVideoSrc ? (
          <RTCView streamURL={remoteVideoSrc} style={styles.remoteView} objectFit="cover"   />
        ) : (
          <Text style={{ color: "#ccc" }}>Waiting for peer...</Text>
        )}
      </View>

      <View style={styles.selfWrapper}>
        {cameraEnabled && localVideoSrc ? (
          <RTCView streamURL={localVideoSrc} style={styles.selfView} objectFit="cover" />
        ) : (
          <View style={[styles.selfView, styles.cameraOffBox]}>
            <CameraOff size={40} color="#fff" />
            <Text style={{ color: "#fff", marginTop: 5 }}>Camera Off</Text>
          </View>
        )}
      </View>

      <View style={styles.controls}>
        <TouchableOpacity style={styles.circleBtn} onPress={toggleMic}>
          {isMuted ? <MicOff size={26} color="white" /> : <Mic size={26} color="white" />}
        </TouchableOpacity>

        <TouchableOpacity style={[styles.circleBtn, styles.endBtn]} onPress={endCall}>
          <PhoneOff size={28} color="white" />
        </TouchableOpacity>

        <TouchableOpacity style={styles.circleBtn} onPress={toggleCamera}>
          {cameraEnabled ? <Camera size={26} color="white" /> : <CameraOff size={26} color="white" />}
        </TouchableOpacity>

        <TouchableOpacity style={styles.circleBtn} onPress={switchCamera}>
          <RefreshCw size={26} color="white" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  remoteContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  remoteView: { width: "100%", height: "100%" },
  selfWrapper: { position: "absolute", bottom: 130, right: 20 },
  selfView: { width: 130, height: 180, borderRadius: 12, backgroundColor: "#222", overflow: "hidden" },
  cameraOffBox: { backgroundColor: "#444", justifyContent: "center", alignItems: "center" },
  controls: { width: "100%", position: "absolute", bottom: 40, flexDirection: "row", justifyContent: "space-evenly", alignItems: "center" },
  circleBtn: { width: 60, height: 60, borderRadius: 40, backgroundColor: "#333", justifyContent: "center", alignItems: "center" },
  endBtn: { backgroundColor: "#D63031" },
});
