import type { ClimbListDto } from "@/types/climb";
import { apiClient } from "./client";


export function getMyClimbs(
    accessToken: string,
    page: number,
    signal?: AbortSignal
): Promise<ClimbListDto> {
    return apiClient<ClimbListDto>(
        `/me/climbs?page=${page}&limit=100`,
        {
            method: "GET",
            accessToken,
            signal
        }
    )
}
