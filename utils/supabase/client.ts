"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types/database.types";
import { getSupabaseConfig } from "@/utils/supabase/config";

export function createClient() {
  const { supabaseUrl, publishableKey } = getSupabaseConfig();
  return createBrowserClient<Database>(supabaseUrl, publishableKey, {
    auth: {
      detectSessionInUrl: false,
    },
  });
}
