#!/usr/bin/env node

/**
 * smoke:e2e:prep — Pre-flight check for E2E integration smoke tests.
 *
 * Validates that required environment variables are present in both apps
 * and prints next steps (without exposing secrets).
 */

const fs = require('fs');
const path = require('path');

const REQUIRED_VARS = [
  'EXPO_PUBLIC_SUPABASE_URL',
  'EXPO_PUBLIC_SUPABASE_ANON_KEY',
  'EXPO_PUBLIC_EDGE_FUNCTION_BASE_URL',
];

const APPS = ['worker-app', 'employer-app'];

let hasError = false;

console.log('');
console.log('══════════════════════════════════════════════');
console.log('  E2E Smoke — Preflight Check');
console.log('══════════════════════════════════════════════');
console.log('');

for (const app of APPS) {
  const envPath = path.join(__dirname, '..', 'apps', app, '.env.staging');
  const label = app === 'worker-app' ? 'Worker' : 'Employer';

  console.log(`▸ ${label} App (.env.staging)`);

  if (!fs.existsSync(envPath)) {
    console.log(`  ✗ .env.staging nicht gefunden: apps/${app}/.env.staging`);
    console.log(`    → Kopiere .env.example und setze echte Werte`);
    hasError = true;
    console.log('');
    continue;
  }

  const content = fs.readFileSync(envPath, 'utf-8');
  const lines = content.split('\n');

  for (const varName of REQUIRED_VARS) {
    const line = lines.find((l) => l.startsWith(`${varName}=`));
    if (!line) {
      console.log(`  ✗ ${varName} fehlt`);
      hasError = true;
    } else {
      const value = line.split('=').slice(1).join('=').trim();
      if (!value || value.includes('your-') || value.includes('xxx')) {
        console.log(`  ⚠ ${varName} hat Platzhalter-Wert`);
        hasError = true;
      } else {
        const masked = value.length > 12
          ? `${value.slice(0, 8)}...${value.slice(-4)}`
          : '***';
        console.log(`  ✓ ${varName} = ${masked}`);
      }
    }
  }
  console.log('');
}

console.log('──────────────────────────────────────────────');

if (hasError) {
  console.log('');
  console.log('⚠  Nicht alle Env-Variablen sind bereit.');
  console.log('');
  console.log('Nächste Schritte:');
  console.log('  1. cp apps/worker-app/.env.example apps/worker-app/.env.staging');
  console.log('  2. cp apps/employer-app/.env.example apps/employer-app/.env.staging');
  console.log('  3. Echte Supabase-Staging-Werte eintragen');
  console.log('  4. pnpm smoke:e2e:prep erneut ausführen');
  console.log('');
  process.exit(1);
} else {
  console.log('');
  console.log('✅ Alle Env-Variablen vorhanden.');
  console.log('');
  console.log('Nächste Schritte:');
  console.log('  1. Worker App starten: cd apps/worker-app && expo start');
  console.log('  2. Employer App starten: cd apps/employer-app && expo start');
  console.log('  3. Flows gemäß docs/07_smoke_e2e.md durchführen');
  console.log('');
}
