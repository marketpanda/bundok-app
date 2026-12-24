import { useInfiniteQuery } from "@tanstack/react-query"
import { getMyClimbs } from "@/services/api/climbs"
import { useAuth } from "@/providers/AuthProvider"
import { climbKeys } from "@/lib/query-keys"


type UseMyClimbsOptions = {
    userId?: string | null
}

export function useMyClimbs({
    userId,
}: UseMyClimbsOptions) {

    const { getAccessToken, isSignedIn, isLoading } = useAuth()


    const query = useInfiniteQuery({
        queryKey: climbKeys.myClimbs(userId),
        initialPageParam: 0,
        queryFn: async({ pageParam, signal }) => {

            const accessToken = await getAccessToken()
            if (!accessToken) {
                throw new Error("Authentication required")
            }

            return getMyClimbs(
                accessToken,
                pageParam,
                signal
            )
        },

        getNextPageParam: (lastPage) =>
            lastPage.nextPage ?? undefined,

        enabled: !isLoading && isSignedIn && Boolean(userId),
        retry: false
    })

    const climbs =
        query.data?.pages.flatMap(
            (page) => page.climbs
        ) ?? []
    return {
        ...query,
        climbs
    }
}