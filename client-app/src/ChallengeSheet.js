// Bottom sheet: one day's entry → show its status, or let the client challenge it.
import { useEffect, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { C, STATUS, fmtDate, litres, money } from "./format";

/**
 * target = { date, entry? , challenge? }
 *   entry     — the dairy's entry being questioned (missing = "no milk written that day")
 *   challenge — the latest challenge already sent for it, if any
 */
export default function ChallengeSheet({ target, onClose, onSend }) {
  const [claimed, setClaimed] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setClaimed(""); setMessage(""); setError(""); setBusy(false); }, [target]);
  if (!target) return null;
  const { entry, challenge, date } = target;
  const open = challenge && challenge.status === "open";
  const st = challenge && STATUS[challenge.status];

  async function send() {
    setError("");
    if (claimed.trim() === "" && !message.trim()) return setError("Write how many litres you got, or what is wrong.");
    if (claimed.trim() !== "" && !(Number(claimed) >= 0)) return setError("Litres must be a number.");
    setBusy(true);
    try {
      await onSend({
        entry_id: entry ? entry.id : undefined,
        date,
        claimed_litres: claimed.trim() === "" ? null : Number(claimed),
        message: message.trim(),
      });
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={s.backdrop} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <View style={s.sheet}>
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={s.title}>{fmtDate(date)}</Text>
            <View style={s.box}>
              {entry ? (
                <>
                  <Row k="Milk" v={litres(entry.litres) + (entry.milk_category ? " · " + entry.milk_category : "")} />
                  <Row k="Rate" v={money(entry.price_per_litre) + " / L"} />
                  <Row k="Amount" v={money(entry.amount)} bold />
                </>
              ) : (
                <Text style={{ color: C.muted }}>No milk is written for this day.</Text>
              )}
            </View>

            {challenge ? (
              <View style={[s.status, { backgroundColor: st.bg }]}>
                <Text style={{ color: st.color, fontWeight: "700" }}>{st.text}</Text>
                <Text style={s.statusLine}>
                  You said: {challenge.claimed_litres != null ? litres(challenge.claimed_litres) : "—"}
                  {challenge.message ? " · " + challenge.message : ""}
                </Text>
                {challenge.corrected_litres != null && <Text style={s.statusLine}>Fixed to {litres(challenge.corrected_litres)}</Text>}
                {challenge.reply ? <Text style={s.statusLine}>Dairy: {challenge.reply}</Text> : null}
                {open && <Text style={s.statusLine}>The dairy will check it and answer here.</Text>}
              </View>
            ) : null}

            {!open && (
              <>
                <Text style={s.label}>{challenge ? "Still wrong? Challenge again" : "Is this wrong? Tell the dairy"}</Text>
                <TextInput
                  value={claimed}
                  onChangeText={(v) => { setClaimed(v); setError(""); }}
                  placeholder="Litres you actually got (e.g. 2)"
                  placeholderTextColor={C.muted}
                  keyboardType="decimal-pad"
                  style={s.input}
                />
                <TextInput
                  value={message}
                  onChangeText={(v) => { setMessage(v); setError(""); }}
                  placeholder="What is wrong? (optional)"
                  placeholderTextColor={C.muted}
                  multiline
                  maxLength={500}
                  style={[s.input, { minHeight: 70, textAlignVertical: "top", marginTop: 10 }]}
                />
                {error ? <Text style={s.error}>{error}</Text> : null}
                <Pressable style={[s.btn, busy && { opacity: 0.7 }]} onPress={send} disabled={busy}>
                  {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>⚠️  Challenge this entry</Text>}
                </Pressable>
              </>
            )}
            <Pressable onPress={onClose} style={s.close}><Text style={{ color: C.muted, fontWeight: "600" }}>Close</Text></Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Row({ k, v, bold }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 }}>
      <Text style={{ color: C.muted }}>{k}</Text>
      <Text style={{ color: C.text, fontWeight: bold ? "700" : "400" }}>{v}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(15,23,42,0.45)" },
  sheet: { backgroundColor: C.surface, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, paddingBottom: 28, maxHeight: "85%" },
  title: { fontSize: 20, fontWeight: "700", color: C.text, marginBottom: 12 },
  box: { backgroundColor: C.surface2, borderRadius: 12, padding: 12, borderWidth: 1, borderColor: C.border },
  status: { borderRadius: 12, padding: 12, marginTop: 12 },
  statusLine: { color: C.text, marginTop: 4 },
  label: { fontWeight: "600", color: C.text, marginTop: 18, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, color: C.text, backgroundColor: C.surface2 },
  btn: { marginTop: 14, backgroundColor: C.danger, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 15 },
  error: { color: C.danger, marginTop: 10 },
  close: { alignItems: "center", paddingVertical: 14, marginTop: 4 },
});
