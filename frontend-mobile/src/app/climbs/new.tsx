import { useCreateClimb } from "@/hooks/useCreateClimb"
import { useAuth } from "@/providers/AuthProvider"
import type { ClimbVisibility, CreateClimbDto } from "@/types/climb"
import { router, Stack } from "expo-router"
import { jwtDecode } from "jwt-decode"
import { useMemo, useState } from "react"
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native"
import { Alert, ScrollView, Text } from "react-native"
import {
    AmbangegColors as colors,
    AmbangegSpacing as spacing,
    AmbangegRadius as radius

} from "@/constants/ambangeg-theme"

type IdentityClaims = {
    sub?: string
}

export default function NewClimbScreen() {
    const { session, isSignedIn } = useAuth()

    const userId = useMemo(() => {
        if (!session?.idToken) return null
        try {
            return jwtDecode<IdentityClaims>(session.idToken).sub ?? null
        } catch {
            return null
        }
    }, [session?.idToken])

    const [slug, setSlug] = useState("")
    const [climbedOn, setClimbedOn] = useState("")
    const [notes, setNotes] = useState("")
    const [visibility, setVisibility] = useState<ClimbVisibility>("PRIVATE")

    const createMutation = useCreateClimb({
        userId: userId ?? ""
    })

    const handleSave = async () => {
        const cleanSlug = slug.trim().toLowerCase()
        const cleanDate = climbedOn.trim()

        if (!/^[a-z0-9-]{1,160}$/.test(cleanSlug)) {
            Alert.alert("Invalid mountain", "Enter a valid mountain slug.")
            return
        }

        const datePattern = /^\d{4}-\d{2}-\d{2}$/
        const parsedDate = new Date(`${cleanDate}T00:00:00Z`)

        if (
            !datePattern.test(cleanDate) ||
            Number.isNaN(parsedDate.getTime()) ||
            parsedDate.toISOString().slice(0, 10) !== cleanDate
        ) {
            Alert.alert(
                "Invalid date",
                "Use a valid date in YYYY-MM-DD format."
            )
            return
        }

        if (notes.length > 5000) {
            Alert.alert("Notes too long", "Notes must be at most 5,000 charaters.")
            return
        }

        if (!userId || !isSignedIn || createMutation.isPending) return

        const input: CreateClimbDto = {
            slug: cleanSlug,
            climbedOn: cleanDate,
            notes: notes.trim(),
            visibility
        }

        try {
            const saved = await createMutation.mutateAsync(input)
            router.replace({
                pathname: "/climbs/[id]",
                params: { id: saved.id }
            })
        } catch (error) {
            Alert.alert(
                "Could not add climb",
                error instanceof Error ? error.message : "Please try again"
            )
        }
    }

    return (
        <>
            <Stack.Screen options={{ title: "Add Climb " }} />
            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={styles.label}>Mountain slug</Text>
                <TextInput
                    style={styles.input}
                    value={slug}
                    onChangeText={setSlug}
                    placeholder="e.g. mt-pulag"
                    placeholderTextColor={colors.textSecondary}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!createMutation.isPending}
                />
                <Text style={styles.helper}>
                    Enter the exact mountain or group-itinerary slug from Ambangeg
                </Text>
                <Text style={styles.label}>Climbed on</Text>
                <TextInput
                    style={styles.input}
                    value={climbedOn}
                    onChangeText={setClimbedOn}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor={colors.textSecondary}
                    keyboardType="numbers-and-punctuation"
                    editable={!createMutation.isPending}
                />
                <Text style={styles.label}>Notes</Text>

                <TextInput
                    style={[styles.input, styles.notes]}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Write about your climb..."
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    textAlignVertical="top"
                    editable={!createMutation.isPending}
                />

                <Text style={styles.label}>Visibility</Text>
                <View style={styles.options}>
                    {(["PRIVATE", "PUBLIC"] as const).map((option) => (
                        <Pressable
                            key={option}
                            onPress={() => setVisibility(option)}
                            disabled={createMutation.isPending}
                            style={[
                                styles.option,
                                visibility === option && styles.selectedOption
                            ]}
                        >
                            <Text style={styles.optionText}>
                                {option === "PRIVATE" ? "Private" : "Public"}
                            </Text>

                        </Pressable>
                    ))}
                </View>
                {createMutation.isPending && (
                    <ActivityIndicator color={colors.primary} />
                )}
                <Pressable
                    onPress={() => void handleSave()}
                    disabled={!isSignedIn || !userId || createMutation.isPending}
                    style={[
                        styles.saveButton,
                        (!isSignedIn || !userId || createMutation.isPending) &&
                        styles.disabled,
                    ]}
                >
                    <Text style={styles.saveText}>
                        {createMutation.isPending ? "Saving..." : "Save Climb"}
                    </Text>

                </Pressable>


            </ScrollView>
        </>
    )
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background
    },
    content: {
        padding: spacing.xl,
        gap: spacing.md,
        paddingBottom: spacing.xxl
    },
    label: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.text
    },
    helper: {
        fontSize: 13,
        color: colors.textSecondary
    },
    input: {
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        backgroundColor: colors.surface,
        color: colors.text,
        fontSize: 15
    },
    notes: {
        minHeight: 120
    },
    options: {
        flexDirection: "row",
        gap: spacing.md
    },
    option: {
        flex: 1,
        padding: spacing.lg,
        borderWidth: 1,
        borderRadius: radius.lg,
        borderColor: colors.border,
        backgroundColor: colors.surface,
        alignItems: "center",
    },
    selectedOption: {
        borderWidth: 2,
        borderColor: colors.primary
    },
    optionText: {
        color: colors.text,
        fontWeight: "600"
    },
    saveButton: {
        backgroundColor: colors.primary,
        borderRadius: radius.lg,
        padding: spacing.lg,
        alignItems: "center",
        marginTop: spacing.md
    },
    saveText: {
        color: colors.background,
        fontSize: 16,
        fontWeight: "700"
    },
    disabled: {
        opacity: 0.5
    }
})