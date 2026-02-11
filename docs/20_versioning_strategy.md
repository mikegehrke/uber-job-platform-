# 20 – Versioning Strategy

> Versionierung für iOS + Android — Aktueller Stand + Regeln

---

## Aktueller Stand (verifiziert)

### Worker App (`apps/worker-app/app.config.ts`)

| Feld | Expo Config Key | Wert | iOS Mapping | Android Mapping |
|---|---|---|---|---|
| Version | `version` | `0.1.0` | `CFBundleShortVersionString` | `versionName` |
| Runtime Version | `runtimeVersion` | `0.1.0` | — | — |
| Build Number (iOS) | `ios.buildNumber` | `process.env.BUILD_NUMBER ?? '1'` | `CFBundleVersion` | — |
| Version Code (Android) | `android.versionCode` | `parseInt(process.env.VERSION_CODE ?? '1', 10)` | — | `versionCode` |

### Employer App (`apps/employer-app/app.config.ts`)

Identische Werte wie Worker App.

### EAS Auto-Increment

```json
// eas.json → build.production
"autoIncrement": true
```

Bei Production-Builds:
- **iOS:** `buildNumber` wird automatisch inkrementiert (1 → 2 → 3)
- **Android:** `versionCode` wird automatisch inkrementiert (1 → 2 → 3)
- Quelle: `"appVersionSource": "remote"` → EAS Server trackt den Zähler

---

## Versioning-Schema

### Semantic Versioning für `version` / `versionName`

```
MAJOR.MINOR.PATCH

0.1.0  → Erste TestFlight / Internal Build
0.2.0  → Feature-Update
0.9.0  → Release Candidate
1.0.0  → Erster Store Release
1.0.1  → Bugfix
1.1.0  → Minor Feature
2.0.0  → Breaking Change
```

### Build-Nummer (`buildNumber` / `versionCode`)

- Monoton steigend, nie zurücksetzen
- Pro Plattform unabhängig (iOS kann 5 sein, Android 7)
- Wird automatisch durch EAS `autoIncrement` verwaltet
- Bei manuellem Override: `BUILD_NUMBER=5 eas build ...` / `VERSION_CODE=5 eas build ...`

### Runtime Version

```
runtimeVersion: '0.1.0'
```

- Bestimmt OTA-Update-Kompatibilität (EAS Update)
- Muss manuell erhöht werden bei nativen Änderungen (neue Permissions, neues SDK, neue Plugins)
- Gleiche `runtimeVersion` = OTA-Updates möglich
- Verschiedene `runtimeVersion` = neuer Store Build nötig

---

## Regeln

### Wann `version` ändern?

| Anlass | Beispiel | Neue Version |
|---|---|---|
| Erster Store Release | — | `1.0.0` |
| Neue Features | KI-Vorschläge, Push | `1.1.0` |
| Bugfixes | Crash-Fix, UI-Fix | `1.0.1` |
| Breaking Changes | Neues Auth-System | `2.0.0` |
| Pre-Release | TestFlight/Internal | `0.x.y` |

### Wann `runtimeVersion` ändern?

| Anlass | Aktion |
|---|---|
| Neues Expo SDK | `runtimeVersion` auf neue SDK-Version setzen |
| Neue native Plugins | `runtimeVersion` erhöhen |
| Neue Permissions | `runtimeVersion` erhöhen |
| Nur JS-Änderungen | `runtimeVersion` **nicht** ändern (OTA möglich) |

### Wann `buildNumber` / `versionCode` ändern?

- **Automatisch** bei `autoIncrement: true` (Production)
- **Manuell** nur bei Development/Staging falls nötig
- **Nie** zurücksetzen — App Store und Play Store lehnen niedrigere Nummern ab

---

## Checkliste vor Version-Bump

- [ ] `version` in `app.config.ts` geändert (beide Apps, gleiche Version)
- [ ] `runtimeVersion` geprüft (nur bei nativen Änderungen erhöhen)
- [ ] `buildNumber` / `versionCode` wird automatisch inkrementiert (autoIncrement)
- [ ] Changelog dokumentiert
- [ ] Commit-Message: `release: v0.2.0 — [Beschreibung]`

---

## Plattform-Mapping Referenz

| Expo Config | iOS (Info.plist) | Android (build.gradle) |
|---|---|---|
| `version` | `CFBundleShortVersionString` | `versionName` |
| `ios.buildNumber` | `CFBundleVersion` | — |
| `android.versionCode` | — | `versionCode` |
| `runtimeVersion` | — (EAS intern) | — (EAS intern) |
