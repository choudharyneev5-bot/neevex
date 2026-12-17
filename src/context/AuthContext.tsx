import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { User, onIdTokenChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { ensureFirestoreUserProfile } from '../services/firestoreSync';
import { AdminUser } from '../types/models';

interface AuthContextValue {
  firebaseUser: User | null;
  dbUser: AdminUser | null;
  token: string | null;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<AdminUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const verifyBackendSession = useCallback(async (idToken: string) => {
    const res = await fetch('/api/auth/session', {
      headers: {
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Failed to verify session.');
    }
    const data = await res.json();
    setDbUser(data.user);
    return data.user as AdminUser;
  }, []);

  useEffect(() => {
    const unsub = onIdTokenChanged(auth, async (user) => {
      if (!user) {
        setFirebaseUser(null);
        setToken(null);
        setDbUser(null);
        setLoading(false);
        return;
      }

      try {
        const idToken = await user.getIdToken();
        setFirebaseUser(user);
        setToken(idToken);
        await verifyBackendSession(idToken);
        void ensureFirestoreUserProfile();
        setAuthError(null);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Authentication verification failed.');
      } finally {
        setLoading(false);
      }
    });

    return () => unsub();
  }, [verifyBackendSession]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    setLoading(true);
    try {
      const credential = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await credential.user.getIdToken();
      setFirebaseUser(credential.user);
      setToken(idToken);
      const synced = await verifyBackendSession(idToken);
      void ensureFirestoreUserProfile();
      if (synced.role !== 'admin') {
        setAuthError('Your Google account is signed in, but does not have Admin permissions.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setLoading(false);
    }
  }, [verifyBackendSession]);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
    setFirebaseUser(null);
    setToken(null);
    setDbUser(null);
    setAuthError(null);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!auth.currentUser) return;
    const freshToken = await auth.currentUser.getIdToken(true);
    setToken(freshToken);
    await verifyBackendSession(freshToken);
  }, [verifyBackendSession]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        dbUser,
        token,
        loading,
        authError,
        signInWithGoogle,
        signOut,
        refreshSession,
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
