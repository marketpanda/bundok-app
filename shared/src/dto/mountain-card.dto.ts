/** Proposed card and summary views; no summary HTTP endpoint is implemented yet. */
export interface MountainCardDto {
  id: string;
  slug: string;
  name: string;
  province: string;
  elevationMasl: number | null;
  coverImageUrl: string | null;
  climbCount: number;
  lastClimbedOn: string | null;
}

export interface MyClimbsSummaryDto {
  totalClimbs: number;
  uniqueMountainsClimbed: number;
  totalPhotos: number;
  highestMountainClimbed: MountainCardDto | null;
}
