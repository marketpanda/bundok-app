import { useAuth } from "@/providers/AuthProvider"
import { getClimbById } from "@/services/api/climbs"
import { useQuery } from "@tanstack/react-query"


type UseClimbDetailsOptions = {
    climbId: string | undefined
    userId: string | null
}

export function useClimbDetails({
    climbId,
    userId
}: UseClimbDetailsOptions) {
    const { session, isSignedIn } = useAuth()

    return useQuery({
        queryKey: ["climb-details", userId, climbId],
        queryFn: ({ signal }) =>
            getClimbById(
                session!.accessToken,
                climbId!,
                signal
            ),
        enabled: Boolean(
            isSignedIn &&
            session?.accessToken &&
            userId &&
            climbId
        ),
        staleTime: 60 * 1000,
        retry: false
    })
}