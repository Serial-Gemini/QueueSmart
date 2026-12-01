import { useEffect, useState } from "react";
import { View, Text, Image, ScrollView, Pressable, Modal, ActivityIndicator, Platform, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import { doc, getDoc } from "firebase/firestore";
import PrimaryButton from "../components/PrimaryButton";
import ConfirmModal from "../components/ConfirmModal";
import EditNameModal from "../components/EditNameModal";
import Notice from "../components/Notice";
import { useAuth, friendlyError } from "../context/AuthContext";
import { useTicket } from "../context/TicketContext";
import { db, isFirebaseConfigured } from "../firebase";
import { colors, radius, spacing } from "../theme";

const MAX_PHOTO_CHARS = 120000; // Firestore rules allow < 150000

const initials = (name = "") =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

// Pick -> square-crop -> shrink to 256px JPEG -> data URI small enough to live in the user's Firestore doc
async function pickPhoto(fromCamera) {
  if (fromCamera) {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) throw new Error("Camera permission is needed to take a photo.");
  }
  const launch = fromCamera ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
  const res = await launch({ mediaTypes: ["images"], allowsEditing: true, aspect: [1, 1], quality: 1 });
  if (res.canceled) return null;

  const a = res.assets[0];
  const side = Math.min(a.width, a.height);
  const out = await ImageManipulator.manipulateAsync(
    a.uri,
    [
      { crop: { originX: Math.floor((a.width - side) / 2), originY: Math.floor((a.height - side) / 2), width: side, height: side } },
      { resize: { width: 256, height: 256 } },
    ],
    { compress: 0.6, format: ImageManipulator.SaveFormat.JPEG, base64: true }
  );
  if (!out.base64 || out.base64.length > MAX_PHOTO_CHARS) throw new Error("That photo is too large. Try a different one.");
  return `data:image/jpeg;base64,${out.base64}`;
}

export default function AccountScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { profile, user, role, logout, resetPassword, updateMyProfile } = useAuth();
  const { items = [] } = useTicket() || {}; // admins have no TicketProvider
  const [officeName, setOfficeName] = useState(null);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [editName, setEditName] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [notice, setNotice] = useState({ type: "error", text: "" });

  const isAdmin = role === "admin";
  const isStudent = role === "student";
  const email = profile?.email || user?.email;
  const photo = profile?.photoURL || null;
  const hasPassword = user?.providerData?.some((p) => p.providerId === "password");
  const activeCount = items.filter((i) => !i.isFinal).length;

  // Admins only store officeId on their profile, so look up the office's display name.
  useEffect(() => {
    if (!isAdmin || !profile?.officeId) return;
    getDoc(doc(db, "offices", profile.officeId))
      .then((s) => s.exists() && setOfficeName(s.data().name))
      .catch(() => {});
  }, [isAdmin, profile?.officeId]);

  const memberSince = user?.metadata?.creationTime
    ? new Date(user.metadata.creationTime).toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" })
    : null;

  const say = (type, text) => setNotice({ type, text });
  const saveError = (e) =>
    e?.code === "permission-denied" ? "Couldn't save. Make sure the latest Firestore rules are published." : friendlyError(e);

  const sendReset = async () => {
    setResetting(true);
    say("error", "");
    try {
      await resetPassword(email);
      say("success", `Password reset link sent to ${email}.`);
    } catch (e) {
      say("error", friendlyError(e));
    } finally {
      setResetting(false);
    }
  };

  const saveName = async (name) => {
    try {
      await updateMyProfile({ fullName: name });
    } catch (e) {
      throw new Error(saveError(e));
    }
    setEditName(false);
    say("success", "Your name was updated.");
  };

  const changePhoto = async (fromCamera) => {
    setPhotoSheet(false);
    say("error", "");
    try {
      if (Platform.OS !== "web") await new Promise((r) => setTimeout(r, 350)); // let the sheet finish closing (iOS)
      const uri = await pickPhoto(fromCamera);
      if (!uri) return;
      setPhotoBusy(true);
      await updateMyProfile({ photoURL: uri });
      say("success", "Profile photo updated.");
    } catch (e) {
      say("error", saveError(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoSheet(false);
    setPhotoBusy(true);
    try {
      await updateMyProfile({ photoURL: "" });
      say("success", "Profile photo removed.");
    } catch (e) {
      say("error", saveError(e));
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Pressable
          onPress={() => isFirebaseConfigured && setPhotoSheet(true)}
          disabled={!isFirebaseConfigured || photoBusy}
          style={styles.avatarWrap}
          accessibilityLabel="Edit profile photo"
        >
          <View style={styles.avatar}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarText}>{isFirebaseConfigured ? initials(profile?.fullName) : "P"}</Text>
            )}
            {photoBusy ? (
              <View style={styles.avatarBusy}><ActivityIndicator color="#ffffff" /></View>
            ) : null}
          </View>
          {isFirebaseConfigured ? (
            <View style={styles.camBadge}>
              <Ionicons name="camera" size={14} color={colors.primaryDark} />
            </View>
          ) : null}
        </Pressable>
        <Text style={styles.name}>{profile?.fullName || "Preview user"}</Text>
        <Text style={styles.email}>{email || "Firebase not connected"}</Text>
        {isFirebaseConfigured && role ? (
          <View style={styles.rolePill}>
            <Text style={styles.roleText}>{isAdmin ? "Office Admin" : "Student"}</Text>
          </View>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Notice type={notice.type}>{notice.text}</Notice>

        {isFirebaseConfigured ? (
          <View style={styles.card}>
            <Text style={styles.section}>Account Details</Text>
            <Row label="Full Name" value={profile?.fullName} onEdit={isStudent ? () => { say("error", ""); setEditName(true); } : null} />
            {profile?.studentNumber ? <Row label="Student Number" value={profile.studentNumber} /> : null}
            <Row label="Email" value={email} />
            {isAdmin ? <Row label="Assigned Office" value={officeName || profile?.officeId} /> : null}
            {isStudent ? <Row label="Email Status" value={user?.emailVerified ? "Verified" : "Not verified"} /> : null}
            <Row label="Member Since" value={memberSince} last />
          </View>
        ) : (
          <View style={styles.card}>
            <Text style={styles.label}>Mode</Text>
            <Text style={styles.value}>Preview (sample data, no login)</Text>
          </View>
        )}

        {isStudent ? (
          <View style={styles.card}>
            <Text style={styles.section}>Queue Activity</Text>
            <Row label="Active Queue Numbers" value={String(activeCount)} last />
            <PrimaryButton
              title="View My Tickets"
              variant="outline"
              icon="ticket-outline"
              onPress={() => navigation.navigate("Tickets")}
              style={{ marginBottom: spacing.sm }}
            />
          </View>
        ) : null}

        {isFirebaseConfigured ? (
          <View style={styles.actions}>
            {hasPassword && email ? (
              <PrimaryButton title="Change Password" variant="outline" icon="key-outline" onPress={sendReset} loading={resetting} />
            ) : null}
            <PrimaryButton title="Log Out" variant="outline" icon="log-out-outline" onPress={() => setConfirmLogout(true)} />
          </View>
        ) : null}

        <Text style={styles.footer}>QueueSmart · CvSU</Text>
      </ScrollView>

      <EditNameModal visible={editName} initial={profile?.fullName} onCancel={() => setEditName(false)} onSave={saveName} />

      <Modal transparent animationType="fade" visible={photoSheet} onRequestClose={() => setPhotoSheet(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPhotoSheet(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>Profile Photo</Text>
            <SheetOption icon="images-outline" label="Choose from Library" onPress={() => changePhoto(false)} />
            {Platform.OS !== "web" ? <SheetOption icon="camera-outline" label="Take a Photo" onPress={() => changePhoto(true)} /> : null}
            {photo ? <SheetOption icon="trash-outline" label="Remove Photo" danger onPress={removePhoto} /> : null}
            <SheetOption icon="close" label="Cancel" onPress={() => setPhotoSheet(false)} last />
          </Pressable>
        </Pressable>
      </Modal>

      <ConfirmModal
        visible={confirmLogout}
        title="Log out?"
        message="You'll need to sign in again to see your queue tickets."
        confirmLabel="Log out"
        cancelLabel="Stay"
        onCancel={() => setConfirmLogout(false)}
        onConfirm={() => { setConfirmLogout(false); logout(); }}
      />
    </View>
  );
}

function Row({ label, value, last, onEdit }) {
  return (
    <View style={[styles.row, !last && styles.rowLine]}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.rowRight}>
        <Text style={styles.rowValue}>{value || "—"}</Text>
        {onEdit ? (
          <Pressable onPress={onEdit} hitSlop={10} style={styles.editBtn} accessibilityLabel={`Edit ${label}`}>
            <Ionicons name="pencil" size={14} color={colors.primary} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

function SheetOption({ icon, label, onPress, danger, last }) {
  const color = danger ? colors.closed : colors.primaryDark;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.option, !last && styles.optionLine, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.optionText, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary, alignItems: "center", paddingBottom: spacing.lg,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  avatarWrap: { marginBottom: spacing.sm },
  avatar: {
    width: 80, height: 80, borderRadius: 40, backgroundColor: colors.gold, overflow: "hidden",
    alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: colors.goldLight,
  },
  avatarImg: { width: "100%", height: "100%" },
  avatarText: { fontSize: 28, fontWeight: "bold", color: colors.primaryDark },
  avatarBusy: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center" },
  camBadge: {
    position: "absolute", right: -2, bottom: -2, width: 28, height: 28, borderRadius: 14,
    backgroundColor: colors.goldLight, borderWidth: 2, borderColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
  name: { fontSize: 20, fontWeight: "bold", color: "#ffffff" },
  email: { fontSize: 13, color: colors.goldLight, marginTop: 2 },
  rolePill: {
    marginTop: spacing.sm, backgroundColor: colors.primaryDark, borderRadius: radius.pill,
    paddingHorizontal: spacing.md, paddingVertical: spacing.xs,
  },
  roleText: { fontSize: 12, fontWeight: "bold", color: colors.goldLight },
  body: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.lg * 2 },
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1,
    borderColor: colors.border, paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
  },
  section: { fontSize: 13, fontWeight: "bold", color: colors.primaryDark, textTransform: "uppercase", letterSpacing: 0.5, paddingVertical: spacing.sm },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: spacing.md, gap: spacing.md },
  rowLine: { borderBottomWidth: 1, borderBottomColor: colors.border },
  rowRight: { flexDirection: "row", alignItems: "center", gap: spacing.sm, flexShrink: 1 },
  editBtn: { width: 28, height: 28, borderRadius: 14, backgroundColor: colors.primaryLight, alignItems: "center", justifyContent: "center" },
  label: { fontSize: 13, color: colors.muted },
  value: { fontSize: 16, color: colors.text, marginTop: 2 },
  rowValue: { fontSize: 14, color: colors.text, fontWeight: "bold", flexShrink: 1, textAlign: "right" },
  actions: { gap: spacing.sm },
  footer: { textAlign: "center", color: colors.muted, fontSize: 12, marginTop: spacing.sm },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  sheet: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, width: "100%", maxWidth: 400 },
  sheetTitle: { fontSize: 18, fontWeight: "bold", color: colors.primaryDark, marginBottom: spacing.xs, paddingHorizontal: spacing.xs },
  option: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.md, paddingHorizontal: spacing.xs },
  optionLine: { borderBottomWidth: 1, borderBottomColor: colors.border },
  optionText: { fontSize: 15, fontWeight: "bold" },
});