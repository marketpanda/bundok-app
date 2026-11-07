/** Proposed photo metadata view; current climb responses contain signed URL strings. */
export interface ClimbPhotoDto {
  id: string;
  climbId: string;
  url: string;
  thumbnailUrl: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
  createdAt: string;
}

/** Current PUT /me/climbs/:id/photo payload (prepared JPEG data URL). */
export interface PutClimbPhotoDto {
  photo: string;
}
