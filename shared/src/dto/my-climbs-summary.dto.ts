import type { MountainCardDto } from "./mountain-card.dto.js"


export interface MyClimbsSummaryDto {
    totalClimbs: number
    uniqueMountainsClimbed: number
    totalPhotos: number
    highestMountainClimbed: MountainCardDto | null
}
