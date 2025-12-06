import { createClient } from "@supabase/supabase-js";

// Get Supabase configuration from environment variables
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    "Supabase environment variables are not set. Authentication will not work.",
  );
}

// Create Supabase client with browser persistence
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

// Database types
export type UserRole = "viewer" | "editor";

export interface UserProfile {
  id: string;
  role: UserRole | null;
  created_at: string;
  updated_at: string;
}

export interface SupabaseBuilding {
  id: string;
  name: string;
  description: string | null;
  address: string;
  coordinates: number[]; // [lat, lng]
  floors: unknown; // JSONB - will be typed as Floor[] from Building type
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

