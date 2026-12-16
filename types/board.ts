import type { PinId } from "@/types/pin";

export type Board = {
  id: string;
  name: string;
  description: string;
  pinIds: PinId[];
  createdAt: string;
  updatedAt: string;
};

export type DatabaseBoard = {
  id: string;
  name: string;
  description: string;
  pinIds: string[];
  sourcePinMap: Record<string, string>;
  createdAt: string;
  updatedAt: string;
};

export type BoardSource = "local" | "database";
