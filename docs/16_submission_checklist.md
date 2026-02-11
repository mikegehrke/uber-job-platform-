# 16 – Submission Checklist

---

## Apple App Store (iOS)

### Preflight

- [ ] Apple Developer Account aktiv (Enrollment abgeschlossen)
- [ ] App Store Connect: App-Eintrag erstellt (Worker + Employer)
- [ ] Bundle IDs registriert (`com.uberjob.worker`, `com.uberjob.employer`)
- [ ] Provisioning Profiles erstellt (Distribution)
- [ ] Push-Notification-Zertifikate (falls zutreffend – aktuell nicht benötigt)
- [ ] EAS Project IDs in `.env` eingetragen
- [ ] Demo-Accounts erstellt (`reviewer-worker@uberjob.dev`, `reviewer-employer@uberjob.dev`)

### Build & Upload

- [ ] `APP_ENV=production` gesetzt
- [ ] `BUILD_NUMBER` inkrementiert
- [ ] `eas build --platform ios --profile production` → Erfolg
- [ ] Build in App Store Connect sichtbar
- [ ] TestFlight: Interner Test bestanden
- [ ] TestFlight: Externer Test bestanden (optional vor Erstveröffentlichung)

### Metadata (App Store Connect)

- [ ] App Name, Subtitle, Description eingetragen (DE)
- [ ] Keywords eingetragen
- [ ] Screenshots hochgeladen (6.7" + 6.5" + 5.5" Mindest)
- [ ] App Icon hochgeladen (1024×1024)
- [ ] Kategorie: Business
- [ ] Privacy Policy URL: `https://uberjob.dev/privacy`
- [ ] Support URL: `https://uberjob.dev/support`
- [ ] Marketing URL: `https://uberjob.dev`
- [ ] Age Rating: 17+ ausgefüllt
- [ ] Privacy Nutrition Labels ausgefüllt (siehe docs/14)
- [ ] Export Compliance: Exemption Ja
- [ ] Sign-in Information eingetragen
- [ ] Reviewer Notes eingetragen (siehe docs/14)
- [ ] Demo-Account Credentials eingetragen
- [ ] Contact Information ausgefüllt

### Review

- [ ] „Submit for Review" gedrückt
- [ ] Status: „Waiting for Review"
- [ ] Bei Rejection: Grund dokumentieren, fixen, erneut einreichen

### Post-Approval

- [ ] Status: „Ready for Sale" / „Pending Developer Release"
- [ ] Release-Modus wählen (Manual / Automatic)
- [ ] Version in Produktion verifiziert
- [ ] Crash-Reports prüfen (24h nach Release)
- [ ] Rating & Reviews monitorieren

---

## Google Play Store (Android)

### Preflight

- [ ] Google Play Developer Account aktiv
- [ ] Play Console: App-Eintrag erstellt (Worker + Employer)
- [ ] Package Names registriert (`com.uberjob.worker`, `com.uberjob.employer`)
- [ ] Signing Key: App-Signing by Google Play aktiviert
- [ ] Upload Key generiert und in EAS Credentials hinterlegt
- [ ] EAS Project IDs in `.env` eingetragen
- [ ] Demo-Accounts erstellt (`reviewer-worker@uberjob.dev`, `reviewer-employer@uberjob.dev`)

### Build & Internal Track

- [ ] `APP_ENV=production` gesetzt
- [ ] `VERSION_CODE` inkrementiert
- [ ] `eas build --platform android --profile production` → Erfolg
- [ ] AAB in Play Console hochgeladen
- [ ] Internal Testing Track: Tester eingeladen
- [ ] Internal Testing: Smoke-Test bestanden

### Closed Testing (optional vor Erstveröffentlichung)

- [ ] Closed Testing Track erstellt
- [ ] Tester-Gruppe definiert
- [ ] Test-Build verteilt
- [ ] Feedback eingeholt

### Metadata (Play Console)

- [ ] App Name, Short Description, Full Description eingetragen (DE)
- [ ] Screenshots hochgeladen (min. 2 × Phone, optional Tablet)
- [ ] App Icon (512×512)
- [ ] Feature Graphic (1024×500)
- [ ] Kategorie: Business
- [ ] Content Rating Fragebogen ausgefüllt
- [ ] Data Safety Fragebogen ausgefüllt (siehe docs/15)
- [ ] Privacy Policy URL: `https://uberjob.dev/privacy`
- [ ] Website: `https://uberjob.dev`
- [ ] Support Email: `support@uberjob.dev`
- [ ] Account Deletion URL: `https://uberjob.dev/account/delete`
- [ ] Target Audience: 18+
- [ ] AI Disclosure ausgefüllt (siehe docs/15)
- [ ] Reviewer Access Credentials eingetragen

### Production Rollout

- [ ] Staged Rollout: 10% → 25% → 50% → 100%
- [ ] Status: „In Review"
- [ ] Bei Rejection: Grund dokumentieren, fixen, erneut einreichen

### Post-Approval

- [ ] Status: „Published"
- [ ] Rollout-Stufe erhöhen
- [ ] Android Vitals prüfen (ANRs, Crashes)
- [ ] Rating & Reviews monitorieren
- [ ] Pre-launch Report prüfen (automatisierte Tests)
