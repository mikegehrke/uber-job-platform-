# 21 – Post-Upload Smoke Test

> Checkliste nach erstem TestFlight / Play Internal Install

---

## iOS — TestFlight Install

### Voraussetzungen

- [ ] TestFlight App installiert (App Store)
- [ ] Einladung akzeptiert
- [ ] Build in TestFlight sichtbar

### Install & Start

- [ ] App aus TestFlight installieren
- [ ] App öffnet sich ohne Crash
- [ ] Splash Screen wird angezeigt
- [ ] Login-Screen erscheint

### Login

- [ ] E-Mail + Passwort eingeben → Login erfolgreich
- [ ] Dashboard/Home-Screen wird geladen
- [ ] Kein Auth-Fehler, kein Timeout

### Realtime

- [ ] Supabase Realtime verbindet (Statusanzeige oder implizit: Daten laden)
- [ ] Kein WebSocket-Fehler in Diagnostics

### Diagnostics

- [ ] Einstellungen → Diagnostics öffnen
- [ ] App-Version wird korrekt angezeigt (`0.1.0`)
- [ ] Environment wird angezeigt (`production`)
- [ ] Log-Einträge vorhanden (Ring Buffer)
- [ ] Supabase URL maskiert
- [ ] Feature Flags sichtbar

### Legal Links

- [ ] Einstellungen → Datenschutz öffnen → Links anklickbar
- [ ] Privacy Policy öffnet: `https://uberjob.dev/privacy` ✓
- [ ] Nutzungsbedingungen öffnet: `https://uberjob.dev/terms` ✓
- [ ] Support öffnet: `https://uberjob.dev/support` ✓

### Account & Daten

- [ ] Einstellungen → Account & Daten öffnen
- [ ] Account-Löschung: E-Mail-Link funktioniert

### KI-Hinweis

- [ ] Einstellungen → KI-Hinweis öffnen
- [ ] Inhalt wird angezeigt (was KI tut / nicht tut)

### Allgemein

- [ ] Keine Crashes während 2 Minuten Nutzung
- [ ] Keine weißen Screens
- [ ] Tab-Navigation funktioniert
- [ ] Zurück-Navigation funktioniert

---

## Android — Play Internal Install

### Voraussetzungen

- [ ] Opt-In Link erhalten und geöffnet
- [ ] Play Store zeigt App als installierbar

### Install & Start

- [ ] App aus Play Store installieren
- [ ] App öffnet sich ohne Crash
- [ ] Splash Screen wird angezeigt
- [ ] Login-Screen erscheint

### Login

- [ ] E-Mail + Passwort eingeben → Login erfolgreich
- [ ] Dashboard/Home-Screen wird geladen
- [ ] Kein Auth-Fehler, kein Timeout

### Realtime

- [ ] Supabase Realtime verbindet
- [ ] Kein WebSocket-Fehler in Diagnostics

### Diagnostics

- [ ] Einstellungen → Diagnostics öffnen
- [ ] App-Version: `0.1.0` ✓
- [ ] Environment: `production` ✓
- [ ] Log-Einträge vorhanden
- [ ] Supabase URL maskiert
- [ ] Feature Flags sichtbar

### Legal Links

- [ ] Einstellungen → Datenschutz → Links anklickbar
- [ ] Privacy Policy: `https://uberjob.dev/privacy` ✓
- [ ] Nutzungsbedingungen: `https://uberjob.dev/terms` ✓
- [ ] Support: `https://uberjob.dev/support` ✓

### Account & Daten

- [ ] Einstellungen → Account & Daten öffnen
- [ ] Account-Löschung: E-Mail-Link funktioniert

### KI-Hinweis

- [ ] Einstellungen → KI-Hinweis öffnen
- [ ] Inhalt wird angezeigt

### Allgemein

- [ ] Keine Crashes während 2 Minuten Nutzung
- [ ] Keine ANRs (Android Not Responding)
- [ ] Keine weißen Screens
- [ ] Tab-Navigation funktioniert
- [ ] Zurück-Navigation funktioniert (Hardware Back Button)
- [ ] Android-spezifisch: Status Bar nicht überlappt

---

## Ergebnis dokumentieren

| Test | iOS (TestFlight) | Android (Internal) |
|---|---|---|
| Install | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Start ohne Crash | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Login | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Realtime | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Diagnostics | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Legal Links | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| Account Deletion | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| KI-Hinweis | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |
| 2min Stabilität | ☐ Pass / ☐ Fail | ☐ Pass / ☐ Fail |

### Bei Fail

1. Fehler dokumentieren (Screenshot + Log)
2. Diagnostics Screenshot exportieren
3. Bug-Fix → neuer Build → erneuter Upload
4. Smoke Test wiederholen
