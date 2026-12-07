import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
} from 'firebase/auth';
import type { SessionUser } from '../types';
import {
  demoModeEnabled,
  firebaseAuth,
  firebaseConfigurationError,
  firebaseConfigured,
} from '../lib/firebase';

const DEMO_USER_KEY = 'marketmate.demo.user';

interface AuthContextValue {
  user: SessionUser | null;
  loading: boolean;
  isDemoMode: boolean;
  authAvailable: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendResetEmail: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readDemoUser(): SessionUser | null {
  const saved = localStorage.getItem(DEMO_USER_KEY);
  if (!saved) return null;
  try {
    const user = JSON.parse(saved) as SessionUser;
    return user.uid && user.email
      ? { ...user, emailVerified: true, isDemo: true }
      : null;
  } catch {
    localStorage.removeItem(DEMO_USER_KEY);
    return null;
  }
}

function toSessionUser(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
}): SessionUser {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName ?? user.email?.split('@')[0] ?? 'there',
    emailVerified: true,
    isDemo: false,
  };
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<SessionUser | null>(() =>
    !firebaseAuth && demoModeEnabled ? readDemoUser() : null,
  );
  const [loading, setLoading] = useState(Boolean(firebaseAuth));

  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, (firebaseUser) => {
      setUser(
        firebaseUser?.emailVerified ? toSessionUser(firebaseUser) : null,
      );
      setLoading(false);
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (firebaseAuth) {
      const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      if (!credential.user.emailVerified) {
        try {
          await sendEmailVerification(credential.user);
        } finally {
          await firebaseSignOut(firebaseAuth);
        }
        throw new Error('Verify your email address before signing in. A new link has been sent.');
      }
      return;
    }
    if (!demoModeEnabled) {
      throw new Error(
        firebaseConfigurationError
          ? 'Firebase configuration is incomplete. Check the frontend environment variables.'
          : 'Authentication is unavailable. Configure Firebase before signing in.',
      );
    }
    if (password.length < 6) throw new Error('Use at least 6 characters for the demo password.');
    const demoUser: SessionUser = {
      uid: `demo-${email.toLowerCase()}`,
      email,
      displayName: email.split('@')[0] || 'there',
      emailVerified: true,
      isDemo: true,
    };
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    if (firebaseAuth) {
      const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      await updateProfile(credential.user, { displayName: name });
      await sendEmailVerification(credential.user);
      await firebaseSignOut(firebaseAuth);
      return;
    }
    if (!demoModeEnabled) {
      throw new Error(
        firebaseConfigurationError
          ? 'Firebase configuration is incomplete. Check the frontend environment variables.'
          : 'Authentication is unavailable. Configure Firebase before creating an account.',
      );
    }
    if (password.length < 6) throw new Error('Use at least 6 characters for the demo password.');
    const demoUser: SessionUser = {
      uid: `demo-${email.toLowerCase()}`,
      email,
      displayName: name,
      emailVerified: true,
      isDemo: true,
    };
    localStorage.setItem(DEMO_USER_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const signOut = useCallback(async () => {
    if (firebaseAuth) {
      await firebaseSignOut(firebaseAuth);
    } else {
      localStorage.removeItem(DEMO_USER_KEY);
      setUser(null);
    }
  }, []);

  const sendResetEmail = useCallback(async (email: string) => {
    if (!firebaseAuth) {
      throw new Error('Password reset requires Firebase setup. Demo accounts use local browser data.');
    }
    await sendPasswordResetEmail(firebaseAuth, email);
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isDemoMode: !firebaseConfigured && demoModeEnabled,
      authAvailable: firebaseConfigured || demoModeEnabled,
      signIn,
      register,
      signOut,
      sendResetEmail,
    }),
    [user, loading, signIn, register, signOut, sendResetEmail],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
