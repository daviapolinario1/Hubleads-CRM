import { createClient } from "@supabase/supabase-js";

/**
 * 🛠️ Supabase Client Initialization with Safe Lazy Loading
 * This configuration prepares the application for Supabase integration, keeping sensitive keys protected
 * and fallback gracefully when environment variables are not yet populated.
 */

let supabaseClientInstance: any = null;

export function getSupabaseClient() {
  if (supabaseClientInstance) {
    return supabaseClientInstance;
  }

  // Accessing env variables safely supporting both client (Vite) and server environments
  const envSource = typeof process !== 'undefined' && process.env ? process.env : (import.meta as any).env || {};
  const supabaseUrl = envSource.SUPABASE_URL || envSource.VITE_SUPABASE_URL;
  const supabaseKey = envSource.SUPABASE_ANON_KEY || envSource.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.warn(
      "⚠️ Supabase credentials missing (SUPABASE_URL and SUPABASE_ANON_KEY). " +
      "Configure them in your environment settings/variable system or .env file."
    );
    return null;
  }

  try {
    // Standard Supabase JS SDK client helper
    supabaseClientInstance = createClient(supabaseUrl, supabaseKey);
    return supabaseClientInstance;
  } catch (error) {
    console.error("❌ Failed to initialize Supabase client:", error);
    return null;
  }
}
