import { climbKeys } from "@/lib/query-keys"
import { useAuth } from "@/providers/AuthProvider"
import { createClimb } from "@/services/api/climbs"
import { CreateClimbDto } from "@/types/climb"
import { useMutation, useQueryClient } from "@tanstack/react-query"

type UseCreateClimbOptions = {
    userId: string
}

export function useCreateClimb({
    userId
}: UseCreateClimbOptions) {
    const { getAccessToken } = useAuth()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: CreateClimbDto) => {
            if (!userId) {
                throw new Error("Missing user information")
            }

            const accessToken = await getAccessToken()

            if (!accessToken) {
                throw new Error("You must be signed in to add a clibm")
            }

            return createClimb(accessToken, input)
        },
        onSuccess: (saved) => {
            // Cache the new climb for its details screen
            queryClient.setQueryData(
                climbKeys.detail(userId, saved.id),
                saved
            )

            // Refresh My Climbs to include the new record
            void queryClient.invalidateQueries({
                queryKey: climbKeys.myClimbs(userId),
                refetchType: "all"
            })
        },
        retry: false
    })

}