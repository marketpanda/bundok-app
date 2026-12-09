import type { MountainDto } from "./mountain.dto.js";

/** Proposed card and summary views; no summary HTTP endpoint is implemented yet. */
export interface MountainCardDto
  extends Pick<MountainDto,
    | "id"
    | "slug"
    | "name"
    | "province"
    | "elevationMasl"
    | "coverImageUrl"
  > {
    climbCount: number,
    lastClimbedOn: string | null
  }

export type { MyClimbsSummaryDto } from "./my-climbs-summary.dto.js";
