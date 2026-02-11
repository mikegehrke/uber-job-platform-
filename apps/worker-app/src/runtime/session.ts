import { getSupabaseClient } from '../services/supabase';
import { getProfile } from '../services/auth';
import { logger } from '../services/logger';
import type { User } from '@supabase/supabase-js';

interface ProfileData {
  id: string;
  role: string;
  display_name: string | null;
}

export interface SessionResult {
  user: User;
  profile: ProfileData;
}

/**
 * 14.1 — Session Restore
 *
 * SecureStore → Token → Supabase getSession → getUser → getProfile
 *
 * Returns null wenn:
 * - Kein Token vorhanden
 * - Token abgelaufen (Refresh fehlgeschlagen)
 * - User nicht mehr existent
 * - Profil nicht ladbar
 *
 * Jeder Fehlerfall = sauberer Logout, kein halber State.
 */
export async function restoreSessionFromStore(): Promise<SessionResult | null> {
  const supabase = getSupabaseClient();

  try {
    // 1. Session aus SecureStore laden (Supabase autoRefresh)
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession();

    if (sessionError || !sessionData.session) {
      logger.info('session', 'no_stored_session');
      return null;
    }

    // 2. User validieren (Server-Roundtrip — Token könnte revoked sein)
    const { data: userData, error: userError } = await supabase.auth.getUser();

    if (userError || !userData.user) {
      logger.warn('session', 'user_validation_failed', { error: String(userError) });
      await supabase.auth.signOut();
      return null;
    }

    // 3. Profil laden
    const profile = await getProfile(userData.user.id);

    if (!profile) {
      logger.warn('session', 'profile_not_found', { userId: userData.user.id });
      await supabase.auth.signOut();
      return null;
    }

    logger.info('session', 'restored', { userId: userData.user.id, role: profile.role });

    return {
      user: userData.user,
      profile,
    };
  } catch (error) {
    logger.error('session', 'restore_failed', { error: String(error) });
    // Defensive: Bei jedem unerwarteten Fehler → Clean Logout
    try {
      await supabase.auth.signOut();
    } catch {
      // Signout selbst kann fehlschlagen — ignorieren
    }
    return null;
  }
}
