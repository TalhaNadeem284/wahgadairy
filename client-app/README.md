# Wahga Dairy — client app (Expo)

The app the dairy's clients install on their phones:

- **First open:** the client enters their **house no** and picks their **society**. The phone remembers this and never shows the screen again, unless the client taps **Forgot / not me** or the dairy changes that client's house no or society on the desktop.
- **Milk:** one month at a time (‹ › to change month), every day with its litres and amount. The month totals show milk, bill, paid and the balance at month end.
- **Challenge:** tap a day to say the entry is wrong (the litres the client really got, plus an optional note). This works on days with no entry too.
- **Payments:** everything the client has paid, the total, and the dairy's bank / wallet details from desktop Settings.
- **Challenges:** each challenge with its answer (Checking, Fixed — our mistake, or Entry was correct) and the dairy's reply.

The app talks to the online server (`server/index.js`, routes under `/client/*`).
Clients never get the shared desktop password. A login only opens that one client's own data.

## Desktop side
- **Client Challenges** (sidebar) has a red count badge. A Windows notification appears when a new challenge comes in.
- Open a challenge and pick **Our entry was a mistake** (enter the correct litres to fix the entry; 0 removes it; a day with no entry gets one at the client's price) or **Entry is correct**. You can add a reply too.
- **Clients → (client) → House no** is what the client logs in with. It was guessed from the name the first time (e.g. "17 K DREAM GARDEN" → 17 K). Fill it in for clients whose name has no number.

## Run it
```
npm install
npx expo start          # scan the QR code with the Expo Go app
```
To test against a local server: `EXPO_PUBLIC_API_URL=http://<pc-ip>:8787 npx expo start`.

## Build an APK to share on WhatsApp
```
npm install -g eas-cli
eas login                # free Expo account
eas build -p android --profile preview
```
The first build asks to create `eas.json`. Use a `preview` profile with `"android": { "buildType": "apk" }`.
