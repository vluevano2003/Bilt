import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Tabs } from "expo-router";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../src/context/ThemeContext";
import { moderateScale, verticalScale } from "../../src/utils/Responsive";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

// Estilo Spotify: la pestaña activa se "enciende" (ícono relleno y brillante), las demás quedan en contorno gris.
const TabIcon = ({ focused, color, icon }: { focused: boolean; color: string; icon: IconName }) => {
  const s = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    s.value = withTiming(focused ? 1 : 0, { duration: 180, easing: Easing.out(Easing.cubic) });
  }, [focused]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: 0.94 + s.value * 0.06 }] }));
  return (
    <Animated.View style={style}>
      <Ionicons name={focused ? icon : (`${icon}-outline` as IconName)} size={moderateScale(25)} color={color} />
    </Animated.View>
  );
};

/**
 * Layout principal para las pestañas de navegación. Define la apariencia y el comportamiento de las pestañas.
 * @returns
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenListeners={{ tabPress: () => { Haptics.selectionAsync(); } }}
      screenOptions={{
        sceneStyle: { backgroundColor: colors.background },
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopWidth: 0,
          elevation: 0,
          height: verticalScale(64) + insets.bottom,
          paddingTop: verticalScale(8),
          paddingBottom: insets.bottom + verticalScale(8),
        },
        tabBarItemStyle: {
          justifyContent: "center",
          alignItems: "center",
        },
        tabBarLabelStyle: {
          fontSize: moderateScale(11),
          fontWeight: "600",
          marginTop: verticalScale(2),
        },
        tabBarActiveTintColor: colors.textPrimary,
        tabBarInactiveTintColor: colors.textSecondary,
        headerStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.textPrimary, fontWeight: "900", fontSize: moderateScale(22) },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: t("tabs.workout"),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} color={color} icon="barbell" />,
        }}
      />
      <Tabs.Screen
        name="social"
        options={{
          title: t("tabs.social"),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} color={color} icon="people" />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabs.profile"),
          tabBarIcon: ({ color, focused }) => <TabIcon focused={focused} color={color} icon="person" />,
        }}
      />
    </Tabs>
  );
}
