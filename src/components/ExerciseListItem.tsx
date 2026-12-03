import { Feather, Ionicons } from "@expo/vector-icons";
import React from "react";
import { LayoutAnimation, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScaleDecorator } from "react-native-draggable-flatlist";
import { TouchableOpacity as GHTouchableOpacity, Swipeable } from "react-native-gesture-handler";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { useTheme } from "../context/ThemeContext";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { getSetTypeBackground, getSetTypeColor, getSetTypeLabel } from "../utils/setTypes";

// Récord de peso: dorado con trofeo. Récord de volumen (mejor serie): morado con tendencia.
const PR_STYLE = {
  weight: { color: "#EAB308", icon: "trophy" },
  volume: { color: "#A855F7", icon: "trending-up" },
} as const;

type PrKind = keyof typeof PR_STYLE;
type SetRecords = { weight?: string; volume?: string };

/** Tipo que pinta la fila: si la serie rompió ambos récords, manda el de peso. */
const rowPrKind = (pr: SetRecords | undefined, completed: boolean): PrKind | undefined =>
  !completed || !pr ? undefined : pr.weight ? "weight" : pr.volume ? "volume" : undefined;

// El récord se dibuja en capas aparte siempre montadas. Cambiar el borde/fondo de la propia fila
// (que tiene overflow: hidden) o montar/desmontar vistas animadas dentro de ella hacía que en
// Android (arquitectura nueva) su contenido dejara de verse.

const ROW_RADIUS = scale(8);
const FILL = { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, borderRadius: ROW_RADIUS } as const;

/**
 * Fondo del récord (debajo del contenido): tapa el verde de "completada" con el tinte del récord
 * y hace un destello al lograrlo. Siempre montado; sin récord es transparente.
 */
const PrBackground = ({ kind, base }: { kind?: PrKind; base: string }) => {
  const o = useSharedValue(0);
  React.useEffect(() => {
    o.value = 0;
    if (kind) {
      o.value = 0.45;
      o.value = withTiming(0, { duration: 1100 });
    }
  }, [kind]);
  const glow = useAnimatedStyle(() => ({ opacity: o.value }));
  const color = kind ? PR_STYLE[kind].color : "transparent";
  return (
    <View pointerEvents="none" style={[FILL, { backgroundColor: kind ? base : "transparent" }]}>
      <View style={[FILL, { backgroundColor: kind ? color + "30" : "transparent" }]} />
      <Animated.View style={[FILL, { backgroundColor: color }, glow]} />
    </View>
  );
};

const CAPTION_MS = 3500;

/** Leyendas del récord: aparecen al lograrlo y se desvanecen solas para que la lista quede limpia. */
const PrCaptions = ({ records }: { records?: SetRecords }) => {
  const key = records ? `${records.weight ?? ""}|${records.volume ?? ""}` : "";
  const [visible, setVisible] = React.useState(false);
  const o = useSharedValue(0);
  React.useEffect(() => {
    if (!key) {
      setVisible(false);
      return;
    }
    setVisible(true);
    o.value = withTiming(1, { duration: 200 });
    const fade = setTimeout(() => (o.value = withTiming(0, { duration: 350 })), CAPTION_MS);
    const hide = setTimeout(() => setVisible(false), CAPTION_MS + 380);
    return () => {
      clearTimeout(fade);
      clearTimeout(hide);
    };
  }, [key]);
  const style = useAnimatedStyle(() => ({ opacity: o.value }));
  if (!visible || !records) return null;
  return (
    <Animated.View style={style}>
      {(["weight", "volume"] as PrKind[])
        .filter((k) => records[k])
        .map((k) => (
          <View key={k} style={{ flexDirection: "row", alignItems: "center", gap: scale(5), paddingLeft: scale(10), paddingTop: verticalScale(5) }}>
            <Ionicons name={PR_STYLE[k].icon} size={scale(12)} color={PR_STYLE[k].color} />
            <Text style={{ color: PR_STYLE[k].color, fontSize: moderateScale(12), fontWeight: "700" }}>{records[k]}</Text>
          </View>
        ))}
    </Animated.View>
  );
};

/** Escala con "pop" cuando cambia el récord de la serie. */
const PopOnChange = ({ trigger, children }: { trigger?: string; children: React.ReactNode }) => {
  const sc = useSharedValue(1);
  React.useEffect(() => {
    if (!trigger) return;
    sc.value = 0.4;
    sc.value = withTiming(1, { duration: 280 });
  }, [trigger]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: sc.value }] }));
  return <Animated.View style={style}>{children}</Animated.View>;
};





/**
 * Componente que representa un ejercicio dentro de la lista de ejercicios activos, mostrando su nombre, sets, pesos, repeticiones y permitiendo marcar sets como completados, editar valores y acceder a detalles o temporizador de descanso.
 */
export const ExerciseListItem = React.memo(
  ({
    exercise,
    drag,
    isActive,
    styles,
    colors,
    t,
    isReadonly,
    unitText,
    measurementSystem,
    onDetails,
    onOpenHistory,
    onRemoveEx,
    onOpenRest,
    onUnitModal,
    onRemoveSet,
    getPrevSet,
    onSetChange,
    onOpenSetTypeModal,
    onToggleCompletion,
    onAddSet,
    prRecords,
  }: any) => {
    const { isDarkMode } = useTheme();
    const [swipingSets, setSwipingSets] = React.useState<Record<string, boolean>>({});
    const isCardio = exercise.exerciseDetails.muscleGroup === "cardio";

    const hasBodyweightSet = exercise.sets.some(
      (s: any) => s.weightUnit === "bodyweight",
    );

    const hasCompletedSets = exercise.sets.some((s: any) => s.completed);

    const handleAddSet = () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      onAddSet(exercise.id);
    };

    const handleRemoveSet = (setId: string) => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      onRemoveSet(exercise.id, setId);
    };

    const handleRemoveEx = () => {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
      if (onRemoveEx) onRemoveEx(exercise.id);
    };

    return (
      <ScaleDecorator>
        <View
          style={[styles.exerciseCard, isActive && styles.exerciseCardActive]}
        >
          <View style={styles.exerciseHeaderRow}>
            <TouchableOpacity
              style={[
                styles.exerciseHeader,
                { flex: 1, flexDirection: "column", alignItems: "flex-start" },
              ]}
              onPress={() => onDetails(exercise.exerciseDetails)}
              activeOpacity={0.7}
            >
              <Text style={styles.exerciseName}>
                {t(`exercises.${exercise.exerciseDetails.id}`)}{" "}
                <Feather
                  name="info"
                  size={scale(16)}
                  color={colors.textSecondary}
                />
              </Text>
            </TouchableOpacity>

            {!isReadonly && (
              <TouchableOpacity
                onPressIn={drag}
                style={{
                  paddingVertical: verticalScale(4),
                  paddingLeft: scale(12),
                }}
              >
                <Feather
                  name="menu"
                  size={scale(24)}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.exerciseRestIndicator}
            onPress={() =>
              onOpenRest(exercise.id, exercise.restTimeSeconds || 90)
            }
          >
            <Feather name="clock" size={scale(14)} color={colors.textSecondary} />
            <Text style={styles.exerciseRestText}>
              {t("activeWorkout.restTimer")}:{" "}
              {Math.floor((exercise.restTimeSeconds || 90) / 60)}:
              {((exercise.restTimeSeconds || 90) % 60)
                .toString()
                .padStart(2, "0")}
            </Text>
          </TouchableOpacity>

          {hasBodyweightSet && (
            <View
              style={{
                paddingHorizontal: scale(15),
                marginBottom: verticalScale(5),
              }}
            >
              <Text
                style={{
                  fontSize: moderateScale(11),
                  color: colors.textSecondary,
                  fontStyle: "italic",
                }}
              >
                {t("unitSelection.bodyweight_desc")}
              </Text>
            </View>
          )}

          <View style={styles.tableHeader}>
            <Text style={styles.colSetHeader}>{t("activeWorkout.set").toUpperCase()}</Text>

            <View style={[styles.colPrevHeader, { alignItems: 'center', justifyContent: 'center' }]}>
              <TouchableOpacity
                style={[styles.unitButton, { paddingHorizontal: scale(5) }]}
                onPress={() => onOpenHistory && onOpenHistory(exercise.exerciseDetails)}
              >
                <Text style={[styles.unitButtonText, { fontSize: moderateScale(9) }]} numberOfLines={1} adjustsFontSizeToFit>
                  {t("activeWorkout.previous").toUpperCase()}
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.colInputHeader}>
              <TouchableOpacity
                style={[styles.unitButton, hasCompletedSets && { opacity: 0.5 }]}
                onPress={() => {
                  if (!hasCompletedSets) {
                    onUnitModal(exercise.id);
                  }
                }}
                disabled={hasCompletedSets}
              >
                <Text style={styles.unitButtonText}>{unitText}</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.colInputHeader}>
              <Text style={styles.tableHeaderText}>
                {isCardio
                  ? t("activeWorkout.timeMin")
                  : t("activeWorkout.reps")}
              </Text>
            </View>
            <View style={styles.colCheckHeader}>
              <Feather
                name="check"
                size={scale(14)}
                color={colors.textSecondary}
              />
            </View>
          </View>

          {exercise.sets.map((set: any, setIndex: number) => {
            const prevData = getPrevSet(exercise.exerciseDetails.id, setIndex);

            const renderLeftActions = () => {
              if (isReadonly || set.completed) return null;
              return (
                <GHTouchableOpacity
                  style={{
                    justifyContent: "center",
                    alignItems: "center",
                    width: scale(50),
                    height: "100%",
                  }}
                  onPress={() => handleRemoveSet(set.id)}
                >
                  <Feather name="trash-2" size={scale(24)} color="#EF4444" />
                </GHTouchableOpacity>
              );
            };

            return (
              <View key={set.id} style={{ marginBottom: verticalScale(5) }}>
                <Swipeable
                  renderLeftActions={renderLeftActions}
                  overshootLeft={false}
                  onSwipeableWillOpen={() => setSwipingSets(prev => ({ ...prev, [set.id]: true }))}
                  onSwipeableWillClose={() => setSwipingSets(prev => ({ ...prev, [set.id]: false }))}
                >
                  <View
                    style={[
                      styles.setRow,
                      {
                        marginBottom: 0,
                        overflow: "hidden",
                        borderLeftWidth: (!isReadonly && !set.completed) ? scale(4) : 0,
                        borderLeftColor: (!isReadonly && !set.completed) ? "rgba(239, 68, 68, 0.4)" : "transparent",
                        backgroundColor: getSetTypeBackground(set.type, isDarkMode)
                      },
                      set.completed && styles.setRowCompleted,
                      swipingSets[set.id] && { backgroundColor: "rgba(239, 68, 68, 0.15)" }
                    ]}
                  >
                    <PrBackground kind={rowPrKind(prRecords?.[set.id], set.completed)} base={colors.surface} />
                    <View style={styles.colSet}>
                      {(() => {
                        const prKind = rowPrKind(prRecords?.[set.id], set.completed);
                        return (
                      <GHTouchableOpacity
                        onPress={() => {
                          if (!isReadonly && !set.completed && onOpenSetTypeModal) {
                            onOpenSetTypeModal(exercise.id, set.id, set.type || "normal");
                          }
                        }}
                        disabled={isReadonly || set.completed}
                        accessibilityLabel={prKind ? [prRecords[set.id].weight, prRecords[set.id].volume].filter(Boolean).join(". ") : undefined}
                        style={{
                          backgroundColor: prKind
                            ? PR_STYLE[prKind].color
                            : (set.type && set.type !== "normal") ? getSetTypeColor(set.type, colors.surface) : "rgba(0,0,0,0.05)",
                          width: scale(28),
                          height: scale(28),
                          borderRadius: scale(14),
                          justifyContent: "center",
                          alignItems: "center",
                          borderWidth: prKind || (set.type && set.type !== "normal") ? 0 : 1,
                          borderColor: colors.border,
                        }}
                      >
                        <PopOnChange trigger={prKind}>
                          {prKind ? (
                            <Ionicons name={PR_STYLE[prKind].icon} size={scale(15)} color="#FFF" />
                          ) : (
                            <Text style={[styles.setText, { color: (set.type && set.type !== "normal") ? "#FFF" : colors.textPrimary }]}>
                              {getSetTypeLabel(set.type, setIndex, exercise.sets)}
                            </Text>
                          )}
                        </PopOnChange>
                      </GHTouchableOpacity>
                        );
                      })()}
                    </View>

                    <View style={styles.colPrev}>
                      <Text style={styles.prevText}>{prevData || "-"}</Text>
                    </View>

                    {/* Si es cardio, weight funge como "distancia" */}
                    <View style={styles.colInput}>
                      <TextInput
                        style={[
                          styles.input,
                          set.completed && styles.inputDisabled,
                        ]}
                        keyboardType="numeric"
                        value={set.weight ? set.weight.toString() : ""}
                        placeholder=""
                        placeholderTextColor={colors.textSecondary}
                        onChangeText={(val) =>
                          onSetChange(exercise.id, set.id, "weight", val)
                        }
                        editable={!set.completed}
                      />
                      {/* Indicador dinámico de unidad para lastre */}
                      {set.weightUnit === "bodyweight" && (
                        <Text
                          style={{
                            position: "absolute",
                            right: scale(8),
                            fontSize: moderateScale(9),
                            color: colors.textSecondary,
                          }}
                        >
                          {measurementSystem === "metric" ? "kg" : "lbs"}
                        </Text>
                      )}
                    </View>

                    {/* Si es cardio, reps funge como "tiempo en segundos" */}
                    <View style={styles.colInput}>
                      <TextInput
                        style={[
                          styles.input,
                          set.completed && styles.inputDisabled,
                        ]}
                        keyboardType="numeric"
                        value={set.reps ? set.reps.toString() : ""}
                        placeholder=""
                        placeholderTextColor={colors.textSecondary}
                        onChangeText={(val) =>
                          onSetChange(exercise.id, set.id, "reps", val)
                        }
                        editable={!set.completed}
                        selectTextOnFocus={false}
                        underlineColorAndroid="transparent"
                      />
                    </View>
                    <View style={styles.colCheck}>
                      <TouchableOpacity
                        style={[
                          styles.checkButton,
                          set.completed
                            ? styles.checkButtonActive
                            : styles.checkButtonInactive,
                        ]}
                        onPress={() =>
                          onToggleCompletion(
                            exercise.id,
                            set.id,
                            exercise.restTimeSeconds || 90,
                          )
                        }
                      >
                        <Feather
                          name="check"
                          size={scale(16)}
                          color={set.completed ? "#FFF" : colors.border}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </Swipeable>
                <PrCaptions records={set.completed ? prRecords?.[set.id] : undefined} />
              </View>
            );
          })}

          {!isReadonly && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginTop: verticalScale(10),
              }}
            >
              <TouchableOpacity
                style={[
                  styles.addSetButton,
                  { flex: 1, marginTop: 0, marginRight: scale(10) },
                ]}
                onPress={handleAddSet}
              >
                <Feather
                  name="plus"
                  size={scale(16)}
                  color={colors.textPrimary}
                  style={styles.addSetIcon}
                />
                <Text style={styles.addSetText}>
                  {t("activeWorkout.addSet")}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleRemoveEx}
                style={{
                  backgroundColor: "rgba(239, 68, 68, 0.1)",
                  paddingHorizontal: scale(15),
                  paddingVertical: verticalScale(10),
                  borderRadius: scale(8),
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Feather name="trash-2" size={scale(18)} color="#EF4444" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScaleDecorator>
    );
  },
);
ExerciseListItem.displayName = "ExerciseListItem";
