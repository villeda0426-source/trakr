import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth-store';

// ─── Module-level singleton ───────────────────────────────────────────────────
// useAuth() is called from multiple components simultaneously (root layout,
// login, pending, more screens). A single shared listener prevents duplicate
// Supabase auth subscriptions and the race condition where setUser() fires
// before setLoading(true), causing AuthGate to mis-route to the pending screen.

async function fetchProfile(userId: string) {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();
  if (error) console.error('[useAuth] fetchProfile error:', error.message);
  const store = useAuthStore.getState();
  store.setProfile(data ?? null);
  store.setLoading(false);
}

let initialized = false;

function initAuth() {
  if (initialized) return;
  initialized = true;

  supabase.auth.getSession().then(({ data: { session } }) => {
    const store = useAuthStore.getState();
    if (session?.user) {
      store.setLoading(true);
      store.setUser(session.user);
      fetchProfile(session.user.id);
    } else {
      store.setUser(null);
      store.setLoading(false);
    }
  });

  // onAuthStateChange fires for SIGNED_IN, SIGNED_OUT, TOKEN_REFRESHED, etc.
  // setLoading(true) is set before setUser so AuthGate never evaluates with
  // user≠null + profile=null + isLoading=false (which would flash the pending screen).
  supabase.auth.onAuthStateChange((_event, session) => {
    const store = useAuthStore.getState();
    if (session?.user) {
      store.setLoading(true);
      store.setUser(session.user);
      fetchProfile(session.user.id);
    } else {
      store.reset();
    }
  });
}
// ─────────────────────────────────────────────────────────────────────────────

export function useAuth() {
  const { user, profile, isLoading, isAdmin, reset } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, []);

  async function signIn(email: string, password: string) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
  }

  async function signUp(email: string, password: string, fullName: string) {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });
    if (error) throw error;
  }

  async function signOut() {
    await supabase.auth.signOut();
    reset();
  }

  async function resetPassword(email: string) {
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  }

  return { user, profile, isLoading, isAdmin, signIn, signUp, signOut, resetPassword };
}
