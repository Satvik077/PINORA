import type { Pin } from "@/types/pin";
import type { Database } from "@/types/database.types";
import { createClient } from "@/utils/supabase/client";

type PublicPinRecord = Pick<
  Database["public"]["Tables"]["pins"]["Row"],
  "id" | "image_url" | "title" | "description" | "category" | "creator_name"
>;

export function mapPublicPin(pin: PublicPinRecord): Pin {
  return {
    id: pin.id,
    title: pin.title,
    description: pin.description,
    creator: pin.creator_name,
    category: pin.category,
    image: pin.image_url,
    ratio: 0.8,
    unoptimized: true,
  };
}

export async function fetchPublicPins(): Promise<Pin[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("pins")
    .select("id, image_url, title, description, category, creator_name")
    .eq("visibility", "public")
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return data.map(mapPublicPin);
}

export async function fetchReadablePinsByIds(pinIds: string[]): Promise<Pin[]> {
  if (pinIds.length === 0) {
    return [];
  }

  const supabase = createClient();
  const { data, error } = await supabase
    .from("pins")
    .select("id, image_url, title, description, category, creator_name")
    .in("id", pinIds);

  if (error) {
    throw error;
  }

  // RLS limits this result to public pins and pins owned by the current user.
  return data.map(mapPublicPin);
}
