"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, UserPlus, AlertCircle, Loader2, LogOut } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const {
    signIn,
    signUp,
    signOut,
    user,
    role,
    loading: authLoading,
    error: authError,
  } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Redirect if already logged in with a valid role (using useEffect to avoid setState during render)
  useEffect(() => {
    if (!authLoading && user && role) {
      router.push("/");
    }
  }, [user, role, authLoading, router]);

  // Show loading state while checking authentication
  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-slate-600 mx-auto mb-2" />
          <p className="text-sm text-slate-600">Ładowanie...</p>
        </div>
      </div>
    );
  }

  // Don't render login form if user is logged in with a valid role (while redirecting)
  if (user && role) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      if (isSignUp) {
        const { error } = await signUp(email, password);
        if (error) {
          setError(error.message);
        } else {
          setSuccessMessage(
            "Konto utworzone! Sprawdź swoją skrzynkę e-mail, aby potwierdzić adres.",
          );
          setEmail("");
          setPassword("");
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          setError(error.message);
        }
        // Don't redirect here - let useEffect handle it after role check
      }
    } catch (err) {
      setError("Wystąpił nieoczekiwany błąd");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await signOut();
      // Clear local state
      setError(null);
      setSuccessMessage(null);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-900 mb-2">ZIPA</h1>
          <p className="text-sm text-slate-500 uppercase tracking-wider">
            Zintegrowany Informator Planów Obiektów
          </p>
        </div>

        {user ? (
          <div className="space-y-6">
            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-sm">
              <div className="flex gap-3">
                <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-medium text-yellow-800 mb-1">
                    Wymagane uprawnienia
                  </h3>
                  <p className="text-sm text-yellow-700">
                    {authError ||
                      "Twoje konto nie ma jeszcze przypisanych uprawnień. Skontaktuj się z administratorem, aby uzyskać dostęp."}
                  </p>
                  <p className="text-xs text-yellow-600 mt-2">
                    Zalogowano jako: <strong>{user.email}</strong>
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              disabled={isLoading}
              className="w-full py-2 px-4 bg-white border border-slate-300 text-slate-700 rounded-sm hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogOut className="w-4 h-4" />
              )}
              <span>Wyloguj się</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2 mb-6">
              <button
                onClick={() => {
                  setIsSignUp(false);
                  setError(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 px-4 rounded-sm transition-all ${
                  !isSignUp
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <LogIn className="w-4 h-4" />
                  <span>Zaloguj się</span>
                </div>
              </button>
              <button
                onClick={() => {
                  setIsSignUp(true);
                  setError(null);
                  setSuccessMessage(null);
                }}
                className={`flex-1 py-2 px-4 rounded-sm transition-all ${
                  isSignUp
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <div className="flex items-center justify-center gap-2">
                  <UserPlus className="w-4 h-4" />
                  <span>Zarejestruj się</span>
                </div>
              </button>
            </div>

            {(error || authError) && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-sm">
                <div className="flex items-center gap-2 text-red-700 text-sm">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{error || authError}</span>
                </div>
              </div>
            )}

            {successMessage && (
              <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-sm">
                <p className="text-green-700 text-sm">{successMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="email"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
                  placeholder="twoj.email@example.com"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-slate-700 mb-1"
                >
                  Hasło
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="w-full px-3 py-2 border border-slate-300 rounded-sm focus:outline-none focus:ring-1 focus:ring-slate-900 focus:border-slate-900"
                  placeholder="••••••••"
                />
              </div>

              {isSignUp && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-sm">
                  <p className="text-xs text-blue-700">
                    <strong>Info:</strong> Nowe konta otrzymują automatycznie
                    uprawnienia do przeglądania. Administrator może nadać
                    uprawnienia edytora.
                  </p>
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2 px-4 bg-slate-900 text-white rounded-sm hover:bg-slate-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>
                      {isSignUp ? "Rejestrowanie..." : "Logowanie..."}
                    </span>
                  </>
                ) : (
                  <span>{isSignUp ? "Zarejestruj się" : "Zaloguj się"}</span>
                )}
              </button>
            </form>
          </>
        )}

        <div className="mt-6 text-center">
          <p className="text-xs text-slate-500">
            System informacji o budynkach dla służb ratunkowych
          </p>
        </div>
      </div>
    </div>
  );
}
