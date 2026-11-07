/** Derived display data, not a persisted table or an existing HTTP endpoint. */
export interface BagTagDto {
  id: string;
  mountainName: string;
  elevationMasl: number | null;
  trailName: string | null;
  climbedOn: string;
  coverImageUrl: string | null;
  climbId: string;
  mountainId: string;
}
