import { useState } from "react";
import { View, Text, ScrollView, ActivityIndicator, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import QRCode from "react-native-qrcode-svg";
import PrimaryButton from "../components/PrimaryButton";
import Notice from "../components/Notice";
import ConfirmModal from "../components/ConfirmModal";
import OfficePicker from "../components/OfficePicker";
import useAdminQueue from "../hooks/useAdminQueue";
import { useAuth } from "../context/AuthContext";
import { buildQr, setQrActive, regenerateQr } from "../services/queueService";
import { colors, radius, spacing } from "../theme";

export default function AdminQrScreen() {
  const insets = useSafeAreaInsets();
  const { profile, activeOfficeId } = useAuth();
  const { office, loading, error } = useAdminQueue(activeOfficeId);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [confirmRegen, setConfirmRegen] = useState(false);

  const value = office?.qrToken ? buildQr(office.id, office.qrToken) : null;

  const run = async (fn) => {
    setMsg("");
    setBusy(true);
    try { await fn(); } catch (e) { setMsg(e.message || "That action failed."); }
    finally { setBusy(false); }
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.hello}>QR Code</Text>
        <Text style={styles.title}>{office?.name || "Queue QR"}</Text>
        <OfficePicker />
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginTop: spacing.lg }} />
      ) : !office ? (
        <View style={styles.content}><Notice>{error || "Office not found."}</Notice></View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <Notice>{msg || error}</Notice>

          <View style={styles.qrCard}>
            {value && office.qrActive ? (
              <QRCode value={value} size={220} />
            ) : (
              <View style={styles.off}>
                <Text style={styles.offText}>
                  {value ? "This QR code is deactivated. Students who scan it will be turned away." : "No QR code yet. Tap Regenerate to create one."}
                </Text>
              </View>
            )}
            <Text style={[styles.pill, office.qrActive ? styles.pillOn : styles.pillOff]}>
              {office.qrActive ? "ACTIVE" : "INACTIVE"}
            </Text>
            <Text style={styles.caption}>Students scan this to get a queue number. It never contains a number itself.</Text>
            <Text style={styles.caption}>
              This code refreshes automatically each time a student joins, so a photo of it can't be reused. Keep it on screen at the counter.
            </Text>
          </View>

          <PrimaryButton title={office.qrActive ? "Deactivate QR" : "Activate QR"} icon={office.qrActive ? "close-circle-outline" : "checkmark-circle-outline"}
            variant={office.qrActive ? "outline" : "solid"} disabled={busy || !value}
            onPress={() => run(() => setQrActive(office.id, !office.qrActive))} />
          <PrimaryButton title="Regenerate QR" icon="refresh" variant="outline" disabled={busy} style={{ marginTop: spacing.sm }}
            onPress={() => setConfirmRegen(true)} />
          <Text style={styles.hint}>Auto-refresh runs while the admin app is open.</Text>
        </ScrollView>
      )}

      <ConfirmModal
        visible={confirmRegen}
        title="Regenerate QR code?"
        message="A new code is created and the old one stops working immediately."
        confirmLabel="Regenerate"
        onCancel={() => setConfirmRegen(false)}
        onConfirm={() => { setConfirmRegen(false); run(() => regenerateQr(office.id)); }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingBottom: spacing.lg, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  hello: { fontSize: 13, color: colors.goldLight },
  title: { fontSize: 24, fontWeight: "bold", color: "#ffffff" },
  content: { padding: spacing.md, paddingBottom: spacing.lg * 2 },
  qrCard: { backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.border, padding: spacing.lg, alignItems: "center", marginBottom: spacing.md },
  off: { width: 220, height: 220, alignItems: "center", justifyContent: "center", backgroundColor: colors.background, borderRadius: radius.md, padding: spacing.md },
  offText: { color: colors.muted, textAlign: "center", fontSize: 13 },
  pill: { marginTop: spacing.md, paddingHorizontal: 12, paddingVertical: 4, borderRadius: radius.pill, fontSize: 12, fontWeight: "bold", color: "#ffffff", overflow: "hidden" },
  pillOn: { backgroundColor: colors.open },
  pillOff: { backgroundColor: colors.paused },
  caption: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: spacing.sm },
  hint: { fontSize: 12, color: colors.muted, textAlign: "center", marginTop: spacing.md },
});