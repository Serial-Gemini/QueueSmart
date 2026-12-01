import { View, ActivityIndicator } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import { isFirebaseConfigured } from "../firebase";
import { colors } from "../theme";

import LoginScreen from "../screens/LoginScreen";
import RegisterScreen from "../screens/RegisterScreen";
import ForgotPasswordScreen from "../screens/ForgotPasswordScreen";
import HomeScreen from "../screens/HomeScreen";
import OfficeDetailsScreen from "../screens/OfficeDetailsScreen";
import ScanScreen from "../screens/ScanScreen";
import AccountScreen from "../screens/AccountScreen";
import MyTicketsScreen from "../screens/MyTicketsScreen";
import AdminQueueScreen from "../screens/AdminQueueScreen";
import AdminQrScreen from "../screens/AdminQrScreen";
import TicketScreen from "../screens/TicketScreen";
import { TicketProvider, useTicket } from "../context/TicketContext";
import useAutoRotateQr from "../hooks/useAutoRotateQr";
import useSyncQueueStats from "../hooks/useSyncQueueStats";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const studentIcons = {
  Offices: ["business", "business-outline"],
  Tickets: ["ticket", "ticket-outline"],
  Account: ["person", "person-outline"],
};
const adminIcons = {
  Queue: ["list", "list-outline"],
  QR: ["qr-code", "qr-code-outline"],
  Account: ["person", "person-outline"],
};

const tabOptions = (icons) => ({ route }) => ({
  headerShown: false,
  tabBarActiveTintColor: colors.primary,
  tabBarInactiveTintColor: colors.muted,
  tabBarStyle: { borderTopColor: colors.border },
  tabBarIcon: ({ focused, color, size }) => (
    <Ionicons name={icons[route.name][focused ? 0 : 1]} size={size} color={color} />
  ),
});

function StudentTabs() {
  const { items = [] } = useTicket() || {}; // null in preview mode
  const activeCount = items.filter((i) => !i.isFinal).length;
  return (
    <Tab.Navigator screenOptions={tabOptions(studentIcons)}>
      <Tab.Screen name="Offices" component={HomeScreen} />
      <Tab.Screen
        name="Tickets"
        component={MyTicketsScreen}
        options={{ tabBarLabel: "My Tickets", tabBarBadge: activeCount || undefined, tabBarBadgeStyle: { backgroundColor: colors.gold, color: colors.primaryDark } }}
      />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

function StudentStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={StudentTabs} />
      <Stack.Screen name="OfficeDetails" component={OfficeDetailsScreen} />
      <Stack.Screen name="Scan" component={ScanScreen} />
      <Stack.Screen name="Ticket" component={TicketScreen} />
    </Stack.Navigator>
  );
}

function AdminTabs() {
  const { profile } = useAuth();
  useAutoRotateQr(profile?.officeId); // refresh the office QR after every student joins
  useSyncQueueStats(profile?.officeId); // keep Now Serving / Waiting accurate for students
  return (
    <Tab.Navigator screenOptions={tabOptions(adminIcons)}>
      <Tab.Screen name="Queue" component={AdminQueueScreen} />
      <Tab.Screen name="QR" component={AdminQrScreen} options={{ tabBarLabel: "QR Code" }} />
      <Tab.Screen name="Account" component={AccountScreen} />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Register" component={RegisterScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
    </Stack.Navigator>
  );
}

export default function RootNavigator() {
  const { role, loading } = useAuth();

  if (!isFirebaseConfigured) return <StudentStack />; // preview mode

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (role === "student") return <TicketProvider><StudentStack /></TicketProvider>;
  if (role === "admin") return <AdminTabs />;
  return <AuthStack />;
}