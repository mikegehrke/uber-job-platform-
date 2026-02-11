import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getSupabaseClient } from './supabase';
import { logger } from './logger';

/**
 * Push Token Registration — Employer App
 *
 * 1. Permission prüfen / anfordern
 * 2. Expo Push Token holen
 * 3. Token in Supabase push_tokens upserten
 *
 * Wird nach erfolgreichem Login / Session Restore aufgerufen.
 * Feature-Flag-gated (enableNotifications).
 */
export async function registerPushToken(userId: string): Promise<string | null> {
  try {
    // Physical device check
    if (!Device.isDevice) {
      logger.info('push', 'not_physical_device');
      return null;
    }

    // Permission check
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      logger.info('push', 'permission_denied');
      return null;
    }

    // Android notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Standard',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
      });
    }

    // Get Expo Push Token
    const projectId = Constants.expoConfig?.extra?.eas?.projectId;
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: projectId ?? undefined,
    });

    const expoToken = tokenData.data;
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';

    // Upsert to Supabase
    const supabase = getSupabaseClient();
    const { error } = await supabase
      .from('push_tokens')
      .upsert(
        { user_id: userId, expo_token: expoToken, platform },
        { onConflict: 'user_id,expo_token' },
      );

    if (error) {
      logger.warn('push', 'token_save_failed', { error: String(error) });
    } else {
      logger.info('push', 'token_registered', { platform });
    }

    return expoToken;
  } catch (err) {
    logger.warn('push', 'registration_failed', { error: String(err) });
    return null;
  }
}

/**
 * Remove push token from Supabase (on logout).
 */
export async function removePushToken(userId: string): Promise<void> {
  try {
    const supabase = getSupabaseClient();
    await supabase
      .from('push_tokens')
      .delete()
      .eq('user_id', userId);

    logger.info('push', 'tokens_removed');
  } catch (err) {
    logger.warn('push', 'token_remove_failed', { error: String(err) });
  }
}
