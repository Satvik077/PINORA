"use client";

import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { createClient } from "@/utils/supabase/client";

type AuthUser = {
  id: string;
  email: string | null;
};

export type AuthProfile = Pick<
  Database["public"]["Tables"]["profiles"]["Row"],
  "id" | "username" | "display_name" | "avatar_url"
>;

type AuthContextValue = {
  user: AuthUser | null;
  profile: AuthProfile | null;
  isLoading: boolean;
  isProfileLoading: boolean;
  error: string | null;
  profileError: string | null;
  refreshProfile: () => void;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function toAuthUser(user: User | null): AuthUser | null {
  return user ? { id: user.id, email: user.email ?? null } : null;
}

function getErrorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Unable to initialize Supabase authentication.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProfileLoading, setIsProfileLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileRefreshKey, setProfileRefreshKey] = useState(0);
  const clientRef = useRef<ReturnType<typeof createClient> | null>(null);
  const profileOwnerRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    void Promise.resolve().then(() => {
      if (!active) {
        return;
      }

      try {
        const supabase = createClient();
        clientRef.current = supabase;
        const {
          data: { subscription },
        } =         supabase.auth.onAuthStateChange((_event, session) => {
          if (active) {
            const nextUser = toAuthUser(session?.user ?? null);
            setUser(nextUser);
            if (nextUser?.id !== profileOwnerRef.current) {
              profileOwnerRef.current = nextUser?.id ?? null;
              setProfile(null);
              setProfileError(null);
              setIsProfileLoading(Boolean(nextUser));
            }
            setIsLoading(false);
            setError(null);
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch (caughtError) {
        setError(getErrorMessage(caughtError));
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe?.();
      clientRef.current = null;
    };
  }, []);

  const authenticatedUserId = user?.id ?? null;

  useEffect(() => {
    let active = true;

    if (isLoading || !authenticatedUserId) {
      return;
    }

    const profileUserId = authenticatedUserId;

    async function loadProfile() {
      try {
        const supabase = clientRef.current ?? createClient();
        const { data, error: profileLoadError } = await supabase
          .from("profiles")
          .select("id, username, display_name, avatar_url")
          .eq("id", profileUserId)
          .maybeSingle();

        if (profileLoadError) {
          throw profileLoadError;
        }

        if (!data) {
          throw new Error(
            "Your profile record is missing. Please contact support; this page cannot create profile records.",
          );
        }

        if (active) {
          setProfile(data);
          setProfileError(null);
        }
      } catch (caughtError) {
        if (active) {
          setProfile(null);
          setProfileError(getErrorMessage(caughtError));
        }
      } finally {
        if (active) {
          setIsProfileLoading(false);
        }
      }
    }

    void Promise.resolve().then(loadProfile);

    return () => {
      active = false;
    };
  }, [authenticatedUserId, isLoading, profileRefreshKey]);

  function refreshProfile() {
    setProfileError(null);
    setIsProfileLoading(true);
    setProfileRefreshKey((current) => current + 1);
  }

  async function signOut() {
    const supabase = clientRef.current ?? createClient();
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      throw signOutError;
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        profile: profile?.id === user?.id ? profile : null,
        isLoading,
        isProfileLoading,
        error,
        profileError,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
