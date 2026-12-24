import type { InfiniteData, QueryClient } from "@tanstack/react-query";
import type { ClimbDto, ClimbListDto } from "@/types/climb";
import { climbKeys } from "./query-keys";

export function cacheSavedClimb(queryClient: QueryClient, userId: string, saved: ClimbDto) {
    queryClient.setQueryData(climbKeys.detail(userId, saved.id), saved)
    queryClient.setQueryData<InfiniteData<ClimbListDto>>(
        climbKeys.myClimbs(userId),
        (current) => current && ({
            ...current,
            pages: current.pages.map((page) => ({
                ...page,
                climbs: page.climbs.map((climb) => climb.id === saved.id ? saved : climb),
            })),
        })
    )
}

export async function invalidateClimbCache(
    queryClient: QueryClient,
    userId: string,
    climbId?: string
) {
    await queryClient.invalidateQueries({
        queryKey: climbKeys.myClimbs(userId),
    })

    if (climbId) {
        await queryClient.invalidateQueries({
            queryKey: climbKeys.detail(userId, climbId),
        })
    }
}
