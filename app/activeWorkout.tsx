import { AntDesign, Feather } from "@expo/vector-icons";
import React, { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import DraggableFlatList, {
  RenderItemParams,
} from "react-native-draggable-flatlist";
import Animated, { interpolate, useAnimatedKeyboard, useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { moderateScale, scale, verticalScale } from "../src/utils/Responsive";

import { useActiveWorkoutScreen } from "../hooks/useActiveWorkout";
import {
  ExerciseType,
  RoutineExercise,
  useRoutines,
} from "../hooks/useRoutines";
import { ExerciseListItem } from "../src/components/ExerciseListItem";
import { ExerciseSelectorModal } from "../src/components/ExerciseSelectorModal";
import { ExerciseHistoryModal } from "../src/components/ExerciseHistoryModal";
import { ExerciseDetailsModal } from "../src/components/RoutinesModals";
import { SetTypeSelectorModal } from "../src/components/SetTypeSelectorModal";
import { WorkoutSummaryModal } from "../src/components/WorkoutSummaryModal";
import { RestProgressBar } from "../src/components/RestProgressBar";
import { useTheme } from "../src/context/ThemeContext";
import { getStyles } from "../src/styles/ActiveWorkout.styles";
import * as Haptics from "expo-haptics";
import { playAppSound } from "../src/components/GamificationModals";

/**
 * Vista principal del entrenamiento activo. Muestra la lista de ejercicios, estadísticas en tiempo real, y maneja toda la lógica de interacción durante el entrenamiento
 * @param param0
 * @returns
 */
const EmptyWorkoutView = ({ router, styles, t }: any) => (
  <View style={[styles.container, styles.emptyContainer]}>
    <Text style={styles.emptyText}>{t("activeWorkout.noActiveRoutine")}</Text>
    <TouchableOpacity onPress={() => router.back()} style={styles.emptyBtn}>
      <Text style={styles.emptyBtnText}>{t("common.back")}</Text>
    </TouchableOpacity>
  </View>
);

/**
 * Función auxiliar para formatear el tiempo de descanso en formato mm:ss
 * @param seconds
 * @returns
 */
const formatRestTimeStr = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
};

/**
 * Pantalla principal del entrenamiento activo. Muestra la lista de ejercicios, estadísticas en tiempo real, y maneja toda la lógica de interacción durante el entrenamiento
 * @returns
 */
export default function ActiveWorkoutScreen() {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const { exercisesDb } = useRoutines();

  const {
    t,
    router,
    activeRoutine,
    elapsedSeconds,
    restTimeRemaining,
    isResting,
    showSummary,
    stats,
    muscleDistribution,
    handleSetChange,
    measurementSystem,
    changeExerciseUnit,
    changeSetType,
    addSetToExercise,
    removeSetFromExercise,
    toggleSetCompletion,
    stopRestTimer,
    reorderActiveExercises,
    formatTime,
    handleMinimize,
    handleFinishWorkout,
    handleCloseSummary,
    handleCancelWorkout,
    updateExerciseRestTime,
    getPreviousSet,
    getExerciseHistoryDetails,
    checkPersonalRecord,
    isSavingHistory,
    addExercisesToActiveRoutine,
    removeExerciseFromActiveRoutine,
    isLoaded,
    isStarting,
    adjustRestTime,
  } = useActiveWorkoutScreen();

  const [restEditExId, setRestEditExId] = useState<string | null>(null);
  const [tempRest, setTempRest] = useState(90);
  // Copia de los números del resumen al cerrarlo: los datos se borran de inmediato
  // y la pantalla baja mostrando solo el resumen, sin parpadear a ceros ni al estado vacío.
  const [closingSummary, setClosingSummary] = useState<any>(null);
  // Récords de este entrenamiento: setId -> textos de cada tipo que tiene esa serie.
  // Solo queda en la mejor (la última) serie de cada tipo por ejercicio: un récord nuevo de peso
  // le quita el de peso a la serie anterior, pero no el de volumen, y viceversa.
  const [prRecords, setPrRecords] = useState<Record<string, { exId: string; weight?: string; volume?: string }>>({});

  // Al marcar una serie: primero se revisa si es récord personal, luego se completa como siempre.
  // Al desmarcarla, su récord se quita.
  const handleToggleCompletion = (exId: string, setId: string, defaultRest: number) => {
    const pr = checkPersonalRecord(exId, setId);
    setPrRecords((prev) => {
      const next: typeof prev = {};
      for (const [id, r] of Object.entries(prev)) {
        if (id === setId) continue;
        const kept = { ...r };
        if (pr && r.exId === exId) {
          if (pr.weight) delete kept.weight;
          if (pr.volume) delete kept.volume;
        }
        if (kept.weight || kept.volume) next[id] = kept;
      }
      if (pr) next[setId] = { exId, ...pr };
      return next;
    });
    if (pr) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playAppSound("streak");
    }
    toggleSetCompletion(exId, setId, defaultRest);
  };
  const [unitModalExId, setUnitModalExId] = useState<string | null>(null);
  const [detailsExercise, setDetailsExercise] = useState<ExerciseType | null>(
    null,
  );
  const [exerciseModalVisible, setExerciseModalVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);
  const [tempSelectedExercises, setTempSelectedExercises] = useState<
    ExerciseType[]
  >([]);
  const [historyModalExDetails, setHistoryModalExDetails] = useState<ExerciseType | null>(null);
  const [setTypeModalData, setSetTypeModalData] = useState<{ exId: string; setId: string; currentType: string } | null>(null);

  const keyboard = useAnimatedKeyboard();
  const insetsBottom = insets.bottom;
  const defaultPadding = Math.max(verticalScale(40), insetsBottom + verticalScale(15));
  const activePadding = verticalScale(15);

  const animatedKeyboardStyle = useAnimatedStyle(() => {
    const kbHeight = keyboard.height.value;

    return {
      transform: [{ translateY: -kbHeight }],
      paddingBottom: interpolate(kbHeight, [0, 50], [defaultPadding, activePadding], "clamp"),
    };
  });

  const volumeUnitText = measurementSystem === "metric" ? "kg" : "lbs";

  const isReadonly = !!activeRoutine?.originalCreatorId;

  /**
   * Abre el modal para editar el tiempo de descanso de un ejercicio específico. Guarda temporalmente el ID del ejercicio y el tiempo de descanso actual para su edición.
   */
  const openRestEditor = useCallback((exId: string, currentRest: number) => {
    setRestEditExId(exId);
    setTempRest(currentRest);
  }, []);

  /**
   * Guarda el nuevo tiempo de descanso editado para el ejercicio correspondiente. Llama a la función de actualización del tiempo de descanso y cierra el modal de edición.
   */
  const saveRestTime = () => {
    if (restEditExId) updateExerciseRestTime(restEditExId, tempRest);
    setRestEditExId(null);
  };

  /**
   * Abre el modal para seleccionar la unidad de peso de un ejercicio específico. Guarda temporalmente el ID del ejercicio para su edición.
   * @param unit
   */
  const handleUnitSelect = (unit: any) => {
    if (unitModalExId) changeExerciseUnit(unitModalExId, unit);
    setUnitModalExId(null);
  };

  /**
   * Abre el modal para seleccionar ejercicios y agregarlos a la rutina activa. Resetea los estados relacionados con la búsqueda y selección de ejercicios para asegurar una experiencia limpia cada vez que se abre el modal.
   */
  const openExerciseSelector = () => {
    setSearchQuery("");
    setSelectedMuscle(null);
    setTempSelectedExercises([]);
    setExerciseModalVisible(true);
  };

  /**
   * Agrega o remueve un ejercicio de la selección temporal dependiendo de si ya está seleccionado o no. Esto permite al usuario seleccionar múltiples ejercicios antes de confirmar su adición a la rutina activa.
   * @param exercise
   */
  const toggleExerciseSelection = (exercise: ExerciseType) => {
    setTempSelectedExercises((prev) => {
      const exists = prev.find((e) => e.id === exercise.id);
      if (exists) return prev.filter((e) => e.id !== exercise.id);
      return [...prev, exercise];
    });
  };

  /**
   * Confirma la selección de ejercicios y los agrega a la rutina activa. Convierte los ejercicios seleccionados en el formato requerido por la rutina activa, asignándoles IDs únicos, tiempos de descanso predeterminados, y una configuración inicial de sets. Luego llama a la función para agregar estos ejercicios a la rutina activa y cierra el modal de selección.
   */
  const confirmSelectedExercises = () => {
    const newExercises: RoutineExercise[] = tempSelectedExercises.map((ex) => {
      const isCardio = ex.muscleGroup === "cardio";
      const isBodyweight = ex.equipment === "bodyweight";

      let defaultUnit: any = "kg";
      if (isCardio) {
        defaultUnit = measurementSystem === "metric" ? "km" : "mi";
      } else if (isBodyweight) {
        defaultUnit = "bodyweight";
      } else {
        defaultUnit = measurementSystem === "metric" ? "kg" : "lbs";
      }

      return {
        id: Math.random().toString(36).substr(2, 9),
        exerciseDetails: ex,
        restTimeSeconds: 90,
        sets: [
          {
            id: Math.random().toString(36).substr(2, 9),
            type: "normal",
            reps: 0,
            weight: 0,
            weightUnit: defaultUnit,
            completed: false,
          },
        ],
      };
    });
    addExercisesToActiveRoutine(newExercises);
    setExerciseModalVisible(false);
  };

  /**
   * Filtra la base de datos de ejercicios según la consulta de búsqueda y el grupo muscular seleccionado. Utiliza useMemo para optimizar el rendimiento, evitando cálculos innecesarios en cada renderizado a menos que los parámetros de búsqueda o selección cambien.
   */
  const filteredExercises = useMemo(() => {
    return exercisesDb.filter((ex) => {
      const exerciseName = t(`exercises.${ex.id}`).toLowerCase();
      const matchesSearch = exerciseName.includes(searchQuery.toLowerCase());
      const matchesMuscle = selectedMuscle
        ? ex.muscleGroup === selectedMuscle
        : true;
      return matchesSearch && matchesMuscle;
    });
  }, [searchQuery, selectedMuscle, t, exercisesDb]);

  /**
   * Calcula la lista de grupos musculares únicos presentes en la base de datos de ejercicios. Esto se utiliza para mostrar opciones de filtrado por grupo muscular en el modal de selección de ejercicios. Utiliza useMemo para evitar cálculos innecesarios en cada renderizado, recalculando solo cuando la base de datos de ejercicios cambia.
   */
  const uniqueMuscles = useMemo(
    () => [...new Set(exercisesDb.map((ex) => ex.muscleGroup))],
    [exercisesDb],
  );

  /**
   * Renderiza cada ejercicio en la lista de ejercicios activos como un componente ExerciseListItem, pasando todas las props necesarias para su correcta visualización e interacción. Esto incluye funciones para manejar cambios en los sets, toggling de completado, edición de descanso, selección de unidad, y más. Utiliza useCallback para evitar recrear esta función en cada renderizado, mejorando el rendimiento al mantener la misma referencia a menos que las dependencias cambien.
   */
  const renderDraggableExercise = useCallback(
    ({ item: exercise, drag, isActive }: RenderItemParams<RoutineExercise>) => {
      const isCardio = exercise.exerciseDetails.muscleGroup === "cardio";

      let currentUnit = exercise.sets[0]?.weightUnit;

      if (isCardio && (currentUnit === "kg" || currentUnit === "lbs")) {
        currentUnit = measurementSystem === "metric" ? "km" : "mi";
      }

      const unitText = currentUnit
        ? t(`activeWorkout.units.${currentUnit}`)
        : isCardio
          ? measurementSystem === "metric"
            ? "km"
            : "mi"
          : "KG";

      return (
        <ExerciseListItem
          exercise={exercise}
          drag={drag}
          isActive={isActive}
          colors={colors}
          styles={styles}
          t={t}
          isReadonly={isReadonly}
          unitText={unitText}
          measurementSystem={measurementSystem}
          onDetails={setDetailsExercise}
          onOpenHistory={setHistoryModalExDetails}
          onRemoveEx={removeExerciseFromActiveRoutine}
          onOpenRest={openRestEditor}
          onUnitModal={setUnitModalExId}
          onRemoveSet={removeSetFromExercise}
          getPrevSet={getPreviousSet}
          onSetChange={handleSetChange}
          onOpenSetTypeModal={(exId: string, setId: string, currentType: string) => setSetTypeModalData({ exId, setId, currentType })}
          onToggleCompletion={handleToggleCompletion}
          prRecords={prRecords}
          onAddSet={addSetToExercise}
        />
      );
    },
    [
      t,
      measurementSystem,
      isReadonly,
      removeExerciseFromActiveRoutine,
      openRestEditor,
      removeSetFromExercise,
      getPreviousSet,
      handleSetChange,
      toggleSetCompletion,
      checkPersonalRecord,
      prRecords,
      addSetToExercise,
      colors,
      styles,
    ],
  );

  const activeExUnitModal = activeRoutine?.exercises.find(
    (e) => e.id === unitModalExId,
  );
  const isCardioModal =
    activeExUnitModal?.exerciseDetails.muscleGroup === "cardio";

  const summary = (
    <WorkoutSummaryModal
      visible={showSummary || !!closingSummary}
      insets={insets}
      styles={styles}
      t={t}
      volumeUnitText={volumeUnitText}
      formatTime={formatTime}
      isSavingHistory={isSavingHistory}
      {...(closingSummary ?? { elapsedSeconds, stats, muscleDistribution })}
      handleCloseSummary={() => {
        if (closingSummary) return;
        setClosingSummary({ elapsedSeconds, stats, muscleDistribution });
        handleCloseSummary();
      }}
    />
  );

  // Los returns anticipados van después de todos los hooks (reglas de hooks de React).
  // Misma raíz (View) e igual posición del resumen que en el render principal: así no se vuelve a montar.
  if (closingSummary) {
    return (
      <View style={{ flex: 1 }}>
        {null}
        {summary}
      </View>
    );
  }

  if (!isLoaded || isStarting) {
    return (
      <View style={[styles.container, styles.emptyContainer]}>
        <ActivityIndicator size="large" color={colors.textSecondary} />
      </View>
    );
  }

  if (!activeRoutine)
    return <EmptyWorkoutView router={router} styles={styles} t={t} />;

  return (
    <View style={{ flex: 1 }}>
    <SafeAreaView style={[styles.container, { paddingTop: Platform.OS === 'android' ? insets.top : 0 }]}>
      {/*Header*/}
      <View style={styles.header}>
        <TouchableOpacity style={styles.headerLeft} onPress={handleMinimize}>
          <AntDesign
            name="down"
            size={moderateScale(20)}
            color={colors.textPrimary}
          />
          <Text style={styles.headerTitle}>
            {t("activeWorkout.logWorkout")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.finishBtn}
          onPress={handleFinishWorkout}
        >
          <Text style={styles.finishBtnText}>{t("activeWorkout.finish")}</Text>
        </TouchableOpacity>
      </View>

      {/*Estadísticas*/}
      <View style={styles.statsStrip}>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>{t("activeWorkout.duration")}</Text>
          <Text style={[styles.statValue, styles.statValuePrimary]}>
            {formatTime(elapsedSeconds)}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>{t("activeWorkout.totalVolume")}</Text>
          <Text style={styles.statValue}>
            {stats.volume.toLocaleString()} {volumeUnitText}
          </Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statLabel}>
            {t("activeWorkout.completedSets")}
          </Text>
          <Text style={styles.statValue}>{stats.sets}</Text>
        </View>
      </View>

      {/*Lista de ejercicios*/}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? verticalScale(110) : 0}
      >
        <DraggableFlatList
          keyboardDismissMode="interactive"
          data={activeRoutine.exercises}
          onDragEnd={({ data }) => reorderActiveExercises(data)}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            padding: moderateScale(15),
            paddingBottom: isResting
              ? verticalScale(100) + insets.bottom
              : verticalScale(20) + insets.bottom,
          }}
          showsVerticalScrollIndicator={false}
          renderItem={renderDraggableExercise}
          keyboardShouldPersistTaps="handled"
          ListFooterComponent={
            <View>
              {!isReadonly && (
                <TouchableOpacity
                  style={styles.addExerciseBtn}
                  onPress={openExerciseSelector}
                >
                  <Feather
                    name="plus"
                    size={moderateScale(20)}
                    color={colors.textPrimary}
                    style={styles.addExerciseBtnIcon}
                  />
                  <Text style={styles.addExerciseBtnText}>
                    {t("routines.addExercise")}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.cancelWorkoutButton}
                onPress={handleCancelWorkout}
              >
                <Text style={styles.cancelWorkoutText}>
                  {t("activeWorkout.cancelWorkoutButton")}
                </Text>
              </TouchableOpacity>
            </View>
          }
        />
      </KeyboardAvoidingView>

      {/*Banner de descanso*/}
      {isResting && restTimeRemaining !== null && (
        <Animated.View
          style={[
            styles.floatingRestBanner,
            animatedKeyboardStyle,
            {
              justifyContent: "space-between",
              paddingHorizontal: moderateScale(20),
            },
          ]}
        >
          <RestProgressBar remaining={restTimeRemaining} color={colors.primary} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <TouchableOpacity
              style={styles.floatingRestAdjustBtn}
              onPress={() => adjustRestTime(-15)}
            >
              <Text style={styles.floatingRestAdjustText}>-15</Text>
            </TouchableOpacity>

            <Text
              style={[styles.floatingRestTime, { marginHorizontal: scale(15) }]}
            >
              {formatRestTimeStr(restTimeRemaining)}
            </Text>

            <TouchableOpacity
              style={styles.floatingRestAdjustBtn}
              onPress={() => adjustRestTime(15)}
            >
              <Text style={styles.floatingRestAdjustText}>+15</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.floatingRestSkipBtn}
            onPress={stopRestTimer}
          >
            <Text style={styles.floatingRestSkipText}>
              {t("activeWorkout.skip")}
            </Text>
          </TouchableOpacity>
        </Animated.View>
      )}

      {/*Modal de selección de unidades*/}
      <Modal
        visible={!!unitModalExId}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setUnitModalExId(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.editRestModalContent}>
            <Text style={styles.editRestTitle}>{t("unitSelection.title")}</Text>

            {isCardioModal ? (
              <>
                <TouchableOpacity
                  style={styles.unitOptionBtn}
                  onPress={() => handleUnitSelect("km")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.km")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.km_desc")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.unitOptionBtn, styles.unitOptionBtnLast]}
                  onPress={() => handleUnitSelect("mi")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.mi")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.mi_desc")}
                  </Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <TouchableOpacity
                  style={styles.unitOptionBtn}
                  onPress={() => handleUnitSelect("kg")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.kg")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.kg_desc")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.unitOptionBtn}
                  onPress={() => handleUnitSelect("lbs")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.lbs")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.lbs_desc")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.unitOptionBtn}
                  onPress={() => handleUnitSelect("bodyweight")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.bodyweight")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.bodyweight_desc")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.unitOptionBtn}
                  onPress={() => handleUnitSelect("bars")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.bars")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.bars_desc")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.unitOptionBtn, styles.unitOptionBtnLast]}
                  onPress={() => handleUnitSelect("plates")}
                >
                  <Text style={styles.unitOptionTitle}>
                    {t("unitSelection.plates")}
                  </Text>
                  <Text style={styles.unitOptionDesc}>
                    {t("unitSelection.plates_desc")}
                  </Text>
                </TouchableOpacity>
              </>
            )}

            <View style={[styles.editRestButtonsRow, styles.unitOptionsMargin]}>
              <TouchableOpacity
                style={[styles.editRestBtn, styles.editRestBtnTransparent]}
                onPress={() => setUnitModalExId(null)}
              >
                <Text
                  style={[
                    styles.editRestBtnText,
                    styles.editRestBtnTextSecondary,
                  ]}
                >
                  {t("common.cancel")}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/*Modal de edición de descanso*/}
      <Modal
        visible={!!restEditExId}
        animationType="fade"
        transparent={true}
        onRequestClose={() => setRestEditExId(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.editRestModalContent}>
            <Text style={styles.editRestTitle}>
              {t("activeWorkout.restTimer")}
            </Text>

            <View style={styles.editRestControls}>
              <TouchableOpacity
                style={styles.floatingRestAdjustBtn}
                onPress={() => setTempRest((prev) => Math.max(0, prev - 15))}
              >
                <Text style={styles.floatingRestAdjustText}>-15</Text>
              </TouchableOpacity>
              <Text style={styles.editRestTimeDisplay}>
                {formatRestTimeStr(tempRest)}
              </Text>
              <TouchableOpacity
                style={styles.floatingRestAdjustBtn}
                onPress={() => setTempRest((prev) => prev + 15)}
              >
                <Text style={styles.floatingRestAdjustText}>+15</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.editRestButtonsRow}>
              <TouchableOpacity
                style={[styles.editRestBtn, styles.editRestBtnTransparent]}
                onPress={() => setRestEditExId(null)}
              >
                <Text
                  style={[
                    styles.editRestBtnText,
                    styles.editRestBtnTextSecondary,
                  ]}
                >
                  {t("common.cancel")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.editRestBtn, styles.editRestBtnPrimary]}
                onPress={saveRestTime}
              >
                <Text style={styles.editRestBtnText}>{t("routines.save")}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>


      <ExerciseDetailsModal
        visible={!!detailsExercise}
        onClose={() => setDetailsExercise(null)}
        exercise={detailsExercise}
      />

      <ExerciseHistoryModal
        visible={!!historyModalExDetails}
        onClose={() => setHistoryModalExDetails(null)}
        exerciseName={historyModalExDetails ? t(`exercises.${historyModalExDetails.id}`) : ""}
        historyData={historyModalExDetails ? getExerciseHistoryDetails(historyModalExDetails.id) : null}
      />

      {setTypeModalData && (
        <SetTypeSelectorModal
          visible={!!setTypeModalData}
          onClose={() => setSetTypeModalData(null)}
          currentType={setTypeModalData.currentType}
          onSelect={(newType) => {
            changeSetType(setTypeModalData.exId, setTypeModalData.setId, newType);
          }}
        />
      )}

      <ExerciseSelectorModal
        visible={exerciseModalVisible}
        onClose={() => setExerciseModalVisible(false)}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedMuscle={selectedMuscle}
        setSelectedMuscle={setSelectedMuscle}
        uniqueMuscles={uniqueMuscles}
        filteredExercises={filteredExercises}
        tempSelectedExercises={tempSelectedExercises}
        toggleExerciseSelection={toggleExerciseSelection}
        onConfirm={confirmSelectedExercises}
      />
    </SafeAreaView>
    {summary}
    </View>
  );
}
