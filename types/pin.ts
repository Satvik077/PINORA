export type PinId = number | string;

export type Pin = {
  id: PinId;
  title: string;
  description: string;
  creator: string;
  category: string;
  image: string;
  ratio: number;
  unoptimized?: boolean;
};

export type PinView = "discover" | "saved";
