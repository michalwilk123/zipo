-- Supabase Database Schema for ZIPA
-- Execute this SQL in your Supabase SQL Editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================================================
-- USER PROFILES WITH ROLES
-- =============================================================================

-- User roles enum type
CREATE TYPE user_role AS ENUM ('viewer', 'editor');

-- User profiles table (extends auth.users)
-- Role is NULL by default (no access), set via Supabase admin panel
CREATE TABLE user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Users can read own profile" ON user_profiles;
DROP POLICY IF EXISTS "Service role can manage profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;

-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON user_profiles 
  FOR SELECT 
  USING (auth.uid() = id);

-- Users can update their own profile (but not role - that's admin only)
CREATE POLICY "Users can update own profile" ON user_profiles 
  FOR UPDATE 
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM user_profiles WHERE id = auth.uid()));

-- Service role (admin) can manage all profiles
CREATE POLICY "Service role can manage profiles" ON user_profiles 
  FOR ALL 
  USING (auth.role() = 'service_role');

-- Drop existing trigger and function if they exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();

-- Auto-create profile with 'NULL' role when user signs up
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.user_profiles (id, role, created_at, updated_at)
  VALUES (NEW.id, NULL, NOW(), NOW());
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create user profile for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION handle_new_user();

-- Helper function to get current user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role 
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.user_profiles WHERE id = auth.uid();
$$ LANGUAGE sql STABLE;

-- Helper function to check if user has viewer access (viewer or editor)
CREATE OR REPLACE FUNCTION has_viewer_access()
RETURNS BOOLEAN 
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = auth.uid() AND role IS NOT NULL
  );
$$ LANGUAGE sql STABLE;

-- Helper function to check if user has editor access
CREATE OR REPLACE FUNCTION has_editor_access()
RETURNS BOOLEAN 
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = auth.uid() AND role = 'editor'
  );
$$ LANGUAGE sql STABLE;

-- =============================================================================
-- BUILDING DATA TABLES
-- =============================================================================

-- Buildings table with JSONB floors (matches IndexedDB structure)
CREATE TABLE buildings (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  coordinates DOUBLE PRECISION[] NOT NULL, -- [lat, lng]
  floors JSONB NOT NULL DEFAULT '[]',
  author_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for better query performance
DROP INDEX IF EXISTS idx_buildings_author_id;
DROP INDEX IF EXISTS idx_buildings_updated_at;
DROP INDEX IF EXISTS idx_user_profiles_role;

CREATE INDEX idx_buildings_author_id ON buildings(author_id);
CREATE INDEX idx_buildings_updated_at ON buildings(updated_at DESC);
CREATE INDEX idx_user_profiles_role ON user_profiles(role);

-- =============================================================================
-- ROW LEVEL SECURITY FOR BUILDINGS
-- =============================================================================

ALTER TABLE buildings ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Viewers and editors can read buildings" ON buildings;
DROP POLICY IF EXISTS "Editors can insert buildings" ON buildings;
DROP POLICY IF EXISTS "Editors can update own buildings" ON buildings;
DROP POLICY IF EXISTS "Editors can delete own buildings" ON buildings;

-- Viewers and editors can read all buildings
CREATE POLICY "Viewers and editors can read buildings" ON buildings 
  FOR SELECT 
  USING (has_viewer_access());

-- Editors can insert buildings
CREATE POLICY "Editors can insert buildings" ON buildings 
  FOR INSERT 
  WITH CHECK (
    has_editor_access() AND 
    (author_id IS NULL OR author_id = auth.uid())
  );

-- Editors can update their own buildings (or buildings with no author)
CREATE POLICY "Editors can update own buildings" ON buildings 
  FOR UPDATE 
  USING (
    has_editor_access() AND 
    (auth.uid() = author_id OR author_id IS NULL)
  ) 
  WITH CHECK (
    has_editor_access() AND 
    (auth.uid() = author_id OR author_id IS NULL)
  );

-- Editors can delete their own buildings (or buildings with no author)
CREATE POLICY "Editors can delete own buildings" ON buildings 
  FOR DELETE 
  USING (
    has_editor_access() AND 
    (auth.uid() = author_id OR author_id IS NULL)
  );

-- =============================================================================
-- GRANT PERMISSIONS
-- =============================================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- Grant permissions on tables
GRANT SELECT, INSERT, UPDATE, DELETE ON public.user_profiles TO authenticated;
GRANT SELECT ON public.user_profiles TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.buildings TO authenticated;
GRANT SELECT ON public.buildings TO anon;

-- Grant execute on functions
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_role() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION has_viewer_access() TO authenticated, anon;
GRANT EXECUTE ON FUNCTION has_editor_access() TO authenticated, anon;
