import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { clearLogin, loadLogin, saveLogin } from "./src/api";
import { C } from "./src/format";
import HomeMilkScreen from "./src/HomeMilkScreen";
import MainScreen from "./src/MainScreen";
import StartScreen from "./src/StartScreen";

export default function App() {
  const [login, setLogin] = useState(undefined); // undefined = still reading the phone, null = not logged in

  useEffect(() => { loadLogin().then(setLogin); }, []);

  const onLoggedIn = useCallback(async (l) => { await saveLogin(l); setLogin(l); }, []);
  const onLogout = useCallback(async () => { await clearLogin(); setLogin(null); }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={login ? "light" : "dark"} />
      {login === undefined ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: C.bg }}>
          <ActivityIndicator color={C.primary} />
        </View>
      ) : login && login.owner ? (
        <HomeMilkScreen login={login} onLogout={onLogout} />
      ) : login ? (
        <MainScreen login={login} onLogout={onLogout} />
      ) : (
        <StartScreen onLoggedIn={onLoggedIn} />
      )}
    </SafeAreaProvider>
  );
}
