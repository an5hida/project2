'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase, type Profile, type Burrow, type BurrowMember } from '@/lib/supabase';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  burrow: Burrow | null;
  membership: BurrowMember | null;
  loading: boolean;
  error: string | null;
  signUp: (email: string, password: string, username: string) => Promise<{ error: string | null }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshBurrow: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [burrow, setBurrow] = useState<Burrow | null>(null);
  const [membership, setMembership] = useState<BurrowMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfileAndBurrow = useCallback(async (uid: string, email?: string) => {
    // Load profile (create if missing)
    const { data: existing, error: pErr } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    if (pErr) {
      setError(pErr.message);
      return;
    }
    let profileRow: Profile | null = existing as Profile | null;
    if (!profileRow) {
      // Auto-create profile on first signup
      const usernameBase = (email ?? 'friend').split('@')[0];
      const username = `${usernameBase}${Math.floor(Math.random() * 9000 + 1000)}`;
      const { data: created, error: insertErr } = await supabase
        .from('profiles')
        .insert({
          id: uid,
          email: email ?? '',
          username,
          display_name: usernameBase.charAt(0).toUpperCase() + usernameBase.slice(1),
        })
        .select('*')
        .single();
      if (insertErr) {
        setError(insertErr.message);
        return;
      }
      profileRow = created as Profile;
    }
    setProfile(profileRow);

    // Load burrow membership for this user
    const { data: memberRow } = await supabase
      .from('burrow_members')
      .select('*, burrows:burrow_id(*)')
      .eq('user_id', uid)
      .order('joined_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (memberRow) {
      setMembership(memberRow as BurrowMember);
      setBurrow((memberRow as any).burrows as Burrow);
    } else {
      setMembership(null);
      setBurrow(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!mounted) return;
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        loadProfileAndBurrow(session.user.id, session.user.email).finally(() => {
          if (mounted) setLoading(false);
        });
      } else {
        setLoading(false);
      }
    });

    // Subscribe to auth state changes
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      // Wrap async work in IIFE to avoid deadlock (per Supabase guidance)
      (async () => {
        if (!mounted) return;
        setSession(newSession);
        setUser(newSession?.user ?? null);
        if (newSession?.user) {
          await loadProfileAndBurrow(newSession.user.id, newSession.user.email);
        } else {
          setProfile(null);
          setBurrow(null);
          setMembership(null);
        }
        setError(null);
      })();
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfileAndBurrow]);

  const signUp = async (email: string, password: string, username: string) => {
    setError(null);
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    // Create profile row for the new user
    if (data.user) {
      const usernameBase = username.toLowerCase().replace(/[^a-z0-9]/g, '');
      const { error: profileErr } = await supabase.from('profiles').insert({
        id: data.user.id,
        email,
        username: usernameBase,
        display_name: username.charAt(0).toUpperCase() + username.slice(1),
      });
      if (profileErr && !profileErr.message.includes('duplicate')) {
        return { error: profileErr.message };
      }
    }
    return { error: null };
  };

  const signIn = async (email: string, password: string) => {
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    return { error: null };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setBurrow(null);
    setMembership(null);
  };

  const refreshProfile = async () => {
    if (!user) return;
    await loadProfileAndBurrow(user.id, user.email);
  };

  const refreshBurrow = async () => {
    if (!user) return;
    await loadProfileAndBurrow(user.id, user.email);
  };

  return (
    <AuthContext.Provider
      value={{
        session,
        user,
        profile,
        burrow,
        membership,
        loading,
        error,
        signUp,
        signIn,
        signOut,
        refreshProfile,
        refreshBurrow,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
