import { useClimbDetails } from "@/hooks/useClimbDetails"
import { useUpdateClimb } from "@/hooks/useUpdateClimb"
import { useAuth } from "@/providers/AuthProvider"
import { router, Stack, useLocalSearchParams, useNavigation } from "expo-router"
import { jwtDecode } from "jwt-decode"
import { useEffect, useMemo, useRef, useState } from "react"
import { ActivityIndicator, Alert, Button, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native"

import {
    AmbangegColors as colors,
    AmbangegSpacing as spacing,
    AmbangegRadius as radius
} from "@/constants/ambangeg-theme"
import { formatDisplayMountainName, formatMountainName } from "@/utils/format-mountain-name"
import { usePreventRemove } from "expo-router/react-navigation"


type IdentityClaims = {
    sub?: string
}

type Visibility = "PUBLIC" | "PRIVATE"


export default function EditClimbScreen() {
    const { id } = useLocalSearchParams<{ id: string }>()

    const {
        session,
        isLoading: isAuthLoading,
        isSignedIn
    } = useAuth()

    const userId = useMemo(() => {
        if (!session?.idToken) return null

        try {
            return jwtDecode<IdentityClaims>(session.idToken).sub ?? null
        } catch {
            return null
        }

    }, [session])

    const {
        data: climb,
        isLoading: isClimbLoading,
        isError,
        error
    } = useClimbDetails({ climbId: id, userId })

    const updateMutation = useUpdateClimb({
        userId: userId ?? "",
        climbId: id ?? ""
    })

    const [notes, setNotes] = useState("")
    const [visibility, setVisibility] = useState<Visibility>("PRIVATE")
    // const [saveCompleted, setSaveCompleted] = useState(false)
    const [allowLeave, setAllowLeave] = useState(false)
    const exitActionRef = useRef<(() => void) | null>(null)

    const initializedClimbId = useRef<string | null>(null)
    const [formClimbId, setFormClimbId] = useState<string | null>(null)

    useEffect(() => {
        if (!climb || initializedClimbId.current === climb.id) {
            return
        }

        setNotes(climb.notes ?? "")
        setVisibility(climb.visibility)
        initializedClimbId.current = climb.id
        setFormClimbId(climb.id)

    }, [climb])

    const hasChanges = climb
        ? notes.trim() !== (climb.notes ?? "").trim() ||
          visibility !== climb?.visibility
        : false

    const navigation = useNavigation()


    usePreventRemove(
        hasChanges && !allowLeave && !updateMutation.isPending,
        ({ data }) => {
            Alert.alert(
                "Discard changes?",
                "You have unsaved changes. Leave without saving?",
                [
                    {
                        text: "Keep editing",
                        style: "cancel"
                    },
                    {
                        text: "Discard",
                        style: "destructive",
                        onPress: () => {
                            exitActionRef.current = () => {
                                navigation.dispatch(data.action)
                            }
                            setAllowLeave(true)
                        }
                    }

                ]
            )
        }
    )
     useEffect(() => {
        if (!allowLeave) return

        const exitAction  = exitActionRef.current
        exitActionRef.current = null

        exitAction?.()
    },[allowLeave])


    const handleSave = async () => {
        if (!climb || !userId || !id || updateMutation.isPending) {
            return
        }

        try {
            await updateMutation.mutateAsync({
                notes: notes.trim(),
                visibility
            })

            exitActionRef.current = () => router.back()
            setAllowLeave(true)
        } catch (error) {
            // The mutation error is shown inline; recoverable network errors
            // should not open the development error overlay over the form.
            console.warn("[EditClimb] Save failed:", error instanceof Error ? error.message : "Unknown error")
        }
    }

    if (isAuthLoading || (isSignedIn && userId && isClimbLoading)) {
        return (
            <View style={styles.center}>
                <ActivityIndicator color={colors.primary} size="large" />
                <Text style={styles.description}>Loading climb...</Text>
            </View>
        )
    }

    if (!isSignedIn || !userId) {
        return (
            <View style={styles.center}>
                <Text style={styles.description}>
                    Please sign in to edit your climbs
                </Text>
            </View>
        )
    }

    if (isError || !climb) {
        return (
            <View style={styles.center}>
                <Text style={styles.description}>
                    {error instanceof Error
                        ? error.message
                        : "Could not load climb details."
                    }

                </Text>
            </View>
        )
    }

    return (
        <>
            <Stack.Screen
                options={{
                    title: "Edit Climb",
                }}
            />
            <ScrollView
                style={styles.container}
                contentContainerStyle={styles.content}
                keyboardShouldPersistTaps="handled"
            >
                <Text style={styles.mountainName}>{
                    formatDisplayMountainName(
                        climb.name && !climb.name.includes("{name}")
                            ? climb.name
                            : formatMountainName(climb.slug)
                    )
                }
                </Text>


                <Text style={styles.label}>Notes</Text>
                <TextInput
                    style={styles.input}
                    value={notes}
                    onChangeText={setNotes}
                    placeholder="Write about your climb..."
                    placeholderTextColor={colors.textSecondary}
                    multiline
                    textAlignVertical="top"
                    editable={!updateMutation.isPending}
                />
                <Text style={styles.label}>Visibility</Text>
                <View style={styles.options}>
                    {(["PUBLIC", "PRIVATE"] as const).map((option) => (
                        <Pressable
                            key={option}
                            disabled={updateMutation.isPending}
                            onPress={() => setVisibility(option)}
                            style={[
                                styles.option,
                                visibility === option && styles.selectedOption
                            ]}
                        >
                            <Text style={styles.optionText}>
                                {option === "PUBLIC" ? "Public" : "Private"}
                            </Text>

                        </Pressable>
                    ))}
                </View>
                {updateMutation.isError && (
                    <Text style={styles.error}>
                        {updateMutation.error instanceof Error
                            ? updateMutation.error.message
                            : "Failed to update climb"
                        }

                    </Text>
                )}
                {updateMutation.isPending && (
                    <ActivityIndicator color={colors.primary} />
                )}
                <Button
                    title={updateMutation.isPending ? "Saving..." : "Save Changes"}
                    onPress={() => void handleSave()}
                    disabled={
                        updateMutation.isPending ||
                        formClimbId !== climb.id ||
                        !hasChanges
                    }
                    color={colors.primary}
                />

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
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        backgroundColor: colors.background,
        padding: spacing.xl
    },
    title: {
        fontSize: 26,
        fontWeight: "800",
        color: colors.primary
    },
    description: {
        fontSize: 15,
        color: colors.textSecondary
    },
    label: {
        fontSize: 16,
        fontWeight: "700",
        color: colors.text
    },
    input: {
        minHeight: 140,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: radius.lg,
        padding: spacing.md,
        color: colors.text,
        backgroundColor: colors.surface,
        fontSize: 15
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
        alignItems: "center"
    },
    selectedOption: {
        borderColor: colors.primary,
        borderWidth: 2
    },
    optionText: {
        color: colors.text,
        fontWeight: "600"
    },
    error: {
        color: "#DC2626"
    },
    mountainName: {
        fontSize: 22,
        fontWeight: "700",
        color: colors.primary,
        marginBottom: spacing.md
    }
})
