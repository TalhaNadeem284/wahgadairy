// First (and only) login screen: house no + society. Shown again only after "Forgot / not me".
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from "react-native";
import { api } from "./api";
import { C } from "./format";

// Used until the server answers (it may be waking up).
const FALLBACK_SOCIETIES = ["AWT", "Dream Garden", "Tricon", "Engineering Town", "Model Town", "Other"];

export default function StartScreen({ onLoggedIn }) {
  const [house, setHouse] = useState("");
  const [society, setSociety] = useState("");
  const [societies, setSocieties] = useState(FALLBACK_SOCIETIES);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState("");
  const [choices, setChoices] = useState(null);
  const [owner, setOwner] = useState(false); // "Dairy owner?" → farm password instead of house no
  const [password, setPassword] = useState("");
  const slowTimer = useRef(null);

  useEffect(() => {
    // also wakes the sleeping server up while the client is typing
    api.societies().then((s) => Array.isArray(s) && s.length && setSocieties(s)).catch(() => {});
  }, []);

  async function ownerSubmit() {
    setError("");
    if (!password) return setError("Enter the farm password.");
    setBusy(true);
    slowTimer.current = setTimeout(() => setSlow(true), 4000);
    try {
      const r = await api.ownerLogin(password);
      await onLoggedIn({ token: r.token, owner: true });
    } catch (e) {
      setError(e.message);
    } finally {
      clearTimeout(slowTimer.current);
      setSlow(false);
      setBusy(false);
    }
  }

  async function submit(clientId) {
    setError("");
    if (!house.trim()) return setError("Enter your house number.");
    if (!society) return setError("Pick your society.");
    setBusy(true);
    slowTimer.current = setTimeout(() => setSlow(true), 4000);
    try {
      const r = await api.login(house.trim(), society, clientId);
      if (r.choices) { setChoices(r.choices); return; }
      await onLoggedIn({ token: r.token, house_no: house.trim(), society });
    } catch (e) {
      setError(e.message);
    } finally {
      clearTimeout(slowTimer.current);
      setSlow(false);
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: C.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.wrap} keyboardShouldPersistTaps="handled">
        <View style={s.logo}><Text style={{ fontSize: 40 }}>🥛</Text></View>
        <Text style={s.title}>Wahga Dairy Farm</Text>
        <Text style={s.sub}>See your daily milk, bill and payments</Text>

        <View style={s.card}>
          {owner ? (
            <>
              <Text style={s.label}>Farm password</Text>
              <TextInput
                value={password}
                onChangeText={(v) => { setPassword(v); setError(""); }}
                placeholder="Same password as the desktop app"
                placeholderTextColor={C.muted}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                style={s.input}
                onSubmitEditing={ownerSubmit}
              />
            </>
          ) : choices ? (
            <>
              <Text style={s.label}>Which one are you?</Text>
              {choices.map((c) => (
                <Pressable key={c.id} style={s.choice} onPress={() => submit(c.id)} disabled={busy}>
                  <Text style={s.choiceText}>{c.name}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => setChoices(null)} style={{ marginTop: 8 }}>
                <Text style={s.link}>‹ Back</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Text style={s.label}>House number</Text>
              <TextInput
                value={house}
                onChangeText={(v) => { setHouse(v); setError(""); }}
                placeholder="e.g. 17 K"
                placeholderTextColor={C.muted}
                autoCapitalize="characters"
                autoCorrect={false}
                style={s.input}
                returnKeyType="done"
              />
              <Text style={[s.label, { marginTop: 16 }]}>Society</Text>
              <View style={s.chips}>
                {societies.map((name) => (
                  <Pressable key={name} onPress={() => { setSociety(name); setError(""); }} style={[s.chip, society === name && s.chipOn]}>
                    <Text style={[s.chipText, society === name && s.chipTextOn]}>{name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}

          {error ? <Text style={s.error}>{error}</Text> : null}

          {!choices && (
            <Pressable style={[s.btn, busy && { opacity: 0.7 }]} onPress={() => (owner ? ownerSubmit() : submit())} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>Continue</Text>}
            </Pressable>
          )}
          {slow && <Text style={s.hint}>Waking up the dairy server… this can take up to a minute the first time.</Text>}
        </View>
        <Text style={s.foot}>Your details are saved on this phone. You only do this once.</Text>
        <Pressable onPress={() => { setOwner(!owner); setChoices(null); setError(""); }} style={{ marginTop: 14, alignSelf: "center" }} hitSlop={10}>
          <Text style={s.link}>{owner ? "‹ I am a client" : "Dairy owner? Check home milk"}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  wrap: { padding: 20, paddingTop: 72, flexGrow: 1 },
  logo: { alignSelf: "center", width: 76, height: 76, borderRadius: 20, backgroundColor: C.primarySoft, alignItems: "center", justifyContent: "center" },
  title: { textAlign: "center", fontSize: 24, fontWeight: "700", color: C.brand, marginTop: 14 },
  sub: { textAlign: "center", color: C.muted, marginTop: 4, marginBottom: 24 },
  card: { backgroundColor: C.surface, borderRadius: 16, padding: 18, borderWidth: 1, borderColor: C.border },
  label: { fontWeight: "600", color: C.text, marginBottom: 8 },
  input: { borderWidth: 1, borderColor: C.border, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 18, color: C.text, backgroundColor: C.surface2 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface2 },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { color: C.text },
  chipTextOn: { color: "#fff", fontWeight: "600" },
  choice: { padding: 14, borderRadius: 10, borderWidth: 1, borderColor: C.border, marginBottom: 8, backgroundColor: C.surface2 },
  choiceText: { fontSize: 16, color: C.text },
  btn: { marginTop: 20, backgroundColor: C.primary, borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  error: { color: C.danger, marginTop: 14 },
  hint: { color: C.muted, marginTop: 12, textAlign: "center", fontSize: 13 },
  link: { color: C.primary, fontWeight: "600" },
  foot: { textAlign: "center", color: C.muted, fontSize: 12, marginTop: 18 },
});
