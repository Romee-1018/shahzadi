import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ScanProvider } from "./contexts/ScanContext";
import { AppPreferencesProvider } from "./contexts/AppPreferencesContext";
import { AuthProvider } from "./contexts/AuthContext";

// 🟢 Screens
import Splash1 from "./screens/Splash1";
import Splash2 from "./screens/Splash2";
import Splash3 from "./screens/Splash3";

import Login from "./screens/Login";
import Signup from "./screens/Signup";
import ForgotPassword from "./screens/ForgotPassword";
import ResetPassword from "./screens/ResetPassword";

import Dashboard from "./screens/Dashboard";
import Upload from "./screens/Upload";
import Result from "./screens/Result";
import History from "./screens/History";
import About from "./screens/About";
import Profile from "./screens/Profile";

const Stack = createNativeStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ScanProvider>
          <AppPreferencesProvider>
            <NavigationContainer>
        <Stack.Navigator screenOptions={{ headerShown: false }}>

        {/* 🟢 Onboarding */}
        <Stack.Screen name="Splash1" component={Splash1} />
        <Stack.Screen name="Splash2" component={Splash2} />
        <Stack.Screen name="Splash3" component={Splash3} />

        {/* 🔐 Auth */}
        <Stack.Screen name="Login" component={Login} />
        <Stack.Screen name="Signup" component={Signup} />
        <Stack.Screen name="ForgotPassword" component={ForgotPassword} />
        <Stack.Screen name="ResetPassword" component={ResetPassword} />

        {/* 🏠 Main App */}
        <Stack.Screen name="Dashboard" component={Dashboard} />
        <Stack.Screen name="Upload" component={Upload} />
        <Stack.Screen name="Result" component={Result} />
        <Stack.Screen name="History" component={History} />
        <Stack.Screen name="About" component={About} />
        <Stack.Screen name="Profile" component={Profile} />

      </Stack.Navigator>
            </NavigationContainer>
          </AppPreferencesProvider>
        </ScanProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
