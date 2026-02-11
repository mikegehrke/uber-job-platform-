# UberJob Legal Pages — Hosting & Deployment

## Struktur

```
legal/
├── privacy.md            → /privacy
├── terms.md              → /terms
├── ai-policy.md          → /ai
├── contracts-policy.md   → /contracts
├── account-deletion.md   → /account/delete (oder /account-deletion)
├── index.html            → Landing / Redirect
├── _config.yml           → GitHub Pages Config
├── vercel.json           → Vercel Routing (Alternative)
└── README.md             → Diese Datei
```

## URL-Mapping

| Datei | Prod-URL | Staging-URL |
|---|---|---|
| privacy.md | https://uberjob.dev/privacy | https://staging.uberjob.dev/privacy |
| terms.md | https://uberjob.dev/terms | https://staging.uberjob.dev/terms |
| ai-policy.md | https://uberjob.dev/ai | https://staging.uberjob.dev/ai |
| contracts-policy.md | https://uberjob.dev/contracts | https://staging.uberjob.dev/contracts |
| account-deletion.md | https://uberjob.dev/account/delete | https://staging.uberjob.dev/account/delete |

## Option A: GitHub Pages (empfohlen)

### Setup

1. Repository Settings → Pages → Source: `main` branch, Ordner: `/legal`
2. Custom Domain: `uberjob.dev` (CNAME-Record auf `<user>.github.io`)
3. HTTPS: Automatisch via GitHub

### Deploy

```bash
# Änderung an legal/ committen → Push → automatisch live
git add legal/
git commit -m "legal: update privacy policy v1.1"
git push origin main
```

GitHub Pages rendert `.md`-Dateien automatisch als HTML mit Jekyll.

### Staging

Für Staging einen separaten Branch `staging` nutzen:
```bash
git checkout -b staging
# Änderungen machen
git push origin staging
```
GitHub Pages für `staging`-Branch konfigurieren → `staging.uberjob.dev`

## Option B: Vercel (Alternative)

### Setup

1. Vercel-Projekt erstellen, Root: `legal/`
2. Framework: None (Static)
3. Custom Domain: `uberjob.dev`
4. Preview Deployments: automatisch für PRs → Staging-Equivalent

### Deploy

```bash
# Automatisch via Git Push
git push origin main  # → Production
git push origin staging  # → Preview
```

### Routing (`vercel.json` in `legal/`)

Bereits konfiguriert — siehe `legal/vercel.json`.

## Update-Prozess

1. Legal-Seite in `legal/` editieren
2. `Letzte Aktualisierung`-Datum im Dokument ändern
3. Version inkrementieren (v1.0 → v1.1)
4. Commit mit beschreibender Message:
   ```
   legal: privacy policy v1.1 — added data retention details
   ```
5. Push → automatisch live (GitHub Pages) oder auto-deploy (Vercel)
6. Verify: URL im Browser öffnen, Inhalt prüfen

## Sprache

Alle Legal Pages enthalten **DE + EN** in einer Datei (getrennte Abschnitte). Kein separates Routing pro Sprache nötig.

## Kontakt bei Fragen

- Datenschutz: datenschutz@uberjob.dev
- Support: support@uberjob.dev
