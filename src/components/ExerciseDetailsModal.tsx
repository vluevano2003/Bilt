import { AntDesign, FontAwesome5 } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Image, Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  SlideInLeft,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useProfile } from "../../hooks/useProfile";
import { useUserActivity } from "../../hooks/useUserActivity";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { getStyles } from "../styles/Routines.styles";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { buildExerciseHistory } from "../utils/workoutCalculations";
import { ExerciseHistoryContent } from "./ExerciseHistoryModal";

type Tab = "details" | "progress";

/** Selector de dos pestañas con indicador que se desliza. */
const TabSwitch = ({ value, onChange }: { value: Tab; onChange: (t: Tab) => void }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const half = Math.max(0, (width - scale(8)) / 2);

  useEffect(() => {
    x.value = withTiming(value === "details" ? 0 : half, { duration: 220, easing: Easing.out(Easing.cubic) });
  }, [value, half]);

  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: "row",
        backgroundColor: colors.surfaceAlt,
        borderRadius: scale(12),
        padding: scale(4),
        marginHorizontal: scale(25),
        marginBottom: verticalScale(16),
      }}
    >
      <Animated.View
        style={[
          {
            position: "absolute",
            top: scale(4),
            bottom: scale(4),
            left: scale(4),
            width: half,
            borderRadius: scale(9),
            backgroundColor: colors.surface,
          },
          indicator,
        ]}
      />
      {(["details", "progress"] as Tab[]).map((k) => (
        <TouchableOpacity
          key={k}
          style={{ flex: 1, paddingVertical: verticalScale(8), alignItems: "center" }}
          onPress={() => {
            if (k === value) return;
            Haptics.selectionAsync();
            onChange(k);
          }}
          accessibilityRole="tab"
          accessibilityState={{ selected: value === k }}
        >
          <Text
            style={{
              fontSize: moderateScale(14),
              fontWeight: "700",
              color: value === k ? colors.textPrimary : colors.textSecondary,
            }}
          >
            {k === "details" ? t("historyModal.tabDetails") : t("historyModal.tabProgress")}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

/**
 * Detalles de un ejercicio con dos pestañas: Detalles (imagen, músculos, instrucciones) y
 * Progreso (la misma gráfica del botón ANTERIOR). El historial se pide al abrir, así al cambiar
 * de pestaña normalmente ya está listo.
 */
const ExerciseDetailsBody = ({ visible, onClose, exercise }: { visible: boolean; onClose: () => void; exercise: any }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { userHistory, isLoadingActivity } = useUserActivity(user?.id);
  const { measurementSystem, weight } = useProfile();
  const [tab, setTab] = useState<Tab>("details");

  useEffect(() => setTab("details"), [exercise.id]);

  const history = useMemo(
    () => buildExerciseHistory(userHistory, exercise.id, measurementSystem, weight),
    [userHistory, exercise.id, measurementSystem, weight],
  );

  const name = t(`exercises.${exercise.id}`);
  const description = t(`exerciseDetails.${exercise.id}.description`, {
    defaultValue: t("routines.noExercises"),
  });
  const submuscles = t(`exerciseDetails.${exercise.id}.submuscles`, {
    defaultValue: t("routines.unspecifiedSubmuscles"),
  });

  const scrollPadding = {
    paddingHorizontal: scale(25),
    paddingBottom: Math.max(verticalScale(40), insets.bottom + verticalScale(20)),
  };

  return (
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
      <View style={styles.modalOverlayCentered}>
        <Animated.View
          entering={FadeInDown.duration(300)}
          style={[
            styles.modalContentCentered,
            {
              paddingHorizontal: 0,
              paddingBottom: 0,
              paddingTop: verticalScale(25),
              // Altura fija: al cambiar de pestaña la ventana no cambia de tamaño.
              height: "80%",
              overflow: "hidden",
            },
          ]}
        >
          <View style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}>
            <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={2}>
              {name}
            </Text>
            <TouchableOpacity onPress={onClose} style={{ padding: scale(5) }}>
              <AntDesign name="close" size={scale(24)} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          <TabSwitch value={tab} onChange={setTab} />

          {tab === "details" ? (
            <Animated.View key="details" entering={SlideInLeft.duration(260)} style={{ flex: 1 }}>
              <ScrollView showsVerticalScrollIndicator={true} contentContainerStyle={scrollPadding}>
                {exercise.imageUrl ? (
                  <Image
                    source={{ uri: exercise.imageUrl }}
                    style={{
                      width: "100%",
                      height: verticalScale(200),
                      borderRadius: scale(15),
                      marginBottom: verticalScale(25),
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                    resizeMode="cover"
                  />
                ) : (
                  <View
                    style={{
                      width: "100%",
                      height: verticalScale(200),
                      backgroundColor: colors.surface,
                      borderRadius: scale(15),
                      justifyContent: "center",
                      alignItems: "center",
                      marginBottom: verticalScale(25),
                      borderWidth: 1,
                      borderColor: colors.border,
                    }}
                  >
                    <FontAwesome5 name="image" size={scale(40)} color={colors.textSecondary} />
                    <Text style={{ color: colors.textSecondary, marginTop: verticalScale(10), fontSize: moderateScale(12) }}>
                      {t("routines.animationComingSoon")}
                    </Text>
                  </View>
                )}

                <View style={{ marginBottom: verticalScale(20) }}>
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontSize: moderateScale(18),
                      fontWeight: "bold",
                      marginBottom: verticalScale(10),
                    }}
                  >
                    {t("activeWorkout.musclesWorked")}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: scale(10) }}>
                    <View
                      style={{
                        backgroundColor: colors.surfaceAlt,
                        paddingHorizontal: scale(12),
                        paddingVertical: verticalScale(6),
                        borderRadius: scale(20),
                        borderWidth: 1,
                        borderColor: colors.border,
                      }}
                    >
                      <Text style={{ color: colors.textSecondary, fontWeight: "bold", fontSize: moderateScale(12) }}>
                        {t("routines.synergists")}
                      </Text>
                    </View>
                    <Text style={{ color: colors.textSecondary, fontSize: moderateScale(14), flexShrink: 1 }}>
                      {submuscles}
                    </Text>
                  </View>
                </View>

                <View>
                  <Text
                    style={{
                      color: colors.textPrimary,
                      fontSize: moderateScale(18),
                      fontWeight: "bold",
                      marginBottom: verticalScale(10),
                    }}
                  >
                    {t("routines.instructions")}
                  </Text>
                  {description
                    ? description.split("\n").map((paragraph: string, index: number) => {
                        if (!paragraph.trim()) return null;

                        const text = paragraph.trim().replace(/^[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+/, "").trim();
                        let prefix = "";
                        let content = text;
                        const colonIndex = text.indexOf(":");
                        if (colonIndex !== -1 && colonIndex < 20) {
                          prefix = text.substring(0, colonIndex + 1) + " ";
                          content = text.substring(colonIndex + 1).trim();
                        }

                        return (
                          <View
                            key={index}
                            style={{
                              backgroundColor: colors.surface,
                              padding: scale(15),
                              borderRadius: scale(12),
                              marginBottom: verticalScale(12),
                              borderWidth: 1,
                              borderColor: "rgba(150, 150, 150, 0.1)",
                            }}
                          >
                            <Text
                              style={{
                                color: colors.textSecondary,
                                fontSize: moderateScale(14),
                                lineHeight: moderateScale(22),
                                textAlign: "justify",
                              }}
                            >
                              {prefix ? <Text style={{ fontWeight: "bold", color: colors.textPrimary }}>{prefix}</Text> : null}
                              {content}
                            </Text>
                          </View>
                        );
                      })
                    : null}
                </View>
              </ScrollView>
            </Animated.View>
          ) : (
            <Animated.View key="progress" entering={SlideInRight.duration(260)} style={{ flex: 1 }}>
              {isLoadingActivity && !history ? (
                <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                  <ActivityIndicator size="large" color={colors.textSecondary} />
                </View>
              ) : (
                <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={scrollPadding}>
                  <ExerciseHistoryContent historyData={history} />
                </ScrollView>
              )}
            </Animated.View>
          )}
        </Animated.View>
      </View>
    </Modal>
  );
};

export const ExerciseDetailsModal = ({ visible, onClose, exercise }: any) =>
  exercise ? <ExerciseDetailsBody visible={visible} onClose={onClose} exercise={exercise} /> : null;
