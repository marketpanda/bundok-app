import { cacheSavedClimb } from "@/lib/climb-cache"
import { useAuth } from "@/providers/AuthProvider"
import { updateClimb, type UpdateClimbInput } from "@/services/api/climbs"
import { useMutation, useQueryClient } from "@tanstack/react-query"

type UseUpdateClimbOptions = {
    userId: string
    climbId: string
}
export function useUpdateClimb({
    userId,
    climbId
}: UseUpdateClimbOptions) {
    const { getAccessToken } = useAuth()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async (input: UpdateClimbInput) => {
            const accessToken = await getAccessToken()
            if (!accessToken) {
                throw new Error("You must be signed in to update a climb.")
            }

            return updateClimb(
                accessToken,
                climbId,
                input
            )
        },
        // The PATCH response is the saved record. Do not make a successful
        // save depend on another network request or overwrite the edit form.
        onSuccess: (saved) => cacheSavedClimb(queryClient, userId, saved),
        retry: false,
    })
}
