// Dairy owner view: milk used at home (GHAR) and given as samples, one month at a time.
import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, LoggedOut } from "./api";
import { C, dayLabel, litres, monthLabel, shiftMonth } from "./format";

export default function HomeMilkScreen({ login, onLogout }) {
  const thisMonth = new Date().toLocaleDateString("en-CA").slice(0, 7);
  const [ym, setYm] = useState(thisMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api.homeMonth(login.token, ym));
      setError("");
    } catch (e) {
      if (e instanceof LoggedOut) { onLogout(); return; }
      setError(e.message);
    } finally { setLoading(false); }
  }, [login.token, ym, onLogout]);

  useEffect(() => { setData(null); load(); }, [load]);

  function logout() {
    if (Platform.OS === "web") { if (window.confirm("Log out?")) onLogout(); return; }
    Alert.alert("Log out", "Leave the home milk view?", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: onLogout },
    ]);
  }

  return (
    <SafeAreaView style={s.fill} edges={["top", "bottom"]}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.hName}>🏠 Home milk</Text>
          <Text style={s.hSub}>Wahga Dairy Farm · owner</Text>
        </View>
        <Pressable onPress={logout} hitSlop={10}><Text style={s.hLink}>Log out</Text></Pressable>
      </View>

      <View style={s.monthBar}>
        <Pressable style={s.arrow} onPress={() => setYm(shiftMonth(ym, -1))} hitSlop={8}><Text style={s.arrowText}>‹</Text></Pressable>
        <Text style={s.monthText}>{monthLabel(ym)}</Text>
        <Pressable style={[s.arrow, ym >= thisMonth && { opacity: 0.25 }]} disabled={ym >= thisMonth} onPress={() => setYm(shiftMonth(ym, 1))} hitSlop={8}><Text style={s.arrowText}>›</Text></Pressable>
      </View>

      {data && (
        <View style={s.stats}>
          <View style={s.stat}><Text style={s.statK}>Home (GHAR)</Text><Text style={s.statV}>{litres(data.home)}</Text></View>
          <View style={s.stat}><Text style={s.statK}>Sample</Text><Text style={s.statV}>{litres(data.sample)}</Text></View>
          <View style={s.stat}><Text style={s.statK}>Total</Text><Text style={s.statV}>{litres(data.home + data.sample)}</Text></View>
        </View>
      )}
      {error ? <Text style={s.err}>{error}</Text> : null}

      <FlatList
        data={data ? data.days : []}
        keyExtractor={(d) => d.date}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} colors={[C.primary]} />}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ListEmptyComponent={!loading && data ? <Text style={s.empty}>No home milk written this month.</Text> : null}
        renderItem={({ item: d }) => (
          <View style={s.day}>
            <Text style={s.dayDate}>{dayLabel(d.date)}</Text>
            <View style={{ flex: 1, flexDirection: "row", gap: 16 }}>
              {d.home > 0 && <Text style={s.val}>🏠 {litres(d.home)}</Text>}
              {d.sample > 0 && <Text style={[s.val, { color: C.muted }]}>🧪 {litres(d.sample)} sample</Text>}
            </View>
          </View>
        )}
      />
      <Text style={s.tip}>Home and sample milk are written on the desktop app.</Text>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: "row", alignItems: "center", backgroundColor: C.brand, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  hName: { color: "#fff", fontSize: 20, fontWeight: "700" },
  hSub: { color: "#bbf7d0", marginTop: 2 },
  hLink: { color: "#bbf7d0", fontSize: 13, textDecorationLine: "underline" },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.surface, paddingHorizontal: 8, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.border },
  arrow: { paddingHorizontal: 16, paddingVertical: 4 },
  arrowText: { fontSize: 28, color: C.primary, fontWeight: "700" },
  monthText: { fontSize: 17, fontWeight: "700", color: C.text },
  stats: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  stat: { flex: 1, backgroundColor: C.surface, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.border },
  statK: { color: C.muted, fontSize: 11.5 },
  statV: { color: C.text, fontWeight: "700", fontSize: 16, marginTop: 2 },
  day: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, marginBottom: 8, padding: 12 },
  dayDate: { width: 70, fontWeight: "700", color: C.text },
  val: { fontSize: 16, color: C.text, fontWeight: "600" },
  empty: { textAlign: "center", color: C.muted, marginTop: 30 },
  err: { color: C.danger, margin: 12 },
  tip: { textAlign: "center", color: C.muted, fontSize: 12, paddingVertical: 4 },
});
