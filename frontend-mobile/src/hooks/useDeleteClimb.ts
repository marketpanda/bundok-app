import { climbKeys } from "@/lib/query-keys"
import { useAuth } from "@/providers/AuthProvider"
import { deleteClimb } from "@/services/api/climbs"
import type { ClimbListDto } from "@/types/climb"
import { type InfiniteData, useMutation, useQueryClient } from "@tanstack/react-query"

type UseDeleteClimbOptions = {
    userId: string
    climbId: string
}

export function useDeleteClimb({
    userId,
    climbId
}: UseDeleteClimbOptions) {
    const { getAccessToken } = useAuth()
    const queryClient = useQueryClient()

    return useMutation({
        mutationFn: async () => {
            const accessToken = await getAccessToken()
            if (!accessToken) {
                throw new Error("You must be signed in to delete a climb")
            }

            if (!userId || !climbId) {
                throw new Error("Missing climb information")
            }

            await deleteClimb(accessToken, climbId)
        },
        onSuccess: () => {
            // Remove the deleted record from the details cache
            queryClient.removeQueries({
                queryKey: climbKeys.detail(userId, climbId),
                exact: true
            })

            queryClient.setQueryData<InfiniteData<ClimbListDto>>(
                climbKeys.myClimbs(userId),
                (current) => {
                    if (!current) return current
                    return {
                        ...current,
                        pages: current.pages.map((page) => ({
                            ...page,
                            climbs: page.climbs.filter(
                                (climb) => climb.id !== climbId
                            )
                        }))
                    }
                    
                })

           
        },
        retry: false
    })
}