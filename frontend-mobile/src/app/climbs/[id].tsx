
import { useAuth } from "@/providers/AuthProvider"
import { useLocalSearchParams, useRouter } from "expo-router"
import { jwtDecode } from "jwt-decode"
import { useMemo, useState } from "react"
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, Button, RefreshControl, Pressable, Alert } from "react-native"


import {
    AmbangegColors as colors,
    AmbangegSpacing as spacing,
    AmbangegRadius as radius
} from "@/constants/ambangeg-theme"
import { formatClimbDate } from "@/utils/format-date"
import { formatDisplayMountainName, formatMountainName } from "@/utils/format-mountain-name"
import { useClimbDetails } from "@/hooks/useClimbDetails"
import { useQueryClient } from "@tanstack/react-query"
import { climbKeys } from "@/lib/query-keys"
import { useDeleteClimb } from "@/hooks/useDeleteClimb"

type IdentityClaims = {
    sub?: string
}

export default function ClimbsDetailsScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()

    const {
        session,
        isLoading: isAuthLoading,
        isSignedIn
    } = useAuth()

    const router = useRouter()

    const [refreshing, setRefreshing] = useState(false)

    const userId = useMemo(() => {
        if (!session?.idToken) return null
        try {
            const claims = jwtDecode<IdentityClaims>(
                session.idToken
            )
            return claims.sub ?? null
        } catch {
            return null
        }
    }, [session])

    const {
        data: climb,
        isLoading: isClimbLoading,
        isError,
        error,
        refetch
    } = useClimbDetails({ climbId: id, userId })

    const deleteMutation = useDeleteClimb({
        userId: userId ?? "",
        climbId: id ?? ""
    })

    const handleDelete = () => {
        if (!climb || !userId || !id || deleteMutation.isPending) {
            return
        }

        Alert.alert(
            "Delete climb?",
            "This will permanently delete your climb record. This action cannot be undone",
            [
                {
                    text: "Cancel",
                    style: "cancel"
                },
                {
                    text: "Delete",
                    style: "destructive",
                    onPress: async () => {
                        try {
                            await deleteMutation.mutateAsync()
                            router.replace("/my-climbs")
                        } catch (error) {
                            Alert.alert(
                                "Delete failed",
                                error instanceof Error
                                    ? error.message
                                    : "Please try again"
                            )
                        }
                    }
                }
            ]
        )
    }

    const queryClient = useQueryClient()



    if (isAuthLoading || (isSignedIn && Boolean(userId) && isClimbLoading)) {
        return (
            <View style={styles.center}>
                <ActivityIndicator
                    size="large"
                    color={colors.primary}
                />
                <Text>Loading climb details...</Text>
            </View>
        )
    }

    if (!isSignedIn) {
        return (
            <View style={styles.center}>
                <Text>Sign in to view your climb details</Text>
            </View>
        )
    }

    if (!userId) {
        return (
            <View style={styles.center}>
                <Text>Unable to identify your Cognito user</Text>
            </View>
        )
    }

    if (isError && !climb) {
        return (
            <View style={styles.center}>
                <Text>Could not load climb details</Text>
                <Text style={{ color: colors.textSecondary }}>
                    {error instanceof Error
                        ? error.message
                        : "Unknown error"
                    }
                </Text>
                <Button
                    title="Try again"
                    onPress={() => void refetch()}
                />
            </View>
        )
    }
    if (!climb) {
        return (
            <View style={styles.center}>
                <Text>Climb record not found</Text>
            </View>
        )
    }


    const mountainNames = formatDisplayMountainName(
        climb.name && !climb.name.includes("{name}")
            ? climb.name
            : formatMountainName(climb.slug)
    )

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            refreshControl={
                <RefreshControl
                    refreshing={refreshing}
                    onRefresh={async () => {
                        if (refreshing) return
                        setRefreshing(true)

                        try {
                            const result = await refetch()
                            if (result.isSuccess && userId) {
                                await queryClient.invalidateQueries({
                                    queryKey: climbKeys.myClimbs(userId),
                                    refetchType: "none"
                                })
                            }
                        } finally {
                            setRefreshing(false)
                        }
                    }}

                    colors={[colors.primary]}
                    tintColor={colors.primary}
                />
            }
        >
            {isError && (
                <View style={styles.card}>
                    <Text style={{ color: colors.textSecondary }}>
                        Showing saved details. {error instanceof Error
                            ? error.message
                            : "Could not refresh this climb."}
                    </Text>
                    <Button title="Try again" onPress={() => void refetch()} />
                </View>
            )}
            <View style={styles.header}>
                <Text style={styles.headerEyebrow}>
                    MY CLIMB
                </Text>
                <Text style={styles.title}>
                    {mountainNames}
                </Text>
                <View style={styles.headerMetadata}>
                    <Text style={styles.headerMetaText}>
                        {formatClimbDate(climb.climbedOn)}
                    </Text>
                    <Text style={styles.headerMetaSeparator}>
                        •
                    </Text>
                    <Text style={styles.headerMetaText}>
                        {climb.targets.length}{" "}
                        {climb.targets.length === 1 ? "target" : "targets"}
                    </Text>
                </View>
                {climb.isGroup && (
                    <View style={styles.groupBadge}>
                        <Text style={styles.groupBadgeText}>Group climb</Text>
                    </View>
                )}

            </View>
            <View style={styles.editAction}>
                <Pressable
                    style={({ pressed }) => [
                        styles.editButton,
                        pressed && { opacity: 0.7 },
                    ]}
                    onPress={() => {
                        router.push({
                            pathname: "/climbs/edit/[id]",
                            params: { id: climb.id }
                        })
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Edit ${climb.name}`}
                >
                    <Text style={styles.editButtonText}>
                        Edit Climb
                    </Text>

                </Pressable>

            </View>

            <View style={styles.card}>
                <View style={styles.infoHeader}>
                    <Text style={styles.sectionTitle}>
                        Climb Information
                    </Text>

                    <View
                        style={[
                            styles.visibilityBadge,
                            climb.visibility === "PUBLIC"
                                ? styles.publicBadge
                                : styles.privateBadge,
                        ]}
                    >
                        <Text
                            style={[
                                styles.visibilityText,
                                climb.visibility === "PUBLIC"
                                    ? styles.publicText
                                    : styles.privateText,
                            ]}
                        >
                            {climb.visibility === "PUBLIC" ? "Public" : "Private"}
                        </Text>
                    </View>
                </View>

                <View style={styles.dateRow}>
                    <View style={styles.dateItem}>
                        <Text style={styles.label}>Climbed on</Text>
                        <Text style={styles.dateValue}>
                            {formatClimbDate(climb.climbedOn)}
                        </Text>
                    </View>

                    {climb.finishedOn && (
                        <View style={styles.dateItem}>
                            <Text style={styles.label}>Finished on</Text>
                            <Text style={styles.dateValue}>
                                {formatClimbDate(climb.finishedOn)}
                            </Text>
                        </View>
                    )}
                </View>

                <View style={styles.infoDivider} />

                <View style={styles.infoRow}>
                    <View style={styles.infoText}>
                        <Text style={styles.label}>Summit status</Text>
                        <Text style={styles.value}>
                            {climb.summitNotReached
                                ? "Summit not reached"
                                : "No missed summit recorded"}
                        </Text>
                    </View>

                    <Text style={styles.statusIcon}>
                        {climb.summitNotReached ? "○" : "✓"}
                    </Text>
                </View>

                {climb.trailId && (
                    <>
                        <View style={styles.infoDivider} />

                        <View style={styles.infoText}>
                            <Text style={styles.label}>Trail</Text>
                            <Text style={styles.value}>
                                {climb.trailName ?? "Trail name unavailable"}
                            </Text>
                        </View>
                    </>
                )}
            </View>

            <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                    Mountain Targets
                </Text>
                {climb.targets.map((target) => (
                    <View key={target.key} style={styles.target}>
                        <View style={styles.targetInfo}>
                            <Text style={styles.targetName}>
                                {formatMountainName(target.name)}
                            </Text>
                            {target.pointSlug && (
                                <Text style={styles.targetSubtitle}>
                                    {formatMountainName(target.pointSlug)}
                                </Text>
                            )}
                        </View>
                        <View
                            style={[
                                styles.statusBadge,
                                target.reached
                                    ? styles.reachedBadge
                                    : styles.notReachedBadge
                            ]}
                        >
                            <Text
                                style={[
                                    styles.statusText,
                                    target.reached
                                        ? styles.reachedText
                                        : styles.notReachedText
                                ]}
                            >
                                {target.reached ? "Reached" : "Not Reached"}
                            </Text>
                        </View>

                    </View>
                ))}

            </View>
            {!!climb.notes && (
                <View style={styles.card}>
                    <Text style={styles.sectionTitle}>
                        Climb Notes
                    </Text>

                    <Text style={styles.notes}>
                        {climb.notes}
                    </Text>
                </View>

            )}
            <View style={styles.deleteSection}>
                <Button
                    title={deleteMutation.isPending ? "Deleting... "  : "Delete Climb"}
                    color="#DC2626"
                    disabled={deleteMutation.isPending}
                    onPress={handleDelete}
                />
            </View>
        </ScrollView>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    content: {
        padding: spacing.xl,
        paddingBottom: spacing.xxl,
        gap: spacing.md
    },
    center: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: spacing.xl,
        gap: spacing.md,
        backgroundColor: colors.background

    },
    title: {
        fontSize: 24,
        fontWeight: "800",
        color: colors.primary,
        marginBottom: spacing.sm
    },
    card: {
        backgroundColor: colors.surface,
        padding: spacing.xl,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor: colors.border,
        gap: spacing.sm
    },
    sectionTitle: {
        fontSize: 19,
        fontWeight: "700",
        color: colors.primary,
        marginBottom: spacing.sm,
        flexShrink: 1
    },
    label: {
        fontSize: 13,
        color: colors.textSecondary,
    },
    value: {
        fontSize: 16,
        color: colors.text,
        marginBottom: spacing.sm
    },
    target: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: spacing.md,
        gap: spacing.md,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: colors.border
    },
    targetInfo: {
        flex: 1,
        gap: spacing.sm
    },
    targetName: {
        fontSize: 16,
        fontWeight: "600",
        color: colors.text
    },
    targetSubtitle: {
        fontSize: 12,
        color: colors.textSecondary
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: radius.full
    },
    reachedBadge: {
        backgroundColor: "#DCFCE7"
    },
    notReachedBadge: {
        backgroundColor: "#FEE2E2"
    },
    statusText: {
        fontSize: 12,
        fontWeight: "700"
    },
    reachedText: {
        color: "#166534"
    },
    notReachedText: {
        color: "#991B1B"
    },
    notes: {
        fontSize: 15,
        color: colors.text,
        lineHeight: 23
    },
    infoHeader: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: spacing.sm
    },
    visibilityBadge: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: radius.full
    },
    visibilityText: {
        fontSize: 12,
        fontWeight: "700"
    },
    publicBadge: {
        backgroundColor: "#DCFCE7"
    },
    publicText: {
        color: "#166534"
    },
    privateBadge: {
        backgroundColor: "#E5E7EB"
    },
    privateText: {
        color: "#374151"
    },
    dateRow: {
        flexDirection: "row",
        gap: spacing.md,
        paddingVertical: spacing.sm
    },
    dateItem: {
        flex: 1,
        gap: spacing.sm
    },
    dateValue: {
        fontSize: 15,
        fontWeight: "600",
        color: colors.text
    },
    infoDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.border
    },
    infoRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: spacing.md
    },
    infoText: {
        flex: 1,
        gap: spacing.sm
    },
    statusIcon: {
        fontSize: 24,
        fontWeight: "700",
        color: colors.primary
    },
    header: {
        gap: spacing.sm,
        paddingVertical: spacing.md,
    },
    headerEyebrow: {
        fontSize: 11,
        fontWeight: "700",
        letterSpacing: 1.5,
        color: colors.textSecondary
    },
    headerMetadata: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: spacing.sm
    },
    headerMetaText: {
        fontSize: 13,
        color: colors.textSecondary
    },
    headerMetaSeparator: {
        fontSize: 13,
        color: colors.textSecondary
    },
    groupBadge: {
        alignSelf: "flex-start",
        backgroundColor: colors.surface,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.full,
        paddingHorizontal: 12,
        paddingVertical: 6
    },
    groupBadgeText: {
        fontSize: 12,
        fontWeight: "600",
        color: colors.primary
    },
    editAction: {
        marginBottom: spacing.md
    },
    editButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.lg,
        paddingVertical: spacing.md,
        paddingHorizontal: spacing.lg,
        alignItems: "center"
    },
    editButtonText: {
        color: colors.background,
        fontSize: 16,
        fontWeight: "700"
    },
    deleteSection: {
        marginTop: spacing.lg,
        marginBottom: spacing.xl
    }

})
