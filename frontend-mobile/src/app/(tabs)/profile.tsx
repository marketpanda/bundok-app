import { cognitoConfig } from "@/services/auth/cognito";
import { View, StyleSheet, Button } from "react-native";

import ScreenContainer from "@/components/ui/ScreenContainer";
import AppText from "@/components/ui/AppText";

import {
  AmbangegColors as colors,
  AmbangegSpacing as spacing,
  AmbangegRadius as radius,
} from "@/constants/ambangeg-theme";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import { useAuth } from "@/providers/AuthProvider";

export default function ProfileScreen() {
  console.log(
    "Cognito redirec: ",
    cognitoConfig.redirectUri
  )

  const { isSignedIn, isLoading, signOut } = useAuth()
  const { signIn, status, isReady } = useGoogleSignIn()

  return (
    <ScreenContainer>
      <AppText variant="title">
        Profile
      </AppText>

      <AppText
        variant="body"
        style={styles.description}
      >
        Manage your Ambangeg hiking profile.
      </AppText>

      <View style={styles.card}>
        <View style={styles.avatar}>
          <AppText
            variant="heading"
            style={styles.avatarText}
          >
            H
          </AppText>
        </View>

        <AppText variant="heading">
          { isSignedIn ? "Ambangeg Hiker" : "Guest Hiker" }
        </AppText>

        <AppText variant="caption">
          {
            isLoading
              ? "Restoring session..."
              : isSignedIn
                ? "Signed in with Google"
                : "Not signed in"
          }
        </AppText>
        {
          !isLoading && !isSignedIn && (
            <Button
              title="Sign in with Google"
              onPress={signIn}
              disabled={!isReady || status === "exchanging"}
            />
          )
        }

        { isSignedIn &&
          <Button
            title="Sign out"
            onPress={() => void signOut()}
          />
        }


        {!isSignedIn && status === "exchanging" && (
          <AppText variant="body">
            Completing sign-in...
          </AppText>
        )}

        {!isSignedIn && status === "error" && (
          <AppText variant="body">
            Sign-in failed. Check metro logs
          </AppText>
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  description: {
    marginTop: spacing.sm,
    marginBottom: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.xxl,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    gap: spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: radius.full,
    backgroundColor: colors.primaryLight,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 30,
    color: colors.primary,
  },
});
