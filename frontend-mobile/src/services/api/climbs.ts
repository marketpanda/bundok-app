import type { ClimbDto, ClimbListDto, CreateClimbDto } from "@/types/climb";
import { apiClient } from "./client";

export type UpdateClimbInput = {
    notes?: string,
    visibility?: "PUBLIC" | "PRIVATE"
}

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

export function getClimbById(
    accessToken: string,
    climbId: string,
    signal?: AbortSignal
): Promise<ClimbDto> {
    return apiClient<ClimbDto>(
        `/me/climbs/${encodeURIComponent(climbId)}`,
        {
            method: "GET",
            accessToken,
            signal
        }
    )
}

export function updateClimb(
    accessToken: string,
    climbId: string,
    input: UpdateClimbInput,
    signal?: AbortSignal
): Promise<ClimbDto> {
    return apiClient<ClimbDto>(
        `/me/climbs/${encodeURIComponent(climbId)}`,
        {
            method:"PATCH",
            accessToken,
            body: input,
            signal
        }
    )
}

export function deleteClimb(
    accessToken: string,
    climbId: string,
    signal?: AbortSignal
): Promise<void> {
    return apiClient<void>(
        `/me/climbs/${encodeURIComponent(climbId)}`,
        {
            method: "DELETE",
            accessToken,
            signal
        }
    )
}

export function createClimb(
    accessToken: string,
    input: CreateClimbDto,
    signal?: AbortSignal
): Promise<ClimbDto> {
    return apiClient<ClimbDto>(
        "/me/climbs", 
        {
            method: "POST",
            accessToken,
            body: input,
            signal
        }
    )
}