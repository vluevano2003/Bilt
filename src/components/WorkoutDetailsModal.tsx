import { useProfile } from "@/hooks/useProfile";
import { AntDesign } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { scale, verticalScale } from "../utils/Responsive";
import { ExerciseBreakdownList, StatTiles } from "./WorkoutBreakdown";
import { ExerciseDetailsModal } from "./RoutinesModals";
import {
  calculateSessionVolume,
  formatDuration,
} from "../utils/workoutCalculations";
import { PostEngagement } from "./PostEngagement";
import { useAuth } from "../context/AuthContext";

/**
 * Modal para mostrar los detalles de un entrenamiento seleccionado en el historial. Muestra duración, volumen total y detalles de cada ejercicio y set.
 * @param param0
 * @returns
 */
export const WorkoutDetailsModal = ({
  visible,
  onClose,
  selectedItem,
  measurementSystem,
  colors,
  styles,
  t,
  insets,
}: any) => {
  const { weight: userWeight } = useProfile();
  const [detailsExercise, setDetailsExercise] = useState<any>(null);
  const { user } = useAuth();

  // Inferir el sistema de medición principal de la sesión para mostrar el volumen total en la unidad original
  let sessionSystem = measurementSystem;
  let foundSystem = false;
  selectedItem?.exercises?.forEach((ex: any) => {
    if (!foundSystem) {
      ex.sets?.forEach((set: any) => {
        if (!foundSystem && (set.weightUnit === "kg" || set.weightUnit === "lbs")) {
          sessionSystem = set.weightUnit === "lbs" ? "imperial" : "metric";
          foundSystem = true;
        }
      });
    }
  });

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View
          style={[
            styles.modalContent,
            {
              paddingBottom: Math.max(
                verticalScale(40),
                insets.bottom + verticalScale(20),
              ),
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
              {selectedItem?.routineName}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <AntDesign
                name="close"
                size={scale(24)}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          </View>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: verticalScale(50) }}
          >
            {selectedItem?.id && user?.id && (
              <PostEngagement itemKey={`hist_${selectedItem.id}`} ownerId={user.id} />
            )}
            <StatTiles
              stats={[
                { icon: "clock", value: `${formatDuration(selectedItem?.durationSeconds)} min`, label: t("activeWorkout.duration") },
                {
                  icon: "activity",
                  value: `${calculateSessionVolume(selectedItem, sessionSystem, userWeight)} ${sessionSystem === "metric" ? "kg" : "lbs"}`,
                  label: t("activeWorkout.totalVolume"),
                },
                {
                  icon: "layers",
                  value: String((selectedItem?.exercises || []).reduce((n: number, ex: any) => n + (ex.sets?.length || 0), 0)),
                  label: t("routines.sets"),
                },
              ]}
            />

            <ExerciseBreakdownList exercises={selectedItem?.exercises} mode="history" onPressExercise={setDetailsExercise} />
          </ScrollView>
        </View>
      </View>
      <ExerciseDetailsModal
        visible={!!detailsExercise}
        onClose={() => setDetailsExercise(null)}
        exercise={detailsExercise}
      />
    </Modal>
  );
};
