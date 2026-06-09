export type UserLocation = {
  userId: string;
  lat: number;
  lng: number;
  label: string;
  updatedAt: number;
};

export type LocationUpdatePayload = {
  userId: string;
  lat: number;
  lng: number;
  label?: string;
};
