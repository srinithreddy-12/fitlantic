import { Archivo_600SemiBold, Archivo_700Bold } from '@expo-google-fonts/archivo';
import { Inter_400Regular, Inter_500Medium } from '@expo-google-fonts/inter';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet } from 'react-native';

import { Fonts, Palette } from '@/constants/theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Archivo_600SemiBold,
    Archivo_700Bold,
    Inter_400Regular,
    Inter_500Medium,
  });

  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null;
  }

  return (
    <>
      <StatusBar style="light" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: Palette.accent,
          tabBarInactiveTintColor: Palette.textMuted,
          tabBarStyle: {
            backgroundColor: Palette.background,
            borderTopColor: Palette.border,
            borderTopWidth: StyleSheet.hairlineWidth,
            height: 64,
            paddingTop: 6,
          },
          tabBarLabelStyle: {
            fontFamily: Fonts.bodyMedium,
            fontSize: 12,
          },
          sceneStyle: { backgroundColor: Palette.background },
        }}>
        <Tabs.Screen
          name="index"
          options={{
            title: 'Water',
            tabBarIcon: ({ color, size }) => <Ionicons name="water" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="steps"
          options={{
            title: 'Steps',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="footsteps" size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="diet"
          options={{
            title: 'Diet',
            tabBarIcon: ({ color, size }) => (
              <Ionicons name="restaurant" size={size} color={color} />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
