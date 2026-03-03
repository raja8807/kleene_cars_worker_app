import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { LocationProvider } from './src/context/LocationContext';
import { AppNavigator } from './src/navigation/AppNavigator';
import { setupNotificationListeners } from './src/helpers/notificationHelper';

export default function App() {
  useEffect(() => {
    const listeners = setupNotificationListeners();
    return () => listeners.remove();
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LocationProvider>
          <AppNavigator />
          <StatusBar style="auto" />
        </LocationProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
