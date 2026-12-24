import { climbKeys } from "@/lib/query-keys"
import { useAuth } from "@/providers/AuthProvider"
import { getClimbById } from "@/services/api/climbs"
import type { ClimbListDto } from "@/types/climb"
import { useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query"


type UseClimbDetailsOptions = {
    climbId: string | undefined
    userId: string | null
}

export function useClimbDetails({
    climbId,
    userId
}: UseClimbDetailsOptions) {
    const { getAccessToken, isSignedIn, isLoading } = useAuth()
    const queryClient = useQueryClient()
    const listKey = climbKeys.myClimbs(userId)

    return useQuery({
        queryKey: climbKeys.detail(userId, climbId),
        queryFn: async ({ signal }) => {
            const accessToken = await getAccessToken()
            if (!accessToken) throw new Error("Please sign in again")
            if (!climbId) throw new Error("Missing climb ID")
            return getClimbById(accessToken, climbId, signal)
        },
        // List responses contain complete records. Only reuse this account's data.
        initialData: () => {
            if (!isSignedIn || !userId || !climbId) return undefined
            return queryClient
                .getQueryData<InfiniteData<ClimbListDto>>(listKey)
                ?.pages.flatMap((page) => page.climbs)
                .find((climb) => climb.id === climbId)
        },
        initialDataUpdatedAt: () =>
            queryClient.getQueryState(listKey)?.dataUpdatedAt,
        enabled: Boolean(
            isSignedIn &&
            !isLoading &&
            userId &&
            climbId
        ),
        staleTime: 60 * 1000,
        retry: false
    })
}
