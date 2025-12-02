import { PermissionsAndroid, Platform } from "react-native";

export const requestVideoAudioPermission = async () => {
  if (Platform.OS !== "android") return true;

  try {
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.CAMERA,
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
    ]);

    const cameraGranted =
      granted[PermissionsAndroid.PERMISSIONS.CAMERA] ===
      PermissionsAndroid.RESULTS.GRANTED;

    const micGranted =
      granted[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] ===
      PermissionsAndroid.RESULTS.GRANTED;

    return cameraGranted && micGranted;
  } catch (err) {
    console.warn("Permission error:", err);
    return false;
  }
};

export const requestAllCallPermissions = async () => {
  if (Platform.OS !== "android") return true;

  const permissions = [
    PermissionsAndroid.PERMISSIONS.CAMERA,
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
  ];

  // Bluetooth Connect permission only needed Android 12+
  if (Platform.Version >= 31) {
    permissions.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
  }

  const result = await PermissionsAndroid.requestMultiple(permissions);

  const granted = Object.values(result).every(
    (r) => r === PermissionsAndroid.RESULTS.GRANTED
  );

  return granted;
};

export const checkBasicPermissions = async () => {
  if (Platform.OS !== "android") return true;

  const camera = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.CAMERA
  );
  const mic = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
  );

  return camera && mic;
};
