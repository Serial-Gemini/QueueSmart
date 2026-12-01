import { View, Text, SectionList, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ActiveTicketCard from "../components/ActiveTicketCard";
import PrimaryButton from "../components/PrimaryButton";
import Notice from "../components/Notice";
import { useTicket } from "../context/TicketContext";
import { colors, spacing } from "../theme";

// Closest to being served first: serving -> fewest people ahead
const byUrgency = (a, b) =>
  (a.status === "serving" ? -1 : 0) - (b.status === "serving" ? -1 : 0) || a.ahead - b.ahead;

export default function MyTicketsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { items = [], dismiss, error } = useTicket() || {};

  const active = items.filter((i) => !i.isFinal).sort(byUrgency);
  const finished = items.filter((i) => i.isFinal);

  const sections = [
    { key: "active", title: "In Line", data: active },
    { key: "finished", title: "Finished", data: finished },
  ].filter((s) => s.data.length);

  const open = (it) => navigation.navigate("Ticket", { officeId: it.officeId, ticketId: it.id });

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.md }]}>
        <Text style={styles.title}>My Tickets</Text>
        <Text style={styles.subtitle}>
          {active.length
            ? `You're in ${active.length} queue${active.length > 1 ? "s" : ""} right now.`
            : "Your queue numbers will show up here."}
        </Text>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(it) => it.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.list}
        ListHeaderComponent={error ? <Notice>{`Couldn't load tickets: ${error}`}</Notice> : null}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionRow}>
            <Text style={styles.sectionTitle}>{section.title} ({section.data.length})</Text>
            {section.key === "finished" ? (
              <Text style={styles.clear} onPress={() => finished.forEach((f) => dismiss(f.id))}>Clear all</Text>
            ) : null}
          </View>
        )}
        renderItem={({ item }) => <ActiveTicketCard item={item} onPress={() => open(item)} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No tickets yet</Text>
            <Text style={styles.emptyText}>Scan an office's QR code or pick an office to get a queue number.</Text>
            <PrimaryButton title="Browse Offices" icon="business-outline" onPress={() => navigation.navigate("Offices")} />
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingBottom: spacing.lg,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  title: { fontSize: 26, fontWeight: "bold", color: "#ffffff" },
  subtitle: { fontSize: 14, color: "#d7eadf", marginTop: 2 },
  list: { padding: spacing.md, paddingBottom: spacing.lg * 2, flexGrow: 1 },
  sectionRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.sm, marginTop: spacing.xs },
  sectionTitle: { fontSize: 13, fontWeight: "bold", color: colors.primaryDark, textTransform: "uppercase", letterSpacing: 0.5 },
  clear: { fontSize: 13, fontWeight: "bold", color: colors.primary },
  empty: { alignItems: "center", gap: spacing.sm, marginTop: spacing.lg * 2, paddingHorizontal: spacing.md },
  emptyTitle: { fontSize: 18, fontWeight: "bold", color: colors.primaryDark },
  emptyText: { fontSize: 14, color: colors.muted, textAlign: "center", marginBottom: spacing.sm },
});