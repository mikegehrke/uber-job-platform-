# 19 – Google Play Internal: First Upload

> Android Build → AAB → Play Console → Internal Testing

---

## Voraussetzungen

| Anforderung | Status | Aktion |
|---|---|---|
| Google Play Developer Account ($25 einmalig) | Erforderlich | https://play.google.com/console |
| Apps angelegt in Play Console | Erforderlich | Siehe unten |
| EAS CLI installiert | `npm install -g eas-cli` | Einmalig |
| EAS Login | `eas login` | Einmalig |
| Google Service Account Key | JSON-Datei | Für automatischen Upload |
| EAS Secrets gesetzt | Supabase URL, Anon Key, Edge URL | `eas secret:create` |

---

## Google Play Console: Apps erstellen

### Schritt 1: Apps anlegen

1. Öffne https://play.google.com/console
2. **Create app** → Worker App:
   - App name: `UberJob Worker`
   - Default language: German
   - App or game: App
   - Free or paid: Free
3. **Create app** → Employer App:
   - App name: `UberJob Employer`
   - Default language: German
   - App or game: App
   - Free or paid: Free

### Schritt 2: Service Account Key erstellen

Für automatischen Upload via `eas submit`:

1. Google Cloud Console → IAM → Service Accounts
2. Neuen Service Account erstellen: `eas-submit@uberjob.iam.gserviceaccount.com`
3. Rolle: `Service Account User`
4. Key erstellen → JSON herunterladen
5. Datei als `google-services-key.json` in jeden App-Ordner legen (**NICHT committen**)
6. Play Console → Settings → API access → Service Account verknüpfen
7. Berechtigungen: „Release to production", „Manage testing tracks"

```bash
# .gitignore enthält bereits:
google-services-key.json
```

### Schritt 3: Play App Signing aktivieren

1. Play Console → App → Setup → App signing
2. „Use Google-managed key" wählen (empfohlen)
3. Upload Key wird beim ersten EAS Build automatisch generiert

---

## Build & Upload

### Schritt 4: Production Build (AAB)

```bash
# Worker App
cd apps/worker-app
eas build --platform android --profile production

# Employer App
cd apps/employer-app
eas build --platform android --profile production
```

Oder via Root-Scripts:

```bash
pnpm build:worker:android:prod
pnpm build:employer:android:prod
```

**Was passiert:**
- EAS baut ein Android App Bundle (.aab)
- `buildType: "app-bundle"` ist im production profile gesetzt
- `autoIncrement: true` → versionCode wird automatisch erhöht
- Build dauert ca. 10–15 Minuten

### Schritt 5: Build prüfen

```bash
eas build:list --platform android
```

### Schritt 6: Submit zu Play Console

```bash
# Worker App
cd apps/worker-app
eas submit --platform android --latest

# Employer App
cd apps/employer-app
eas submit --platform android --latest
```

Oder via Root-Scripts:

```bash
pnpm submit:worker:android
pnpm submit:employer:android
```

**Was passiert:**
- EAS lädt den letzten AAB-Build zur Play Console hoch
- `eas.json` hat `"track": "internal"` → geht direkt auf Internal Testing
- Kein Review für Internal Track nötig

---

## Internal Testing: Tester hinzufügen

### Schritt 7: Tester-Gruppe erstellen

1. Play Console → App → Testing → Internal testing
2. „Create new release" (falls noch kein Release)
3. Testers → „Create email list"
4. Listname: „UberJob Team"
5. E-Mail-Adressen der Tester eintragen
6. Speichern → Release aktivieren

### Schritt 8: Tester installieren

1. Tester erhalten Link zum Internal Testing Opt-In
2. Link öffnen → Play Store → App installieren
3. Alternative: QR-Code mit Opt-In-Link teilen

---

## Play Console: Pflichtangaben ausfüllen

Vor dem ersten Release (auch Internal) müssen folgende Formulare ausgefüllt sein:

| Formular | Referenz | Status |
|---|---|---|
| App content → Privacy policy | `https://uberjob.dev/privacy` | Eintragen |
| App content → Data safety | `docs/15_google_play_console.md` | Ausfüllen |
| App content → Ads | „No ads" | Auswählen |
| App content → Content rating | IARC Fragebogen | Ausfüllen |
| App content → Target audience | 18+ | Eintragen |
| App content → News app | No | Auswählen |
| App content → COVID-19 | No | Auswählen |
| App content → Data safety → Deletion | `https://uberjob.dev/account/delete` | Eintragen |
| Store listing → Description, Screenshots, Icon | `docs/12_store_metadata.md` | Ausfüllen |

---

## Known Pitfalls

| Problem | Ursache | Fix |
|---|---|---|
| `Upload failed: versionCode already used` | versionCode nicht inkrementiert | `autoIncrement: true` ist gesetzt → automatisch. Bei manuellem Build: `VERSION_CODE` env hochsetzen. |
| `Data safety form incomplete` | Pflichtformular nicht ausgefüllt | Data Safety vollständig ausfüllen (siehe docs/15). |
| `Target API level too low` | targetSdkVersion < Play-Minimum (aktuell 34) | Expo SDK 51 setzt automatisch korrekte API-Level. |
| `App not published: missing declarations` | Content Rating / Target Audience fehlt | Alle App Content Formulare ausfüllen. |
| `Deobfuscation file missing` | ProGuard Mapping nicht hochgeladen | EAS lädt Mapping automatisch hoch bei AAB. |
| `App contains INTERNET permission` | INTERNET ist Standard auf Android | Korrekt — wird automatisch hinzugefügt, kein manuelles Permission nötig. |
| `Duplicate app warning` | Zwei ähnliche Apps | Store Listing macht klar: Worker ≠ Employer (verschiedene Zielgruppen). |

---

## Zusammenfassung: Befehle in Reihenfolge

```bash
# 1. Play Console: 2 Apps anlegen
# 2. Service Account Key erstellen + in App-Ordner legen
# 3. Play App Signing aktivieren

# 4. Build
eas build --platform android --profile production   # pro App

# 5. Submit
eas submit --platform android --latest               # pro App

# 6. Play Console → Internal Testing → Tester einladen
# 7. Tester installieren via Opt-In Link → Testen

# 8. Pflichtformulare ausfüllen (Data Safety, Content Rating etc.)
```
