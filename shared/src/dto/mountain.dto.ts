/** Proposed catalogue view; no catalogue HTTP endpoint is implemented yet. */
export interface MountainDto {
  id: string;
  slug: string;
  name: string;
  province: string;
  region: string | null;
  elevationMasl: number | null;
  latitude: number | null;
  longitude: number | null;
  difficulty: number | null;
  description: string | null;
  coverImageUrl: string | null;
  trails: MountainTrailDto[];
}

export interface MountainTrailDto {
  id: string;
  mountainId: string;
  name: string;
  difficulty: number | null;
  distanceKm: number | null;
  elevationGainM: number | null;
}
