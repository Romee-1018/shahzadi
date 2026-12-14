import { GoogleSignin } from "@react-native-google-signin/google-signin";

const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

GoogleSignin.configure({
  webClientId,
  offlineAccess: false,
});

export function useGoogleSignIn() {
  return {
    ready: Boolean(webClientId),
    async signIn() {
      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      // Clear this app's previous Google session so the user can choose an account.
      if (GoogleSignin.hasPreviousSignIn()) {
        await GoogleSignin.signOut();
      }
      const response = await GoogleSignin.signIn();
      if (response.type === "cancelled") return null;
      if (!response.data.idToken) throw new Error("Google did not return an ID token. Check that the Web OAuth client ID is configured.");
      return response.data.idToken;
    },
  };
}
