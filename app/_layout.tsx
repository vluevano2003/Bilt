import { GestureHandlerRootView } from "react-native-gesture-handler";
import { Feather } from "@expo/vector-icons";
import { useNetInfo } from "@react-native-community/netinfo";
import * as Linking from "expo-linking";
import * as Notifications from "expo-notifications";
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
} from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Alert,
  AppState,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
  UIManager,
} from "react-native";
import mobileAds from "react-native-google-mobile-ads";

import { usePushNotifications } from "../hooks/usePushNotifications";
import { MiniWorkoutPlayer } from "../src/components/MiniWorkoutPlayer";
import "../src/config/i18n";
import { ActiveWorkoutProvider } from "../src/context/ActiveWorkoutContext";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { CustomAlertProvider } from "../src/context/CustomAlertContext";
import { ThemeProvider, useTheme } from "../src/context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../src/utils/Responsive";
import * as SystemUI from "expo-system-ui";

const debugLog = (...args: any[]) => {
  if (__DEV__) console.log(...args);
};

const debugError = (...args: any[]) => {
  if (__DEV__) console.error(...args);
};

SplashScreen.preventAutoHideAsync().catch(() => {});

if (Platform.OS === 'android') {
  if (UIManager.setLayoutAnimationEnabledExperimental) {
    UIManager.setLayoutAnimationEnabledExperimental(true);
  }
}

/**
 * Manejador de notificaciones para controlar el comportamiento de las alertas.
 * Si la notificación es una alerta de temporizador de descanso y la app está en primer plano,
 * no se muestra la alerta ni se reproduce el sonido.
 * Para otras notificaciones, se muestran normalmente.
 */
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const isTimerAlert = notification.request.identifier === "rest_timer_alert";
    const isForeground = AppState.currentState === "active";

    if (isTimerAlert && isForeground) {
      return {
        shouldShowAlert: false,
        shouldPlaySound: false,
        shouldSetBadge: false,
        shouldShowBanner: false,
        shouldShowList: false,
      };
    }

    return {
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    };
  },
});

/**
 * Componente de navegación raíz que controla la lógica de autenticación, manejo de enlaces profundos,
 * y estado de la conexión a internet. Muestra diferentes pantallas según el estado del usuario y la red.
 * @returns
 */
function RootLayoutNav() {
  const { user, isLoading, hasProfile, isError, retryInit } = useAuth();
  const router = useRouter();
  const segments = useSegments();
  const { colors, isDarkMode } = useTheme();
  const rootNavigationState = useRootNavigationState();

  const { t } = useTranslation();
  const netInfo = useNetInfo();
  const [offlineAlertShown, setOfflineAlertShown] = useState(false);

  const url = Linking.useURL();
  const [hasHandledInitialLink, setHasHandledInitialLink] = useState(false);

  usePushNotifications(user?.id);

  const firstSegment = segments[0] as string | undefined;
  const inIndex = !firstSegment || firstSegment === "index";

  // Alertar al usuario si no hay conexión a internet al iniciar la app
  useEffect(() => {
    if (netInfo.isConnected === false && !offlineAlertShown) {
      Alert.alert(t("alerts.error"), t("errors.networkFailed"));
      setOfflineAlertShown(true);
    }
  }, [netInfo.isConnected, offlineAlertShown, t]);

  // Si hay error, ocultamos el splash de todas formas para mostrar la pantalla de fallo de conexión
  useEffect(() => {
    if (isError) {
      SplashScreen.hideAsync().catch(debugError);
    }
  }, [isError]);

  // Controlar la navegación según el estado de autenticación, perfil del usuario, y la pantalla actual.
  useEffect(() => {
    if (isLoading || !rootNavigationState?.key || isError) return;

    const inTabsGroup = firstSegment === "(tabs)";
    const inUserProfile = firstSegment === "userProfile";
    const inActiveWorkout = firstSegment === "activeWorkout";
    const isProtectedScreen = inTabsGroup || inUserProfile || inActiveWorkout;

    let isRedirecting = false;

    // Lógica de navegación basada en el estado del usuario y la pantalla actual
    if (!user && isProtectedScreen) {
      router.replace("/");
      isRedirecting = true;
    } else if (user && !hasProfile && isProtectedScreen) {
      router.replace("/");
      isRedirecting = true;
    } else if (user && hasProfile && inIndex) {
      if (url && !hasHandledInitialLink) {
        setHasHandledInitialLink(true);
      } else {
        router.replace("/(tabs)/home");
        isRedirecting = true;
      }
    }

    if (!isRedirecting) {
      setTimeout(() => {
        SplashScreen.hideAsync().catch(debugError);
      }, 150);
    }
  }, [
    user,
    isLoading,
    hasProfile,
    segments,
    url,
    hasHandledInitialLink,
    rootNavigationState?.key,
    isError,
  ]);

  // Fondo de la ventana nativa con el color del tema: evita el destello blanco que se veía
  // detrás de las pantallas durante las transiciones (p. ej. al cerrar el resumen).
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <StatusBar style={isDarkMode ? "light" : "dark"} backgroundColor={colors.background} />
      {/* El Stack siempre se renderiza para no perder el historial de navegación */}
      <Stack screenOptions={{ headerShown: false, animation: "none", contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="userProfile" options={{ presentation: "card", animation: "slide_from_right" }} />
        <Stack.Screen
          name="activeWorkout"
          options={{ presentation: "fullScreenModal", animation: "slide_from_bottom" }}
        />
      </Stack>

      {/* Si hay error de conexión, se pinta por encima del Stack actual */}
      {isError && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            backgroundColor: colors.background,
            justifyContent: "center",
            alignItems: "center",
            padding: scale(20),
            zIndex: 9999,
            elevation: 10,
          }}
        >
          <Feather
            name="wifi-off"
            size={moderateScale(60)}
            color={colors.textSecondary}
            style={{ marginBottom: verticalScale(20) }}
          />
          <Text
            style={{
              color: colors.textPrimary,
              fontSize: moderateScale(18),
              fontWeight: "bold",
              marginBottom: verticalScale(10),
              textAlign: "center",
            }}
          >
            {t("errors.connectionTitle")}
          </Text>
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: moderateScale(14),
              marginBottom: verticalScale(30),
              textAlign: "center",
            }}
          >
            {t("errors.connectionMsg")}
          </Text>
          <TouchableOpacity
            style={{
              backgroundColor: colors.primary,
              paddingVertical: verticalScale(12),
              paddingHorizontal: scale(30),
              borderRadius: moderateScale(25),
            }}
            onPress={retryInit}
          >
            <Text
              style={{
                color: "#FFF",
                fontWeight: "bold",
                fontSize: moderateScale(16),
              }}
            >
              {t("common.retry")}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

/**
 * Componente raíz de la aplicación que envuelve toda la navegación y lógica de estado global.
 * Inicializa AdMob al montar el componente y maneja la configuración de notificaciones.
 * @returns
 */
export default function RootLayout() {
  useEffect(() => {
    mobileAds()
      .initialize()
      .then(() => {
        debugLog("AdMob Inicializado correctamente!");
      })
      .catch((error) => {
        debugError("Error inicializando AdMob:", error);
      });
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider>
        <CustomAlertProvider>
          <AuthProvider>
            <ActiveWorkoutProvider>
              <RootLayoutNav />
              <MiniWorkoutPlayer />
            </ActiveWorkoutProvider>
          </AuthProvider>
        </CustomAlertProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
