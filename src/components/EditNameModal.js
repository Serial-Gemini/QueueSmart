import { useEffect, useState } from "react";
import { Modal, View, Text, TextInput, Pressable, ActivityIndicator, StyleSheet } from "react-native";
import Notice from "./Notice";
import { colors, radius, spacing } from "../theme";

export default function EditNameModal({ visible, initial, onCancel, onSave }) {
  const [value, setValue] = useState(initial || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (visible) { setValue(initial || ""); setError(""); }
  }, [visible, initial]);

  const save = async () => {
    setSaving(true);
    setError("");
    try { await onSave(value); }
    catch (e) { setError(e.message || "Couldn't save your name."); }
    finally { setSaving(false); }
  };

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.box}>
          <Text style={styles.title}>Edit Full Name</Text>
          <Text style={styles.message}>This is the name the office sees when you join a queue.</Text>
          <Notice>{error}</Notice>
          <TextInput
            value={value}
            onChangeText={setValue}
            placeholder="Full name"
            placeholderTextColor={colors.muted}
            autoCapitalize="words"
            autoFocus
            maxLength={80}
            style={styles.input}
            onSubmitEditing={save}
          />
          <View style={styles.row}>
            <Pressable style={[styles.btn, styles.cancel]} onPress={onCancel} disabled={saving}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable style={[styles.btn, styles.confirm, saving && { opacity: 0.6 }]} onPress={save} disabled={saving}>
              {saving ? <ActivityIndicator color="#ffffff" /> : <Text style={styles.confirmText}>Save</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  box: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.lg, width: "100%", maxWidth: 400 },
  title: { fontSize: 18, fontWeight: "bold", color: colors.primaryDark },
  message: { fontSize: 13, color: colors.muted, marginTop: spacing.xs, marginBottom: spacing.md },
  input: {
    borderWidth: 1.5, borderColor: colors.border, borderRadius: radius.md, padding: spacing.md,
    fontSize: 16, color: colors.text, marginBottom: spacing.lg, backgroundColor: colors.background,
  },
  row: { flexDirection: "row", gap: spacing.sm },
  btn: { flex: 1, padding: spacing.md, borderRadius: radius.md, alignItems: "center", justifyContent: "center", minHeight: 48 },
  cancel: { borderWidth: 1.5, borderColor: colors.primary },
  cancelText: { color: colors.primary, fontWeight: "bold" },
  confirm: { backgroundColor: colors.primary },
  confirmText: { color: "#ffffff", fontWeight: "bold" },
});