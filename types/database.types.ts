export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          avatar_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pins: {
        Row: {
          id: string;
          owner_id: string;
          image_url: string;
          storage_path: string | null;
          source_pin_id: string | null;
          title: string;
          description: string;
          category: string;
          creator_name: string;
          visibility: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          image_url: string;
          storage_path?: string | null;
          source_pin_id?: string | null;
          title: string;
          description?: string;
          category: string;
          creator_name?: string;
          visibility?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          image_url?: string;
          storage_path?: string | null;
          source_pin_id?: string | null;
          title?: string;
          description?: string;
          category?: string;
          creator_name?: string;
          visibility?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      boards: {
        Row: {
          id: string;
          owner_id: string;
          name: string;
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          name: string;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          name?: string;
          description?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      board_pins: {
        Row: {
          board_id: string;
          pin_id: string;
          created_at: string;
        };
        Insert: {
          board_id: string;
          pin_id: string;
          created_at?: string;
        };
        Update: {
          board_id?: string;
          pin_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "board_pins_board_id_fkey";
            columns: ["board_id"];
            isOneToOne: false;
            referencedRelation: "boards";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "board_pins_pin_id_fkey";
            columns: ["pin_id"];
            isOneToOne: false;
            referencedRelation: "pins";
            referencedColumns: ["id"];
          },
        ];
      };
      saved_pins: {
        Row: {
          user_id: string;
          pin_id: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          pin_id: string;
          created_at?: string;
        };
        Update: {
          user_id?: string;
          pin_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "saved_pins_pin_id_fkey";
            columns: ["pin_id"];
            isOneToOne: false;
            referencedRelation: "pins";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
