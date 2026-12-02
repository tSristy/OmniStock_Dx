import './global.css';
import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { ToastProvider } from './context/ToastContext';
import LoginScreen from './screens/LoginScreen';
import MainTabs from './navigation/MainTabs';
import { colors } from './theme';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { JetBrainsMono_500Medium, JetBrainsMono_700Bold } from '@expo-google-fonts/jetbrains-mono';

// Gate: checking saved login -> splash, logged out -> Login, logged in -> app.
function Gate() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <View className="flex-1 bg-slate-900 items-center justify-center">
        <StatusBar style="light" />
        <ActivityIndicator color={colors.brand500} />
      </View>
    );
  }
  if (status === 'out') return <LoginScreen />;

  return (
    <CartProvider>
      <StatusBar style="dark" />
      <MainTabs />
    </CartProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
    JetBrainsMono_500Medium, JetBrainsMono_700Bold,
  });
  // Wait for fonts (a font error falls back to the system font instead of blocking the app)
  if (!fontsLoaded && !fontError) {
    return <View className="flex-1 bg-slate-900" />;
  }
  return (
    <SafeAreaProvider>
      <ToastProvider>
        <AuthProvider>
          <Gate />
        </AuthProvider>
      </ToastProvider>
    </SafeAreaProvider>
  );
}
