import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import Constants from "expo-constants";

Notifications.setNotificationHandler({
  handleNotification: async (n) => {
    const remote = n.request.trigger?.type === "push";
    return {
      shouldShowAlert: !remote,
      shouldShowBanner: !remote,
      shouldShowList: !remote,
      shouldPlaySound: !remote,
      shouldSetBadge: false,
    };
  },
});

export async function setupNotifications() {
  try {
    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("default", {
        name: "Queue updates",
        importance: Notifications.AndroidImportance.MAX,
      });
    }
    const { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") await Notifications.requestPermissionsAsync();
  } catch {}
}

export async function notify(title, body) {
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body, sound: true }, trigger: null });
  } catch {}
}

export async function getPushToken() {
  try {
    if (Platform.OS !== "android") return null;
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
    if (status !== "granted") return null;
    const projectId = Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch { return null; }
}

export async function sendPush(token, title, body) {
  if (!token) return;
  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ to: token, title, body, sound: "default", channelId: "default", priority: "high" }),
    });
  } catch {}
}