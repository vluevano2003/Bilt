import { AntDesign, FontAwesome5 } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../src/context/ThemeContext";
import { moderateScale, verticalScale } from "../../src/utils/Responsive";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { StyleSheet } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { scale } from "../../src/utils/Responsive";

// Ícono de pestaña con una píldora de color que aparece detrás al seleccionarse.
const TabIcon = ({ focused, children }: { focused: boolean; children: React.ReactNode }) => {
  const { colors } = useTheme();
  const s = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    s.value = withTiming(focused ? 1 : 0, { duration: 200, easing: Easing.out(Easing.cubic) });
  }, [focused]);
  const pillStyle = useAnimatedStyle(() => ({
    opacity: s.value,
    transform: [{ scaleX: 0.6 + s.value * 0.4 }],
  }));
  return (
    <Animated.View style={tabStyles.wrap}>
      <Animated.View style={[StyleSheet.absoluteFill, tabStyles.pill, { backgroundColor: colors.primarySoft }, pillStyle]} />
      {children}
    </Animated.View>
  );
};

const tabStyles = StyleSheet.create({
  wrap: { width: scale(56), height: verticalScale(30), alignItems: "center", justifyContent: "center" },
  pill: { borderRadius: scale(15) },
});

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
        tabBarShowLabel: true,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 0,
          elevation: 0,
          height: verticalScale(68) + insets.bottom,
          paddingTop: verticalScale(10),
          paddingBottom: insets.bottom + verticalScale(10),
        },
        tabBarItemStyle: {
          justifyContent: "center",
          alignItems: "center",
        },
        tabBarLabelStyle: {
          fontSize: moderateScale(11),
          fontWeight: "700",
          marginTop: verticalScale(4),
        },
        tabBarActiveTintColor: colors.primary,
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
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <FontAwesome5 name="dumbbell" size={moderateScale(20)} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="social"
        options={{
          title: t("tabs.social"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <AntDesign name="team" size={moderateScale(24)} color={color} />
            </TabIcon>
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t("tabs.profile"),
          tabBarIcon: ({ color, focused }) => (
            <TabIcon focused={focused}>
              <AntDesign name="user" size={moderateScale(24)} color={color} />
            </TabIcon>
          ),
        }}
      />
    </Tabs>
  );
}
