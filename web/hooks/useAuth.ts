import { useState, useEffect } from "react";
import type { User, AuthError } from "@supabase/supabase-js";
import { supabase, type UserRole } from "@/lib/supabase";

interface AuthState {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  error: string | null;
}

export function useAuth() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    loading: true,
    error: null,
  });

  // Fetch user role from user_profiles table
  const fetchUserRole = async (userId: string): Promise<UserRole | null> => {
    try {
      const { data, error } = await supabase
        .from("user_profiles")
        .select("role")
        .eq("id", userId)
        .maybeSingle(); // Use maybeSingle() instead of single() to handle 0 rows

      if (error) {
        console.error("Error fetching user role:", error);
        return null;
      }

      // If no profile exists or role is null
      if (!data || data.role === null) {
        return null;
      }

      return data.role;
    } catch (error) {
      console.error("Error fetching user role:", error);
      return null;
    }
  };

  // Initialize auth state and listen for changes
  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserRole(session.user.id).then((role) => {
          setAuthState({
            user: session.user,
            role,
            loading: false,
            error: role
              ? null
              : "Twoje konto nie ma jeszcze przypisanych uprawnień. Skontaktuj się z administratorem, aby uzyskać dostęp.",
          });
        });
      } else {
        setAuthState({
          user: null,
          role: null,
          loading: false,
          error: null,
        });
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session?.user) {
        const role = await fetchUserRole(session.user.id);
        setAuthState({
          user: session.user,
          role,
          loading: false,
          error: role
            ? null
            : "Twoje konto nie ma jeszcze przypisanych uprawnień. Skontaktuj się z administratorem, aby uzyskać dostęp.",
        });
      } else {
        setAuthState({
          user: null,
          role: null,
          loading: false,
          error: null,
        });
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Sign in with email and password
  const signIn = async (
    email: string,
    password: string,
  ): Promise<{ error: AuthError | null }> => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        setAuthState((prev) => ({ ...prev, error: error.message }));
        return { error };
      }

      return { error: null };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      setAuthState((prev) => ({ ...prev, error: message }));
      return { error: error as AuthError };
    }
  };

  // Sign up with email and password
  const signUp = async (
    email: string,
    password: string,
  ): Promise<{ error: AuthError | null }> => {
    try {
      const { error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        setAuthState((prev) => ({ ...prev, error: error.message }));
        return { error };
      }

      return { error: null };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      setAuthState((prev) => ({ ...prev, error: message }));
      return { error: error as AuthError };
    }
  };

  // Sign out
  const signOut = async (): Promise<{ error: AuthError | null }> => {
    try {
      const { error } = await supabase.auth.signOut();

      if (error) {
        setAuthState((prev) => ({ ...prev, error: error.message }));
        return { error };
      }

      setAuthState({
        user: null,
        role: null,
        loading: false,
        error: null,
      });

      return { error: null };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown error occurred";
      setAuthState((prev) => ({ ...prev, error: message }));
      return { error: error as AuthError };
    }
  };

  return {
    user: authState.user,
    role: authState.role,
    loading: authState.loading,
    error: authState.error,
    signIn,
    signUp,
    signOut,
  };
}
