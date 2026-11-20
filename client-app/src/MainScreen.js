// After login: Milk (month by month), Payments, Challenges.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, Platform, Pressable, RefreshControl, StyleSheet, Text, View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { api, LoggedOut } from "./api";
import ChallengeSheet from "./ChallengeSheet";
import { C, STATUS, dayLabel, fmtDate, litres, money, monthLabel, setCurrency, shiftMonth } from "./format";

export default function MainScreen({ login, onLogout }) {
  const [tab, setTab] = useState("milk");
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const token = login.token;

  // any call that says "log in again" (house no / society changed on the desktop) → back to start
  const guard = useCallback(async (p) => {
    try { return await p; } catch (e) {
      if (e instanceof LoggedOut) { onLogout(); return null; }
      throw e;
    }
  }, [onLogout]);

  const loadSummary = useCallback(async () => {
    try {
      const s = await guard(api.summary(token));
      if (s) { setCurrency(s.shop.currency); setSummary(s); setError(""); }
    } catch (e) { setError(e.message); }
  }, [token, guard]);

  useEffect(() => { loadSummary(); }, [loadSummary]);

  function forgot() {
    const go = () => onLogout();
    if (Platform.OS === "web") { if (window.confirm("Log out? You will enter your house number again.")) go(); return; }
    Alert.alert("Forgot / not me", "Log out? You will enter your house number and society again.", [
      { text: "Cancel", style: "cancel" },
      { text: "Log out", style: "destructive", onPress: go },
    ]);
  }

  if (!summary) {
    return (
      <SafeAreaView style={[s.fill, s.center]}>
        {error ? (
          <>
            <Text style={{ color: C.danger, textAlign: "center", marginHorizontal: 24 }}>{error}</Text>
            <Pressable style={s.retry} onPress={loadSummary}><Text style={{ color: "#fff", fontWeight: "700" }}>Try again</Text></Pressable>
            <Pressable onPress={forgot} style={{ marginTop: 16 }}><Text style={{ color: C.muted }}>Forgot / not me</Text></Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={{ color: C.muted, marginTop: 12, textAlign: "center", marginHorizontal: 24 }}>Loading… the first open of the day can take up to a minute.</Text>
          </>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={s.fill} edges={["top", "bottom"]}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.hName} numberOfLines={1}>{summary.client.name}</Text>
          <Text style={s.hSub}>House {summary.client.house_no} · {summary.client.society}</Text>
        </View>
        <Pressable onPress={forgot} hitSlop={10}><Text style={s.hLink}>Forgot / not me</Text></Pressable>
      </View>
      <View style={s.balance}>
        <Text style={s.balLabel}>{summary.balance > 0 ? "Total to pay" : summary.balance < 0 ? "Advance with dairy" : "All paid"}</Text>
        <Text style={s.balValue}>{money(Math.abs(summary.balance))}</Text>
        {summary.last_payment && <Text style={s.balSub}>Last payment {money(summary.last_payment.amount)} on {fmtDate(summary.last_payment.date)}</Text>}
      </View>

      <View style={s.fill}>
        {tab === "milk" && <MilkTab token={token} guard={guard} today={summary.today} onChanged={loadSummary} />}
        {tab === "pay" && <PaymentsTab token={token} guard={guard} shop={summary.shop} />}
        {tab === "chal" && <ChallengesTab token={token} guard={guard} />}
      </View>

      <View style={s.tabs}>
        <Tab on={tab === "milk"} icon="🥛" label="Milk" onPress={() => setTab("milk")} />
        <Tab on={tab === "pay"} icon="💵" label="Payments" onPress={() => setTab("pay")} />
        <Tab on={tab === "chal"} icon="⚠️" label={"Challenges" + (summary.open_challenges ? ` (${summary.open_challenges})` : "")} onPress={() => setTab("chal")} />
      </View>
    </SafeAreaView>
  );
}

function Tab({ on, icon, label, onPress }) {
  return (
    <Pressable style={s.tab} onPress={onPress}>
      <Text style={{ fontSize: 20, opacity: on ? 1 : 0.55 }}>{icon}</Text>
      <Text style={[s.tabText, on && { color: C.primary, fontWeight: "700" }]}>{label}</Text>
    </Pressable>
  );
}

function Chip({ status }) {
  const st = STATUS[status];
  if (!st) return null;
  return <Text style={[s.chip, { color: st.color, backgroundColor: st.bg }]}>{st.text}</Text>;
}

/* ---------- Milk: one month at a time ---------- */
function MilkTab({ token, guard, today, onChanged }) {
  const thisMonth = today.slice(0, 7);
  const [ym, setYm] = useState(thisMonth);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [target, setTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await guard(api.month(token, ym));
      if (d) { setData(d); setError(""); }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token, ym, guard]);

  useEffect(() => { setData(null); load(); }, [load]);

  async function sendChallenge(body) {
    await guard(api.challenge(token, body));
    setTarget(null);
    await load();
    onChanged();
  }

  return (
    <View style={s.fill}>
      <View style={s.monthBar}>
        <Pressable style={s.arrow} onPress={() => setYm(shiftMonth(ym, -1))} hitSlop={8}><Text style={s.arrowText}>‹</Text></Pressable>
        <Text style={s.monthText}>{monthLabel(ym)}</Text>
        <Pressable style={[s.arrow, ym >= thisMonth && { opacity: 0.25 }]} disabled={ym >= thisMonth} onPress={() => setYm(shiftMonth(ym, 1))} hitSlop={8}><Text style={s.arrowText}>›</Text></Pressable>
      </View>

      {data && (
        <View style={s.stats}>
          <Stat k="Milk" v={litres(data.litres)} />
          <Stat k="Bill" v={money(data.billed)} />
          <Stat k="Paid" v={money(data.paid)} />
          <Stat k="Month end" v={money(data.closing_balance)} />
        </View>
      )}
      {error ? <Text style={s.err}>{error}</Text> : null}

      <FlatList
        data={data ? data.days : []}
        keyExtractor={(d) => d.date}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} colors={[C.primary]} />}
        contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
        ListEmptyComponent={!loading && data ? <Text style={s.empty}>No milk this month.</Text> : null}
        renderItem={({ item: d }) => (
          <View style={[s.day, !d.entries.length && { opacity: 0.75 }]}>
            <Text style={s.dayDate}>{dayLabel(d.date)}</Text>
            <View style={{ flex: 1 }}>
              {d.entries.length ? d.entries.map((e) => (
                <Pressable key={e.id} style={s.entry} onPress={() => setTarget({ date: d.date, entry: e, challenge: e.challenge })}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.entryL}>{litres(e.litres)} <Text style={s.cat}>{e.milk_category}</Text></Text>
                    {e.challenge && <Chip status={e.challenge.status} />}
                  </View>
                  <Text style={s.entryAmt}>{money(e.amount)}</Text>
                </Pressable>
              )) : (
                <Pressable style={s.entry} onPress={() => setTarget({ date: d.date, entry: null, challenge: d.challenge })}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: C.muted }}>No milk</Text>
                    {d.challenge && <Chip status={d.challenge.status} />}
                  </View>
                </Pressable>
              )}
            </View>
          </View>
        )}
        ListFooterComponent={data && data.payments.length ? (
          <View style={{ marginTop: 8 }}>
            <Text style={s.section}>Payments this month</Text>
            {data.payments.map((p) => <PaymentRow key={p.id} p={p} />)}
          </View>
        ) : null}
      />
      <Text style={s.tip}>Tap a day to see it or challenge a wrong entry.</Text>
      <ChallengeSheet target={target} onClose={() => setTarget(null)} onSend={sendChallenge} />
    </View>
  );
}

function Stat({ k, v }) {
  return (
    <View style={s.stat}>
      <Text style={s.statK}>{k}</Text>
      <Text style={s.statV} numberOfLines={1} adjustsFontSizeToFit>{v}</Text>
    </View>
  );
}

function PaymentRow({ p }) {
  return (
    <View style={s.payRow}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: C.text, fontWeight: "600" }}>{fmtDate(p.date)}</Text>
        <Text style={{ color: C.muted, fontSize: 12 }}>{[p.method, p.note].filter(Boolean).join(" · ") || "Payment"}</Text>
      </View>
      <Text style={{ color: C.primary, fontWeight: "700", fontSize: 16, marginLeft: 12 }}>{money(p.amount)}</Text>
    </View>
  );
}

/* ---------- Payments ---------- */
function PaymentsTab({ token, guard, shop }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await guard(api.payments(token));
      if (d) { setData(d); setError(""); }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token, guard]);
  useEffect(() => { load(); }, [load]);

  const payTo = [
    shop.bank_name && `Bank: ${shop.bank_name}`,
    shop.account_title && `Title: ${shop.account_title}`,
    shop.account_no && `Account: ${shop.account_no}`,
    shop.wallet && `Easypaisa / JazzCash: ${shop.wallet}`,
    shop.note,
  ].filter(Boolean);

  return (
    <FlatList
      data={data ? data.payments : []}
      keyExtractor={(p) => String(p.id)}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} colors={[C.primary]} />}
      contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
      ListHeaderComponent={
        <View>
          {error ? <Text style={s.err}>{error}</Text> : null}
          {data && (
            <View style={s.totalPaid}>
              <Text style={{ color: C.muted }}>Total you have paid us</Text>
              <Text style={{ fontSize: 26, fontWeight: "800", color: C.primary }}>{money(data.total)}</Text>
            </View>
          )}
          {payTo.length > 0 && (
            <View style={s.payTo}>
              <Text style={{ fontWeight: "700", marginBottom: 4, color: C.text }}>Send payment to</Text>
              {payTo.map((l) => <Text key={l} style={{ color: C.text }}>{l}</Text>)}
              {shop.phone ? <Text style={{ color: C.muted, marginTop: 4 }}>Dairy phone: {shop.phone}</Text> : null}
            </View>
          )}
          <Text style={s.section}>All payments</Text>
        </View>
      }
      ListEmptyComponent={!loading && data ? <Text style={s.empty}>No payments yet.</Text> : null}
      renderItem={({ item }) => <PaymentRow p={item} />}
    />
  );
}

/* ---------- Challenges ---------- */
function ChallengesTab({ token, guard }) {
  const [rows, setRows] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const d = await guard(api.challenges(token));
      if (d) { setRows(d); setError(""); }
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [token, guard]);
  useEffect(() => { load(); }, [load]);

  return (
    <FlatList
      data={rows || []}
      keyExtractor={(c) => String(c.id)}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} colors={[C.primary]} />}
      contentContainerStyle={{ padding: 12, paddingBottom: 24 }}
      ListHeaderComponent={error ? <Text style={s.err}>{error}</Text> : null}
      ListEmptyComponent={!loading && rows ? <Text style={s.empty}>You have not challenged any entry. To challenge one, open the Milk tab and tap the day.</Text> : null}
      renderItem={({ item: c }) => (
        <View style={s.chal}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={{ fontWeight: "700", color: C.text }}>{fmtDate(c.date)}</Text>
            <Chip status={c.status} />
          </View>
          <Text style={s.chalLine}>Our entry: {c.entry_litres > 0 ? litres(c.entry_litres) + " · " + money(c.entry_amount) : "no milk written"}</Text>
          <Text style={s.chalLine}>You said: {c.claimed_litres != null ? litres(c.claimed_litres) : "—"}{c.message ? " · " + c.message : ""}</Text>
          {c.corrected_litres != null && <Text style={s.chalLine}>Fixed to {litres(c.corrected_litres)}</Text>}
          {c.reply ? <Text style={[s.chalLine, { fontStyle: "italic" }]}>Dairy: {c.reply}</Text> : null}
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.bg },
  center: { alignItems: "center", justifyContent: "center" },
  retry: { marginTop: 16, backgroundColor: C.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 10 },
  header: { flexDirection: "row", alignItems: "center", backgroundColor: C.brand, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8 },
  hName: { color: "#fff", fontSize: 18, fontWeight: "700" },
  hSub: { color: "#bbf7d0", marginTop: 2 },
  hLink: { color: "#bbf7d0", fontSize: 12.5, textDecorationLine: "underline" },
  balance: { backgroundColor: C.brand, paddingHorizontal: 16, paddingBottom: 16 },
  balLabel: { color: "#86efac", fontSize: 13 },
  balValue: { color: "#fff", fontSize: 30, fontWeight: "800" },
  balSub: { color: "#bbf7d0", fontSize: 12.5, marginTop: 2 },
  monthBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: C.surface, paddingHorizontal: 8, paddingVertical: 6, borderBottomWidth: 1, borderColor: C.border },
  arrow: { paddingHorizontal: 16, paddingVertical: 4 },
  arrowText: { fontSize: 28, color: C.primary, fontWeight: "700" },
  monthText: { fontSize: 17, fontWeight: "700", color: C.text },
  stats: { flexDirection: "row", gap: 8, paddingHorizontal: 12, paddingTop: 12 },
  stat: { flex: 1, backgroundColor: C.surface, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: C.border },
  statK: { color: C.muted, fontSize: 11.5 },
  statV: { color: C.text, fontWeight: "700", fontSize: 14, marginTop: 2 },
  day: { flexDirection: "row", backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, marginBottom: 8, padding: 4 },
  dayDate: { width: 62, paddingTop: 10, paddingLeft: 8, fontWeight: "700", color: C.text },
  entry: { flexDirection: "row", alignItems: "center", paddingVertical: 8, paddingHorizontal: 8 },
  entryL: { fontSize: 16, color: C.text, fontWeight: "600" },
  cat: { fontSize: 12, color: C.muted, fontWeight: "400" },
  entryAmt: { fontSize: 15, fontWeight: "700", color: C.text },
  chip: { alignSelf: "flex-start", marginTop: 4, fontSize: 11.5, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  section: { fontWeight: "700", color: C.text, marginTop: 8, marginBottom: 8, marginLeft: 4 },
  payRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 8 },
  totalPaid: { backgroundColor: C.primarySoft, borderRadius: 14, padding: 14, marginBottom: 12 },
  payTo: { backgroundColor: C.surface, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: C.border, marginBottom: 8 },
  chal: { backgroundColor: C.surface, borderRadius: 12, borderWidth: 1, borderColor: C.border, padding: 12, marginBottom: 8 },
  chalLine: { color: C.text, marginTop: 4 },
  tabs: { flexDirection: "row", backgroundColor: C.surface, borderTopWidth: 1, borderColor: C.border },
  tab: { flex: 1, alignItems: "center", paddingVertical: 8 },
  tabText: { fontSize: 12, color: C.muted, marginTop: 2 },
  empty: { textAlign: "center", color: C.muted, marginTop: 30, marginHorizontal: 24 },
  err: { color: C.danger, margin: 12 },
  tip: { textAlign: "center", color: C.muted, fontSize: 12, paddingVertical: 4 },
});
