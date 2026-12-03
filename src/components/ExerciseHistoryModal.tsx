import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import React from "react";
import { useTranslation } from "react-i18next";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { appLocale } from "../config/i18n";
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming, Easing } from "react-native-reanimated";
import { getSetTypeColor, getSetTypeLabel, isSpecialSetType } from "../utils/setTypes";

/** Barra de la gráfica que crece desde abajo, una tras otra. */
const GrowBar = ({ percent, index, color, visible }: { percent: number; index: number; color: string; visible: boolean }) => {
  const h = useSharedValue(0);
  React.useEffect(() => {
    h.value = withDelay(150 + index * 90, withTiming(percent, { duration: 550, easing: Easing.out(Easing.cubic) }));
  }, [percent]);
  const style = useAnimatedStyle(() => ({ height: `${h.value}%` }));
  return <Animated.View style={[{ width: "100%", backgroundColor: color, borderRadius: scale(4), minHeight: visible ? 5 : 0 }, style]} />;
};

interface Props {
  visible: boolean;
  onClose: () => void;
  exerciseName: string;
  historyData: any;
}

export const ExerciseHistoryModal = ({ visible, onClose, exerciseName, historyData }: Props) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          justifyContent: "flex-end",
          backgroundColor: "rgba(0,0,0,0.5)",
        }}
      >
        <View
          style={{
            backgroundColor: colors.background,
            borderTopLeftRadius: scale(20),
            borderTopRightRadius: scale(20),
            padding: moderateScale(20),
            paddingBottom: moderateScale(20) + insets.bottom,
            maxHeight: "85%",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: verticalScale(15),
            }}
          >
            <Text
              style={{
                fontSize: moderateScale(18),
                fontWeight: "bold",
                color: colors.textPrimary,
                flex: 1,
              }}
              numberOfLines={2}
            >
              {exerciseName}
            </Text>
            <TouchableOpacity onPress={onClose} style={{ padding: scale(5) }}>
              <Feather name="x" size={moderateScale(24)} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ExerciseHistoryContent historyData={historyData} />
        </View>
      </View>
    </Modal>
  );
};

/**
 * Contenido del progreso de un ejercicio (récords, gráfica y últimas sesiones), sin ventana.
 * Lo usan la ventana de ANTERIOR y la pestaña Progreso de los detalles del ejercicio.
 */
export const ExerciseHistoryContent = ({ historyData }: { historyData: any }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  // Determina la unidad base para la escala del gráfico
  const chartBaseUnit = historyData?.maxWeightUnit || "kg";

  const getNormalizedWeight = (weight: number, unit: string, baseUnit: string) => {
    if (!weight || !unit || unit === baseUnit) return weight;
    if (unit === "lbs" && baseUnit === "kg") return weight / 2.20462;
    if (unit === "kg" && baseUnit === "lbs") return weight * 2.20462;
    return weight;
  };

  // Calcula el peso máximo normalizado de las sesiones recientes para escalar el gráfico de barras
  let chartMaxWeight = 0;
  if (historyData?.recentSessions?.length > 0) {
    historyData.recentSessions.forEach((session: any) => {
      let sessionMax = 0;
      session.sets.forEach((s: any) => {
        // Omite barras, placas y peso corporal para el gráfico de peso
        if (s.type === "warmup" || s.weightUnit === "bars" || s.weightUnit === "plates" || s.weightUnit === "bodyweight") return;
        const normalized = getNormalizedWeight(s.weight, s.weightUnit, chartBaseUnit);
        if (normalized > sessionMax) sessionMax = normalized;
      });
      if (sessionMax > chartMaxWeight) chartMaxWeight = sessionMax;
    });
  }

  // Invierte el orden de las sesiones recientes para mostrar de la más antigua a la más reciente de izquierda a derecha
  const chartSessions = historyData?.recentSessions ? [...historyData.recentSessions].reverse() : [];

  return (
    <>
    {historyData ? (
      <ScrollView showsVerticalScrollIndicator={false}>
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "flex-end",
            marginBottom: verticalScale(30),
            paddingTop: verticalScale(20),
          }}
        >
          {/* Max Volume (Left) */}
          <View style={{ alignItems: "center", width: "30%", zIndex: 10 }}>
            <MaterialCommunityIcons name="crown" size={scale(24)} color="#F59E0B" style={{ marginBottom: verticalScale(2) }} />
            <Text style={{ fontSize: moderateScale(11), color: colors.textSecondary, textAlign: "center", marginBottom: verticalScale(5) }} numberOfLines={1}>
              {t("historyModal.maxVolume")}
            </Text>
            <View style={{ backgroundColor: colors.surface, padding: moderateScale(10), borderRadius: scale(12), alignItems: "center", width: "100%", minHeight: verticalScale(75), justifyContent: "center", borderWidth: 1, borderColor: colors.border, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 }}>
              <Text style={{ fontSize: moderateScale(13), fontWeight: "bold", color: colors.textPrimary, textAlign: "center" }}>
                {historyData.maxVolume > 0 ? `${historyData.maxVolume.toLocaleString()} ${historyData.maxVolumeUnit === "lbs" ? "lb" : historyData.maxVolumeUnit}` : "-"}
              </Text>
              {historyData.maxVolumeSets && historyData.maxVolumeSets.length > 0 && (
                <Text style={{ fontSize: moderateScale(8), color: colors.textSecondary, textAlign: "center", marginTop: verticalScale(4) }}>
                  {historyData.maxVolumeSets.map((set: any) => {
                    let w = "";
                    if (set.weightUnit === "bars" || set.weightUnit === "plates") w = `${set.weight}`;
                    else if (set.weightUnit === "bodyweight") {
                      let unitToDisplay = set.bwUnit || (historyData.maxWeightUnit === "lbs" ? "lb" : "kg");
                      w = set.weight > 0 ? `BW+${set.weight} ${unitToDisplay}` : "BW";
                    }
                    else w = `${set.weight}${set.weightUnit === "lbs" ? "lb" : "kg"}`;
                    return `${w} x ${set.reps}`;
                  }).join(" • ")}
                </Text>
              )}
            </View>
          </View>

          {/* Max Weight (Center Podium) */}
          <View style={{ alignItems: "center", width: "35%", zIndex: 10 }}>
            <MaterialCommunityIcons name="crown" size={scale(32)} color="#F59E0B" style={{ marginBottom: verticalScale(2) }} />
            <Text style={{ fontSize: moderateScale(11), color: colors.textSecondary, textAlign: "center", marginBottom: verticalScale(5) }} numberOfLines={1}>
              {t("historyModal.maxWeight")}
            </Text>
            <View style={{ backgroundColor: colors.surface, padding: moderateScale(10), borderRadius: scale(12), alignItems: "center", width: "100%", minHeight: verticalScale(90), justifyContent: "center", borderWidth: 1, borderColor: colors.border, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 }}>
              <Text style={{ fontSize: moderateScale(15), fontWeight: "bold", color: colors.textPrimary, textAlign: "center" }}>
                {historyData.maxWeight > 0 ? `${historyData.maxWeight.toLocaleString()} ${historyData.maxWeightUnit === "lbs" ? "lb" : historyData.maxWeightUnit}` : "-"}
              </Text>
              {historyData.maxWeightSet && (
                <Text style={{ fontSize: moderateScale(8), color: colors.textSecondary, textAlign: "center", marginTop: verticalScale(4) }}>
                  {(() => {
                    const set = historyData.maxWeightSet;
                    let w = "";
                    if (set.weightUnit === "bars" || set.weightUnit === "plates") w = `${set.weight}`;
                    else if (set.weightUnit === "bodyweight") {
                      let unitToDisplay = set.bwUnit || (historyData.maxWeightUnit === "lbs" ? "lb" : "kg");
                      w = set.weight > 0 ? `BW+${set.weight} ${unitToDisplay}` : "BW";
                    }
                    else w = `${set.weight}${set.weightUnit === "lbs" ? "lb" : "kg"}`;
                    return `${w} x ${set.reps}`;
                  })()}
                </Text>
              )}
            </View>
          </View>

          {/* Max Bars/Plates or Empty (Right) */}
          <View style={{ alignItems: "center", width: "30%", zIndex: 10 }}>
            {historyData.maxBars > 0 ? (
              <>
                <MaterialCommunityIcons name="crown" size={scale(24)} color="#F59E0B" style={{ marginBottom: verticalScale(2) }} />
                <Text style={{ fontSize: moderateScale(11), color: colors.textSecondary, textAlign: "center", marginBottom: verticalScale(5) }} numberOfLines={1}>
                  {t("historyModal.maxBars")}
                </Text>
                <View style={{ backgroundColor: colors.surface, padding: moderateScale(10), borderRadius: scale(12), alignItems: "center", width: "100%", minHeight: verticalScale(75), justifyContent: "center", borderWidth: 1, borderColor: colors.border, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 }}>
                  <Text style={{ fontSize: moderateScale(13), fontWeight: "bold", color: colors.textPrimary, textAlign: "center" }}>
                    {historyData.maxBars}
                  </Text>
                </View>
              </>
            ) : historyData.maxPlates > 0 ? (
              <>
                <MaterialCommunityIcons name="crown" size={scale(24)} color="#F59E0B" style={{ marginBottom: verticalScale(2) }} />
                <Text style={{ fontSize: moderateScale(11), color: colors.textSecondary, textAlign: "center", marginBottom: verticalScale(5) }} numberOfLines={1}>
                  {t("historyModal.maxPlates")}
                </Text>
                <View style={{ backgroundColor: colors.surface, padding: moderateScale(10), borderRadius: scale(12), alignItems: "center", width: "100%", minHeight: verticalScale(75), justifyContent: "center", borderWidth: 1, borderColor: colors.border, shadowColor: "#000", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 5, elevation: 5 }}>
                  <Text style={{ fontSize: moderateScale(13), fontWeight: "bold", color: colors.textPrimary, textAlign: "center" }}>
                    {historyData.maxPlates}
                  </Text>
                </View>
              </>
            ) : (
              <View style={{ width: "100%", minHeight: verticalScale(75) }} />
            )}
          </View>
        </View>

        {/* Native Bar Chart */}
        {chartMaxWeight > 0 && chartSessions.length > 0 && (
          <View style={{ marginBottom: verticalScale(30) }}>
            <Text style={{ fontSize: moderateScale(16), fontWeight: "bold", color: colors.textPrimary, marginBottom: verticalScale(15) }}>
              {t("historyModal.chartTitle")}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-around", height: verticalScale(140), backgroundColor: colors.surface, borderRadius: scale(12), padding: moderateScale(15), borderWidth: 1, borderColor: colors.border }}>
              {chartSessions.map((session: any, index: number) => {
                let sessionMax = 0;
                let sessionMaxUnit = "";
                let sessionMaxNormalized = 0;

                session.sets.forEach((s: any) => {
                  if (s.type === "warmup" || s.weightUnit === "bars" || s.weightUnit === "plates" || s.weightUnit === "bodyweight") return;

                  const normalized = getNormalizedWeight(s.weight, s.weightUnit, chartBaseUnit);
                  // Encontramos el máximo basado en el peso normalizado para asegurar una comparación precisa
                  if (normalized > sessionMaxNormalized) {
                    sessionMaxNormalized = normalized;
                    sessionMax = s.weight;
                    sessionMaxUnit = s.weightUnit === "lbs" ? "lb" : "kg";
                  }
                });

                // La altura máxima de la barra es el 70% para dejar espacio para el texto
                const barHeight = sessionMaxNormalized > 0 ? (sessionMaxNormalized / chartMaxWeight) * 70 : 0;
                const dateObj = new Date(session.date);
                const dateString = `${dateObj.getDate()}/${dateObj.getMonth() + 1}`;

                return (
                  <View key={index} style={{ alignItems: "center", width: "15%", height: "100%", justifyContent: "flex-end" }}>
                    <Animated.Text entering={FadeIn.delay(450 + index * 90)} style={{ fontSize: moderateScale(9), color: colors.textSecondary, marginBottom: verticalScale(5) }} numberOfLines={1}>
                      {sessionMax > 0 ? `${Math.round(sessionMax)} ${sessionMaxUnit}` : ""}
                    </Animated.Text>
                    <GrowBar percent={barHeight} index={index} color={colors.primary} visible={sessionMax > 0} />
                    <Text style={{ fontSize: moderateScale(10), color: colors.textSecondary, marginTop: verticalScale(5) }} numberOfLines={1}>
                      {dateString}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        <Text style={{ fontSize: moderateScale(16), fontWeight: "bold", color: colors.textPrimary, marginBottom: verticalScale(10) }}>
          {t("historyModal.recentSessions")}
        </Text>

        {historyData.recentSessions.map((session: any, index: number) => (
          <Animated.View
            key={index}
            entering={FadeInDown.delay(150 + index * 70).duration(300)}
            style={{
              backgroundColor: colors.surface,
              borderRadius: scale(16),
              borderWidth: 1,
              borderColor: colors.border,
              padding: moderateScale(14),
              marginBottom: verticalScale(10),
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: scale(10), marginBottom: verticalScale(12) }}>
              <View style={{ width: scale(34), height: scale(34), borderRadius: scale(10), backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" }}>
                <Feather name="calendar" size={scale(16)} color={colors.textSecondary} />
              </View>
              <Text style={{ flex: 1, fontSize: moderateScale(14), fontWeight: "700", color: colors.textPrimary, textTransform: "capitalize" }} numberOfLines={1}>
                {new Date(session.date).toLocaleDateString(appLocale(), { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
              </Text>
              <View style={{ paddingHorizontal: scale(10), paddingVertical: verticalScale(3), borderRadius: scale(12), backgroundColor: colors.surfaceAlt }}>
                <Text style={{ fontSize: moderateScale(11), fontWeight: "700", color: colors.textSecondary }}>
                  {t("routines.n_sets", { count: session.sets.length })}
                </Text>
              </View>
            </View>

            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: scale(8) }}>
              {session.sets.map((set: any, sIdx: number) => {
                let formattedWeight = "";
                if (set.weightUnit === "bars" || set.weightUnit === "plates") {
                  const translatedUnit = t(`activeWorkout.units.${set.weightUnit}`);
                  formattedWeight = `${set.weight} ${translatedUnit}`;
                } else if (set.weightUnit === "bodyweight") {
                  let unitToDisplay = "";
                  if (set.bwUnit) {
                    unitToDisplay = set.bwUnit;
                  } else {
                    session.sets.forEach((st: any) => {
                      if (st.weightUnit === "kg" || st.weightUnit === "lbs") unitToDisplay = st.weightUnit === "lbs" ? "lb" : "kg";
                    });
                    if (!unitToDisplay) {
                      unitToDisplay = historyData.maxWeightUnit === "lbs" ? "lb" : "kg";
                    }
                  }
                  formattedWeight = set.weight > 0 ? `BW+${set.weight} ${unitToDisplay}` : "BW";
                } else if (set.weightUnit === "km" || set.weightUnit === "mi") {
                  const translatedUnit = t(`activeWorkout.units.${set.weightUnit}`);
                  formattedWeight = `${set.weight} ${translatedUnit}`;
                } else {
                  const unit = set.weightUnit === "lbs" ? "lb" : "kg";
                  formattedWeight = `${set.weight}${unit}`;
                }


                return (
                  <View
                    key={sIdx}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: scale(6),
                      backgroundColor: colors.surfaceAlt,
                      borderRadius: scale(20),
                      paddingVertical: verticalScale(5),
                      paddingLeft: scale(5),
                      paddingRight: scale(12),
                    }}
                  >
                    {/* Insignia del tipo de serie (D, T, B) o su número, como en el entrenamiento */}
                    <View
                      style={{
                        width: scale(20),
                        height: scale(20),
                        borderRadius: scale(10),
                        borderWidth: 1.5,
                        borderColor: getSetTypeColor(set.type, colors.border),
                        backgroundColor: isSpecialSetType(set.type) ? getSetTypeColor(set.type, colors.border) : "transparent",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Text style={{ fontSize: moderateScale(10), fontWeight: "800", color: isSpecialSetType(set.type) ? "#FFF" : colors.textPrimary }}>
                        {getSetTypeLabel(set.type, sIdx, session.sets)}
                      </Text>
                    </View>
                    <Text style={{ fontSize: moderateScale(13), fontWeight: "700", color: colors.textPrimary, fontVariant: ["tabular-nums"] }}>
                      {formattedWeight} × {set.reps}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Animated.View>
        ))}
      </ScrollView>
    ) : (
      <View style={{ paddingVertical: verticalScale(30), alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontSize: moderateScale(15), color: colors.textSecondary, textAlign: "center" }}>
          {t("historyModal.noHistory", "Aún no hay registros previos para este ejercicio.")}
        </Text>
      </View>
    )}
    </>
  );
};
