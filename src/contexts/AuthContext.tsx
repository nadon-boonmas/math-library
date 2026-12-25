import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  consumeAuthReturnPath,
  fetchUserProfile,
  getUserSession,
  sendPasswordResetEmail,
  signInWithGoogle,
  signInWithPassword,
  signOutUser,
  signUpWithPassword,
  updateUserDisplayName,
  updateUserPassword,
} from '../lib/storageService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile, UserRole } from '../types';

export type AuthModalMode = 'login' | 'signup' | 'forgot' | 'update-password';

interface OpenAuthModalOptions {
  mode?: AuthModalMode;
  message?: string;
  onSuccess?: (user: UserProfile) => void;
}

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  authModalOpen: boolean;
  authModalMode: AuthModalMode;
  authModalMessage: string;
  profileModalOpen: boolean;
  openAuthModal: (options?: OpenAuthModalOptions) => void;
  closeAuthModal: () => void;
  setAuthModalMode: (mode: AuthModalMode) => void;
  openProfileModal: () => void;
  closeProfileModal: () => void;
  loginWithPassword: (
    email: string,
    password: string,
    demoRole?: UserRole
  ) => Promise<UserProfile>;
  registerWithPassword: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ user: UserProfile | null; needsEmailConfirmation: boolean }>;
  loginWithGoogle: (demoRole?: UserRole) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('login');
  const [authModalMessage, setAuthModalMessage] = useState('');
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const onSuccessRef = useRef<((u: UserProfile) => void) | null>(null);

  const restoreSavedHash = useCallback(() => {
    const saved = consumeAuthReturnPath();
    if (saved && saved.startsWith('#/') && window.location.hash !== saved) {
      window.location.hash = saved;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    getUserSession()
      .then((profile) => {
        if (mounted) {
          setUser(profile);
          if (profile) {
            restoreSavedHash();
          }
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((event, session) => {
        if (!mounted) return;

        if (event === 'PASSWORD_RECOVERY') {
          setAuthModalMode('update-password');
          setAuthModalMessage('กรุณาตั้งรหัสผ่านใหม่สำหรับบัญชีของคุณ');
          setAuthModalOpen(true);
        }

        if (session?.user) {
          // Defer DB lookup outside Supabase auth callback to avoid deadlocks
          window.setTimeout(() => {
            fetchUserProfile(session.user).then((profile) => {
              if (!mounted) return;
              setUser(profile);
              if (event === 'SIGNED_IN') {
                restoreSavedHash();
                if (onSuccessRef.current) {
                  const cb = onSuccessRef.current;
                  onSuccessRef.current = null;
                  cb(profile);
                }
              }
            });
          }, 0);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
        }
      });

      return () => {
        mounted = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      mounted = false;
    };
  }, [restoreSavedHash]);

  const openAuthModal = useCallback((options?: OpenAuthModalOptions) => {
    setAuthModalMode(options?.mode ?? 'login');
    setAuthModalMessage(options?.message ?? '');
    onSuccessRef.current = options?.onSuccess ?? null;
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalMessage('');
    onSuccessRef.current = null;
  }, []);

  const openProfileModal = useCallback(() => {
    setProfileModalOpen(true);
  }, []);

  const closeProfileModal = useCallback(() => {
    setProfileModalOpen(false);
  }, []);

  const finalizeLocalSuccess = useCallback((profile: UserProfile) => {
    setUser(profile);
    setAuthModalOpen(false);
    setAuthModalMessage('');
    if (onSuccessRef.current) {
      const cb = onSuccessRef.current;
      onSuccessRef.current = null;
      cb(profile);
    }
  }, []);

  const loginWithPassword = useCallback(
    async (email: string, password: string, demoRole: UserRole = 'user') => {
      const profile = await signInWithPassword(email, password, demoRole);
      finalizeLocalSuccess(profile);
      return profile;
    },
    [finalizeLocalSuccess]
  );

  const registerWithPassword = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await signUpWithPassword(email, password, displayName);
      if (result.user) {
        finalizeLocalSuccess(result.user);
      }
      return result;
    },
    [finalizeLocalSuccess]
  );

  const loginWithGoogle = useCallback(
    async (demoRole: UserRole = 'user') => {
      const profile = await signInWithGoogle(window.location.hash || '#/', demoRole);
      if (profile) {
        finalizeLocalSuccess(profile);
      }
    },
    [finalizeLocalSuccess]
  );

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(email);
  }, []);

  const changePassword = useCallback(async (newPassword: string) => {
    await updateUserPassword(newPassword);
    setAuthModalOpen(false);
    setAuthModalMessage('');
  }, []);

  const updateDisplayName = useCallback(
    async (displayName: string) => {
      if (!user) return;
      const updated = await updateUserDisplayName(user.id, displayName);
      if (updated) setUser(updated);
    },
    [user]
  );

  const logout = useCallback(async () => {
    await signOutUser();
    setUser(null);
    setProfileModalOpen(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin: user?.role === 'admin',
        authModalOpen,
        authModalMode,
        authModalMessage,
        profileModalOpen,
        openAuthModal,
        closeAuthModal,
        setAuthModalMode,
        openProfileModal,
        closeProfileModal,
        loginWithPassword,
        registerWithPassword,
        loginWithGoogle,
        requestPasswordReset,
        changePassword,
        updateDisplayName,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
