import { useIdTokenAuthRequest } from "expo-auth-session/providers/google";
import { makeRedirectUri } from "expo-auth-session";
import * as WebBrowser from "expo-web-browser";

WebBrowser.maybeCompleteAuthSession();

export function useGoogleSignIn() {
  const [request, , promptAsync] = useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    redirectUri: makeRedirectUri({ scheme: "skinaidetect", path: "oauthredirect" }),
    selectAccount: true,
  });

  return {
    ready: Boolean(request),
    async signIn() {
      const result = await promptAsync();
      if (result.type === "cancel" || result.type === "dismiss") return null;
      if (result.type !== "success") {
        throw new Error(result.error?.message || "Google sign-in did not complete.");
      }
      const idToken = result.params?.id_token;
      if (!idToken) throw new Error("Google did not return an ID token.");
      return idToken;
    },
  };
}
