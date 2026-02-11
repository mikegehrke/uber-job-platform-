# 09 — Permissions Matrix

> Minimale Permissions für beide Apps — iOS + Android

---

## Worker App

| Permission | Plattform | Warum | Wann angezeigt | Daten gespeichert? | Opt-out |
|---|---|---|---|---|---|
| Internet/Network | iOS + Android | API-Kommunikation mit Supabase | Immer (kein Prompt) | Nein (Netzwerkzugriff) | Nein (Kern-Feature) |

**Keine zusätzlichen Permissions erforderlich.**

---

## Employer App

| Permission | Plattform | Warum | Wann angezeigt | Daten gespeichert? | Opt-out |
|---|---|---|---|---|---|
| Internet/Network | iOS + Android | API-Kommunikation mit Supabase | Immer (kein Prompt) | Nein (Netzwerkzugriff) | Nein (Kern-Feature) |

**Keine zusätzlichen Permissions erforderlich.**

---

## Nicht verwendete Permissions (explizit ausgeschlossen)

| Permission | Status | Grund |
|---|---|---|
| Camera | ❌ Nicht verwendet | Kein Foto-Upload implementiert |
| Location (GPS) | ❌ Nicht verwendet | Standort nur als Text-Eingabe (kein Geofencing) |
| Contacts | ❌ Nicht verwendet | Kein Kontakt-Import |
| Microphone | ❌ Nicht verwendet | Kein Audio-Feature |
| Push Notifications | ❌ Deaktiviert (Feature Flag) | `EXPO_PUBLIC_FF_NOTIFICATIONS=false` — nicht implementiert |
| Bluetooth | ❌ Nicht verwendet | Kein BLE-Feature |
| Calendar | ❌ Nicht verwendet | Kein Kalender-Integration |
| Photos/Media | ❌ Nicht verwendet | Kein Medien-Upload |
| Background App Refresh | ❌ Nicht verwendet | Kein Background-Processing |
| IDFA/Ad Tracking | ❌ Nicht verwendet | Keine Werbung, kein ATT nötig |

---

## iOS Info.plist — Usage Description Strings

Keine Usage Description Strings nötig, da keine geschützten APIs verwendet werden.

Falls in Zukunft Kamera/Location hinzugefügt wird, müssen folgende Keys in `app.config.ts` ergänzt werden:

```typescript
ios: {
  infoPlist: {
    NSCameraUsageDescription: "Wird für Profilfotos benötigt.",
    NSLocationWhenInUseUsageDescription: "Wird für Job-Standort-Erkennung benötigt.",
  }
}
```

---

## Android Manifest — Permissions

Expo fügt standardmäßig `INTERNET` hinzu. Keine weiteren Permissions konfiguriert.

Falls in Zukunft nötig:

```typescript
android: {
  permissions: ["CAMERA", "ACCESS_FINE_LOCATION"]
}
```

---

## Audit-Checkliste

- [x] Keine Permission ohne Feature
- [x] Keine über-permissionierten Plugins
- [x] expo-secure-store: Nutzt Keychain/Keystore (keine extra Permission)
- [x] expo-router: Keine Permission nötig
- [x] expo-constants: Keine Permission nötig
- [x] Kein expo-camera, expo-location, expo-media-library installiert
