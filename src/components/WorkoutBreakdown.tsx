import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { supabase } from "../config/supabase";
import { useTheme } from "../context/ThemeContext";
import { getSetTypeColor, getSetTypeLabel, isSpecialSetType } from "../utils/setTypes";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";

/**
 * Bloques visuales compartidos por los detalles de entrenamiento (historial) y de rutina:
 * mosaicos de estadísticas, tarjetas de ejercicio y tabla de series.
 */

// Catálogo actual id -> grupo muscular, pedido una vez por sesión. Las rutinas viejas guardan
// grupos que ya no existen (p. ej. "arms", que se dividió en biceps/triceps).
let muscleCatalog: Promise<Record<string, string>> | null = null;
const loadMuscleCatalog = () =>
  (muscleCatalog ??= Promise.resolve(supabase.from("exercises").select("key, muscle_group")).then(({ data }) =>
    Object.fromEntries((data || []).map((e: any) => [e.key, e.muscle_group])),
  ).catch(() => {
    muscleCatalog = null; // sin red: reintentar la próxima vez
    return {};
  }));

const useMuscleCatalog = () => {
  const [map, setMap] = useState<Record<string, string>>({});
  useEffect(() => {
    let alive = true;
    loadMuscleCatalog().then((m) => alive && setMap(m));
    return () => { alive = false; };
  }, []);
  return map;
};

/** Nombre traducido del grupo muscular actual de un ejercicio (nada si no tiene traducción). */
export const MuscleLabel = ({ id, fallback, style }: { id?: string; fallback?: string; style?: any }) => {
  const { t, i18n } = useTranslation();
  const catalog = useMuscleCatalog();
  const muscle = (id && catalog[id]) || fallback;
  if (!muscle || !i18n.exists(`muscles.${muscle}`)) return null;
  return <Text style={style}>{t(`muscles.${muscle}`)}</Text>;
};


type Stat = { icon: React.ComponentProps<typeof Feather>["name"]; value: string; label: string };

/** Fila de mosaicos con ícono, número grande y etiqueta. */
export const StatTiles = ({ stats }: { stats: Stat[] }) => {
  const { colors } = useTheme();
  return (
    <View style={s.tilesRow}>
      {stats.map((st) => (
        <View key={st.label} style={[s.tile, { backgroundColor: colors.surfaceAlt }]}>
          <Feather name={st.icon} size={scale(16)} color={colors.textSecondary} />
          <Text style={[s.tileValue, { color: colors.textPrimary }]} numberOfLines={1} adjustsFontSizeToFit>
            {st.value}
          </Text>
          <Text style={[s.tileLabel, { color: colors.textSecondary }]} numberOfLines={1}>
            {st.label}
          </Text>
        </View>
      ))}
    </View>
  );
};

/** Insignia de la serie: número o letra de su tipo (W, D, T, B) con su color, como en el entrenamiento. */
const SetBadge = ({ set, index, sets }: { set: any; index: number; sets: any[] }) => {
  const { colors } = useTheme();
  const special = isSpecialSetType(set?.type);
  const color = getSetTypeColor(set?.type, colors.border);
  return (
    <View style={[s.setBadge, { borderColor: color, backgroundColor: special ? color : "transparent" }]}>
      <Text style={[s.setBadgeText, { color: special ? "#FFF" : colors.textPrimary }]}>{getSetTypeLabel(set?.type, index, sets)}</Text>
    </View>
  );
};

/** Peso y unidad de una serie tal como se mostraba antes (BW, +peso, barras, kg/lb). */
const formatLoad = (set: any, t: any) => {
  if (set.weightUnit === "bodyweight") return set.weight > 0 ? `BW +${set.weight}` : "BW";
  if (["bars", "plates"].includes(set.weightUnit)) return `${set.weight} ${t(`unitSelection.${set.weightUnit}`)}`;
  return `${set.weight} ${set.weightUnit === "lbs" ? "lb" : "kg"}`;
};

/**
 * Lista de ejercicios en tarjetas. En "history" muestra la tabla de series;
 * en "routine" solo el número de series.
 */
export const ExerciseBreakdownList = ({
  exercises,
  mode,
  onPressExercise,
}: {
  exercises: any[];
  mode: "history" | "routine";
  onPressExercise?: (details: any) => void;
}) => {
  const { t, i18n } = useTranslation();
  const { colors } = useTheme();
  const muscleById = useMuscleCatalog();

  return (
    <View>
      <View style={s.sectionHeader}>
        <Text style={[s.sectionTitle, { color: colors.textPrimary }]}>{t("routines.exercises")}</Text>
        <Text style={[s.sectionCount, { color: colors.textSecondary }]}>{exercises?.length || 0}</Text>
      </View>

      {exercises?.map((exercise: any, index: number) => {
        const details = exercise.exerciseDetails;
        const name = details?.id ? t(`exercises.${details.id}`) : t("routines.exercise");
        const muscle = (details?.id && muscleById[details.id]) || details?.muscleGroup;
        const isCardio = muscle === "cardio";
        const sets = exercise.sets || [];

        return (
          <TouchableOpacity
            key={index}
            disabled={!onPressExercise}
            activeOpacity={0.7}
            onPress={() => onPressExercise?.(details)}
            style={[s.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <View style={s.cardHeader}>
              <View style={[s.indexBadge, { backgroundColor: colors.surfaceAlt }]}>
                <Text style={[s.indexText, { color: colors.textPrimary }]}>{index + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.exerciseName, { color: colors.textPrimary }]}>
                  {name}
                  {onPressExercise && (
                    <Text>
                      {"  "}
                      <Feather name="info" size={scale(14)} color={colors.textSecondary} />
                    </Text>
                  )}
                </Text>
                {muscle && i18n.exists(`muscles.${muscle}`) && (
                  <Text style={[s.muscle, { color: colors.textSecondary }]}>{t(`muscles.${muscle}`)}</Text>
                )}
              </View>
              {mode === "routine" && (
                <View style={[s.chip, { backgroundColor: colors.surfaceAlt }]}>
                  <Text style={[s.chipText, { color: colors.textPrimary }]}>
                    {t("routines.n_sets", { count: sets.length })}
                  </Text>
                </View>
              )}
            </View>

            {mode === "routine" && sets.length > 0 && (
              <View style={s.badgeRow}>
                {sets.map((set: any, setIdx: number) => (
                  <SetBadge key={setIdx} set={set} index={setIdx} sets={sets} />
                ))}
              </View>
            )}

            {mode === "history" && sets.length > 0 && (
              <View style={s.table}>
                <View style={s.tableRow}>
                  <Text style={[s.th, s.colSet, { color: colors.textSecondary }]}>{t("activeWorkout.set").toUpperCase()}</Text>
                  <Text style={[s.th, s.colVal, { color: colors.textSecondary }]}>
                    {(isCardio ? t(`activeWorkout.units.${sets[0]?.weightUnit}`) : t("activeWorkout.weight")).toUpperCase()}
                  </Text>
                  <Text style={[s.th, s.colVal, { color: colors.textSecondary }]}>
                    {(isCardio ? t("activeWorkout.minutesShort") : t("activeWorkout.reps")).toUpperCase()}
                  </Text>
                </View>
                {sets.map((set: any, setIdx: number) => (
                  <View
                    key={setIdx}
                    style={[s.tableRow, s.setRow, setIdx % 2 === 0 && { backgroundColor: colors.surfaceAlt }]}
                  >
                    <View style={s.colSet}>
                      <SetBadge set={set} index={setIdx} sets={sets} />
                    </View>
                    <Text style={[s.td, s.colVal, { color: colors.textPrimary }]}>
                      {isCardio ? set.weight : formatLoad(set, t)}
                    </Text>
                    <Text style={[s.td, s.colVal, { color: colors.textPrimary }]}>{set.reps}</Text>
                  </View>
                ))}
              </View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const s = StyleSheet.create({
  tilesRow: { flexDirection: "row", gap: scale(8), marginBottom: verticalScale(24) },
  tile: {
    flex: 1,
    borderRadius: scale(14),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(10),
    gap: verticalScale(4),
  },
  tileValue: { fontSize: moderateScale(18), fontWeight: "800", fontVariant: ["tabular-nums"] },
  tileLabel: { fontSize: moderateScale(11), fontWeight: "600" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: scale(8),
    marginBottom: verticalScale(12),
  },
  sectionTitle: { fontSize: moderateScale(18), fontWeight: "800" },
  sectionCount: { fontSize: moderateScale(14), fontWeight: "600" },
  card: {
    borderRadius: scale(16),
    borderWidth: StyleSheet.hairlineWidth * 2,
    padding: scale(14),
    marginBottom: verticalScale(12),
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: scale(12) },
  indexBadge: {
    width: scale(32),
    height: scale(32),
    borderRadius: scale(10),
    alignItems: "center",
    justifyContent: "center",
  },
  indexText: { fontSize: moderateScale(14), fontWeight: "800" },
  exerciseName: { fontSize: moderateScale(15), fontWeight: "700" },
  muscle: { fontSize: moderateScale(12), marginTop: verticalScale(2) },
  chip: { paddingHorizontal: scale(10), paddingVertical: verticalScale(4), borderRadius: scale(12) },
  chipText: { fontSize: moderateScale(12), fontWeight: "700" },
  table: { marginTop: verticalScale(12) },
  tableRow: { flexDirection: "row", alignItems: "center", paddingHorizontal: scale(6) },
  setRow: { paddingVertical: verticalScale(8), borderRadius: scale(10) },
  th: { fontSize: moderateScale(11), fontWeight: "700", letterSpacing: 0.5, paddingBottom: verticalScale(6) },
  td: { fontSize: moderateScale(15), fontWeight: "700", fontVariant: ["tabular-nums"] },
  colSet: { width: scale(56) },
  colVal: { flex: 1, textAlign: "center" },
  setBadge: {
    width: scale(26),
    height: scale(26),
    borderRadius: scale(13),
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeRow: { flexDirection: "row", flexWrap: "wrap", gap: scale(6), marginTop: verticalScale(12), paddingLeft: scale(44) },
  setBadgeText: { fontSize: moderateScale(12), fontWeight: "800" },
});
