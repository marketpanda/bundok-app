import { useMyClimbs } from "@/hooks/useMyClimbs"
import { useAuth } from "@/providers/AuthProvider"
import { useLocalSearchParams } from "expo-router"
import { jwtDecode } from "jwt-decode"
import { useMemo } from "react"
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from "react-native"


import {
    AmbangegColors as colors,
    AmbangegSpacing as spacing,
    AmbangegRadius as radius
} from "@/constants/ambangeg-theme"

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
        climbs,
        isLoading: isClimbsLoading,
        isError,
        error
    } = useMyClimbs({ userId})

    const climb = climbs.find((item) => item.id === id)

    if (isAuthLoading || (isSignedIn && isClimbsLoading)) {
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

    if (isError) {
        return (
            <View style={styles.center}>
                <Text>Could not load climb details</Text>
                <Text>
                    {error instanceof Error
                        ? error.message
                        : "Unknown error"
                    }
                </Text>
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

    const mountainNames =
        climb.targets.map((target) => target.name).join(", ") ||
        climb.slug



    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
        >
            <Text style={styles.title}>
                {mountainNames}
            </Text>
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                    Climb Information
                </Text>
                <Text style={styles.label}>Climbed on</Text>
                <Text style={styles.value}>{climb.climbedOn}</Text>

                {climb.finishedOn && (
                    <>
                        <Text style={styles.label}>Finished on</Text>
                        <Text style={styles.value}>
                            {climb.finishedOn}
                        </Text>
                    </>
                )}

                {climb.trailId && (
                    <>
                        <Text style={styles.label}>Trail ID</Text>
                        <Text style={styles.value}>
                            {climb.trailId}
                        </Text>
                    </>
                )}

                <Text style={styles.label}>Visibility</Text>
                <Text style={styles.value}>
                    {climb.visibility === "PUBLIC"
                        ? "Public"
                        : "Private"}
                </Text>
                <Text style={styles.label}>Summit status</Text>
                <Text style={styles.value}>
                    {climb.summitNotReached
                        ? "Summit not reached"
                        : "No missed summit recorded"
                    }
                </Text>
            </View>
            <View style={styles.card}>
                <Text style={styles.sectionTitle}>
                    Mountain Targets
                </Text>
                {climb.targets.map((target) => (
                    <View key={target.key} style={styles.target}>
                        <Text style={styles.targetName}>
                            {target.name}
                        </Text>
                        <Text style={styles.targetStatus}>
                            {target.reached
                                ? "Reached"
                                : "Not Reached"
                            }
                        </Text>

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
        marginBottom: spacing.sm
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
        paddingVertical: spacing.sm,
        gap: spacing.sm
    },
    targetName: {
        fontSize: 16,
        fontWeight: "600",
        color: colors.primary
    },
    targetStatus: {
        fontSize: 14,
        color: colors.textSecondary
    },
    notes: {
        fontSize: 15,
        color: colors.text,
        lineHeight: 23
    }
})
