import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import Animated, { SlideInUp, SlideOutUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { playCelebrationSound } from "./GamificationModals";

const GOLD = "#EAB308";

export type PersonalRecord = { exerciseName: string; detail: string };

/**
 * Aviso flotante de récord personal: baja desde arriba con trofeo, sonido y vibración,
 * y se oculta solo. Cada récord nuevo reemplaza al anterior (key = texto).
 */
export const PersonalRecordToast = ({ record, onHide }: { record: PersonalRecord | null; onHide: () => void }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!record) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playCelebrationSound("streak");
    const id = setTimeout(onHide, 2800);
    return () => clearTimeout(id);
  }, [record]);

  if (!record) return null;

  return (
    <Animated.View
      key={record.exerciseName + record.detail}
      entering={SlideInUp.duration(320)}
      exiting={SlideOutUp.duration(250)}
      pointerEvents="none"
      style={[styles.wrap, { top: insets.top + verticalScale(8) }]}
    >
      <View style={[styles.toast, { backgroundColor: colors.surface, borderColor: GOLD }]}>
        <View style={[styles.icon, { backgroundColor: GOLD + "26" }]}>
          <Ionicons name="trophy" size={moderateScale(22)} color={GOLD} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{t("activeWorkout.prTitle")}</Text>
          <Text style={[styles.detail, { color: colors.textSecondary }]} numberOfLines={1}>
            {record.exerciseName} · {record.detail}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: scale(16), right: scale(16), zIndex: 900, elevation: 900 },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(12),
    padding: scale(14),
    borderRadius: scale(18),
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
  },
  icon: {
    width: scale(42),
    height: scale(42),
    borderRadius: scale(21),
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: moderateScale(15), fontWeight: "900" },
  detail: { fontSize: moderateScale(13), marginTop: verticalScale(2) },
});
