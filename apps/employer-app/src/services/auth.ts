import { getSupabaseClient } from './supabase';
import type { Session, User } from '@supabase/supabase-js';

export interface AuthResult {
  user: User;
  session: Session;
}

export interface SignUpResult {
  user: User;
  session: Session | null;
  requiresEmailVerification: boolean;
}

export async function signIn(email: string, password: string): Promise<AuthResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  if (!data.user || !data.session) throw new Error('Authentication failed');
  return { user: data.user, session: data.session };
}

export async function signOut(): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function restoreSession(): Promise<AuthResult | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.getSession();
  if (error || !data.session) return null;

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return null;

  return { user: userData.user, session: data.session };
}

export async function getProfile(userId: string) {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, display_name, created_at')
    .eq('id', userId)
    .single();
  if (error) throw error;
  return data;
}

export async function signUp(
  email: string,
  password: string,
  role: 'worker' | 'employer',
): Promise<SignUpResult> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { role } },
  });
  if (error) throw error;
  if (!data.user) throw new Error('Registrierung fehlgeschlagen');
  return {
    user: data.user,
    session: data.session,
    requiresEmailVerification: !data.session,
  };
}

export async function resetPassword(email: string): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
}

export async function updateProfile(
  userId: string,
  fields: { display_name?: string },
): Promise<void> {
  const supabase = getSupabaseClient();
  const { error } = await supabase
    .from('profiles')
    .update(fields)
    .eq('id', userId);
  if (error) throw error;
}
