"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PenSquare, Database, Search, LogOut, LogIn } from "lucide-react";
import BuildingCard from "@/components/BuildingCard";
import { useBuildings } from "@/hooks/useBuildings";
import { useAuth } from "@/hooks/useAuth";

export default function Home() {
  const router = useRouter();
  const { user, role, loading: authLoading, signOut } = useAuth();
  const { buildings, isLoading, handleDeleteBuilding, handleLoadDatabase } =
    useBuildings();
  const [searchQuery, setSearchQuery] = useState("");

  const onDeleteBuilding = async (id: string) => {
    if (role !== "editor") {
      console.log("Tylko edytorzy mogą usuwać budynki");
      return;
    }
    if (!confirm("Czy na pewno chcesz usunąć ten budynek?")) {
      return;
    }

    try {
      await handleDeleteBuilding(id);
    } catch (error) {
      alert("Nie udało się usunąć budynku");
    }
  };

  const onLoadDatabase = async () => {
    // Require authentication for network operations
    if (!user || !role) {
      alert("Musisz być zalogowany z odpowiednimi uprawnieniami");
      router.push("/login");
      return;
    }

    try {
      await handleLoadDatabase();
    } catch (error) {
      alert("Nie udało się załadować bazy danych");
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      router.push("/login");
    } catch (error) {
      console.error("Sign out error:", error);
    }
  };

  // Filter buildings based on search query
  const filteredBuildings = useMemo(() => {
    if (!searchQuery.trim()) {
      return buildings;
    }

    const query = searchQuery.toLowerCase().trim();
    return buildings.filter((building) => {
      const nameMatch = building.name.toLowerCase().includes(query);
      const descriptionMatch =
        building.description?.toLowerCase().includes(query) || false;
      return nameMatch || descriptionMatch;
    });
  }, [buildings, searchQuery]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-slate-900 tracking-tight truncate">
                ZIPA
              </h1>
              <p className="text-[10px] uppercase tracking-wider text-slate-500 truncate font-medium mt-0.5">
                Zintegrowany Informator Planów Obiektów
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!authLoading && !user && (
                <button
                  onClick={() => router.push("/login")}
                  className="flex items-center gap-2 px-3 py-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-sm text-sm text-slate-700 transition-all shadow-sm"
                >
                  <LogIn className="w-4 h-4" />
                  <span className="hidden sm:inline font-medium">Zaloguj</span>
                </button>
              )}

              {!authLoading && user && (
                <>
                  {role && (
                    <button
                      onClick={onLoadDatabase}
                      disabled={isLoading}
                      className="flex items-center gap-2 px-3 py-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-sm text-sm text-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      title="Załaduj bazę danych"
                    >
                      <Database
                        className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`}
                      />
                      <span className="hidden sm:inline font-medium">
                        {isLoading ? "Ładowanie..." : "Załaduj"}
                      </span>
                    </button>
                  )}

                  {role === "editor" && (
                    <Link
                      href="/editor"
                      className="flex items-center gap-2 px-3 py-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-sm text-sm text-slate-700 transition-all shadow-sm"
                    >
                      <PenSquare className="w-4 h-4" />
                      <span className="hidden sm:inline font-medium">
                        Edytor
                      </span>
                    </Link>
                  )}

                  <button
                    onClick={handleSignOut}
                    className="flex items-center gap-2 px-3 py-2 border border-slate-200 hover:bg-slate-50 bg-white rounded-sm text-sm text-slate-700 transition-all shadow-sm"
                    title={`Wyloguj (${user.email})`}
                  >
                    <LogOut className="w-4 h-4" />
                    <span className="hidden sm:inline font-medium">
                      Wyloguj
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Search Bar */}
      <div className="bg-white border-b border-slate-200 shadow-sm z-0">
        <div className="max-w-lg mx-auto px-4 py-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 pointer-events-none group-focus-within:text-blue-500 transition-colors" />
            <input
              type="text"
              placeholder="Szukaj budynków po nazwie lub opisie..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-10 py-3 text-base bg-slate-50 border border-slate-200 text-slate-900 placeholder:text-slate-400 rounded-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-700 transition-colors w-5 h-5 flex items-center justify-center"
                aria-label="Wyczyść wyszukiwanie"
              >
                ✕
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className="max-w-lg mx-auto px-4 py-6 flex-1 w-full">
        {searchQuery && (
          <div className="mb-4">
            <span className="ml-2 text-xs normal-case font-normal">
              ({filteredBuildings.length} z {buildings.length})
            </span>
          </div>
        )}

        <div className="space-y-3">
          {filteredBuildings.map((building) => (
            <BuildingCard
              key={building.id}
              building={building}
              onDelete={role === "editor" ? onDeleteBuilding : undefined}
            />
          ))}
        </div>

        {filteredBuildings.length === 0 && buildings.length > 0 && (
          <div className="text-center py-12 text-slate-500">
            Nie znaleziono budynków pasujących do wyszukiwania.
          </div>
        )}

        {buildings.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            Brak budynków do wyświetlenia. Dodaj nowy budynek w edytorze.
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-lg mx-auto px-4 py-4 text-center">
          <p className="text-xs text-slate-400">
            System informacji o budynkach dla służb ratunkowych
          </p>
          {!authLoading && user && role && (
            <p className="text-xs text-slate-500 mt-1">
              Zalogowano: <strong>{user.email}</strong>
              <span className="ml-2 text-blue-600">
                ({role === "editor" ? "edytor" : "przeglądający"})
              </span>
            </p>
          )}
        </div>
      </footer>
    </div>
  );
}
