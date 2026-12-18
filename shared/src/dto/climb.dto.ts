export type ClimbVisibility = "PUBLIC" | "PRIVATE";

export interface ClimbTargetDto {
  key: string;
  mountainSlug: string;
  pointSlug: string | null;
  name: string;
  reached: boolean;
}

/** Current authenticated journal response. Dates are YYYY-MM-DD. */
export interface ClimbDto {
  id: string;
  slug: string;
  name: string;
  isGroup: boolean;
  targets: ClimbTargetDto[];
  trailId: string | null;
  trailName: string | null;
  climbedOn: string;
  finishedOn: string | null;
  notes: string;
  summitNotReached: boolean;
  visibility: ClimbVisibility;
  pinned: boolean;
  pinSlot: number | null;
  /** Temporary signed S3 URLs; never persist these as object keys. */
  photos: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateClimbDto {
  /** Mountain slug or verified group-itinerary slug. Ownership comes from Cognito. */
  slug: string;
  climbedOn: string;
  finishedOn?: string | null;
  trailId?: string | null;
  notes?: string;
  summitNotReached?: boolean;
  visibility?: ClimbVisibility;
  reachedTargetKeys?: string[];
}

export type UpdateClimbDto = Partial<CreateClimbDto>;

export interface ClimbListDto {
  climbs: ClimbDto[];
  nextPage: number | null;
}

export interface UpdateClimbPinsDto {
  climbIds: string[];
}

export interface ClimbPinsDto {
  pinnedIds: string[];
}
