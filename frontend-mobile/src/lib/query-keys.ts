export const climbKeys = {
    all:["climbs"] as const,
    myClimbs: (userId: string | null | undefined) =>
        ["my-climbs", userId] as const,
    detail: (
        userId: string | null,
        climbId: string | undefined
    ) => ["climb-details", userId, climbId] as const,
}