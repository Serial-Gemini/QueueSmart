import { ScrollView, Pressable, Text, StyleSheet } from "react-native";
import { useAuth } from "../context/AuthContext";
import useOffices from "../hooks/useOffices";
import { colors, spacing } from "../theme";

export default function OfficePicker() {
  const { adminOffices, activeOfficeId, setActiveOffice } = useAuth();
  const { offices } = useOffices();
  if (adminOffices.length < 2) return null;
  const label = (id) => offices.find((o) => o.id === id)?.prefix || id;

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} style={styles.wrap}>
      {adminOffices.map((id) => {
        const on = id === activeOfficeId;
        return (
          <Pressable key={id} onPress={() => setActiveOffice(id)} style={[styles.chip, on && styles.chipOn]}>
            <Text style={[styles.text, on && styles.textOn]}>{label(id)}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing.sm },
  row: { gap: spacing.sm },
  chip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: colors.goldLight },
  chipOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  text: { color: colors.goldLight, fontWeight: "bold", fontSize: 13 },
  textOn: { color: colors.primaryDark },
});