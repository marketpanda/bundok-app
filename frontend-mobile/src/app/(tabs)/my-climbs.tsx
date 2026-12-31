import { useMemo, useState } from 'react'
import { jwtDecode } from "jwt-decode"

import { useAuth } from "@/providers/AuthProvider"
import { useMyClimbs } from "@/hooks/useMyClimbs"
import type { ClimbDto } from "@/types/climb"

import {
  ActivityIndicator,
  Button,
  FlatList,
  View,
  Text,
  StyleSheet,
  Pressable,
} from "react-native";

import {
  AmbangegColors as colors,
  AmbangegSpacing as spacing,
  AmbangegRadius as radius
} from '@/constants/ambangeg-theme';
import { useRouter } from "expo-router"
import { formatClimbDate } from '@/utils/format-date'
import { formatDisplayMountainName, formatMountainName } from '@/utils/format-mountain-name'

type IdentityClaims = {
  sub?: string
}


export default function MyClimbsScreen() {
  const { session, isLoading: isAuthLoading, isSignedIn } = useAuth()

  const router = useRouter()
  const [refreshing, setRefreshing] = useState(false)
  const userId = useMemo(() => {
    if (!session?.idToken) return null

    try {
      const claims = jwtDecode<IdentityClaims>(session.idToken)
      return claims.sub ?? null
    } catch {
      return null
    }

  }, [session])

  const {
    climbs,
    isLoading: isClimbsLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch
  } = useMyClimbs({ userId })

  if (isAuthLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
        <Text>Restoring your session...</Text>
      </View>
    )
  }

  if (!isSignedIn) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>My Climbs</Text>

        <Text>
          Sign in from Profile to see your hiking history
        </Text>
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

  if (isClimbsLoading) {
    return (
      <ActivityIndicator
        color={colors.primary} size="large"
      />
    )
  }

if (isError) {

  const errorMessage =
    error instanceof Error
      ? error.message
      : String(error ?? "Unknown error")

  return (
    <View style={styles.center}>
      <Text style={styles.title}>
        Could not load your climbs
      </Text>
      <Text style={styles.description}>
        {errorMessage || "No error details available"}

      </Text>
      <Button
        title="Try again"
        onPress={() => void refetch()}
      />
    </View>
  )
}
  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Climbs</Text>

      <Text style={styles.description}>
        {climbs.length} recorded climbs
      </Text>

      <Pressable
        onPress={() => router.push("/climbs/new")}
        style={{
          backgroundColor: "#166534",
          padding: 14,
          borderRadius: 12,
          alignItems: "center",
          margin: 15
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "700"}}>
          + Add Climb
        </Text>
      </Pressable>


      <FlatList
        data={climbs}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshing={refreshing}
        onRefresh={async() => {
          if (refreshing) return
          setRefreshing(true)
          try {
            await refetch()            
          } finally {
            setRefreshing(false)
          }
        }}
        renderItem={({ item }: { item: ClimbDto }) => (
          <Pressable style={({ pressed }) => [
            styles.card,
            pressed && { opacity: 0.7 }
          ]}
            onPress={() => {
               console.log("[MyClimbs] Selected mountain:", {
                name: item.name,
                slug: item.slug,
                id: item.id,
              })
              router.push({
                pathname: "/climbs/[id]",
                params: { id: item.id },
              })
            }
            }
            accessibilityRole="button"
            accessibilityLabel={`View climb: ${item.slug}`}
          >
            <Text style={styles.cardTitle}>
              {
                formatDisplayMountainName(
                  item.name && !item.name.includes("{name}")
                    ? item.name
                    : formatMountainName(item.slug)
                )
              }
            </Text>
           
            <Text style={styles.cardDescription}>
              Climbed on: {formatClimbDate(item.climbedOn)}
            </Text>

            {item.notes ? (
              <Text style={styles.cardDescription}>
                {item.notes}
              </Text>
            ) : null}
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.description}>
            No climbs recorded yet
          </Text>
        }
        ListFooterComponent={
          hasNextPage ? (
            <Button
              title={
                isFetchingNextPage
                  ? "Loading..."
                  : "Load more"
              }
              disabled={isFetchingNextPage}
              onPress={() => void fetchNextPage()}
            />
          ) : null
        }
      />
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.xl,
    gap: spacing.md,
    backgroundColor: colors.background

  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.primary,
  },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  list: {
    gap: spacing.md,
    paddingBottom: spacing.xxl
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.xl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: colors.primary,
  },
  cardDescription: {
    fontSize: 14,
    color: colors.textSecondary,
    marginTop: spacing.sm,
  },
});
