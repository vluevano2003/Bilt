import {
  AntDesign,
  Feather,
  FontAwesome,
  FontAwesome5,
} from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  LayoutAnimation,
} from "react-native";
import DraggableFlatList, {
  RenderItemParams,
  ScaleDecorator,
} from "react-native-draggable-flatlist";
import { Swipeable, TouchableOpacity as GHTouchableOpacity } from "react-native-gesture-handler";
import { ClayCard } from "./ClayCard";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../context/ThemeContext";
import { getStyles } from "../styles/Routines.styles";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { CustomInput } from "./CustomInput";
import { PrimaryButton } from "./PrimaryButton";
import { SecondaryButton } from "./SecondaryButton";
import { SetTypeSelectorModal } from "./SetTypeSelectorModal";

const cycleSetType = (currentType: string) => {
  switch (currentType) {
    case "normal": return "warmup";
    case "warmup": return "dropset";
    case "dropset": return "topset";
    case "topset": return "backoff";
    case "backoff": return "normal";
    default: return "normal";
  }
};

const getSetTypeLabel = (type: string, index: number, sets?: any[]) => {
  if (type && type !== "normal") {
    switch (type) {
      case "warmup": return "W";
      case "dropset": return "D";
      case "topset": return "T";
      case "backoff": return "B";
    }
  }

  if (!sets) return (index + 1).toString();

  let normalCount = 0;
  for (let i = 0; i <= index; i++) {
    const sType = sets[i]?.type;
    if (!sType || sType === "normal") {
      normalCount++;
    }
  }
  return normalCount.toString();
};

const getSetTypeColor = (type: string, defaultColor: string) => {
  switch (type) {
    case "warmup": return "#F59E0B";
    case "dropset": return "#3B82F6";
    case "topset": return "#EF4444";
    case "backoff": return "#10B981";
    case "normal":
    default:
      return defaultColor;
  }
};

const getSetTypeBackground = (type: string | undefined) => {
  switch (type) {
    case "warmup": return "rgba(245, 158, 11, 0.05)"; // Amber
    case "dropset": return "rgba(59, 130, 246, 0.05)"; // Blue
    case "topset": return "rgba(239, 68, 68, 0.05)"; // Red
    case "backoff": return "rgba(16, 185, 129, 0.05)"; // Green
    case "normal":
    default:
      return "rgba(255, 255, 255, 0.03)";
  }
};

/**
 * Modal para mostrar los detalles de un ejercicio, con imagen (si existe), descripción y músculos trabajados, y opción a cerrar el modal
 * @param param0
 * @returns
 */
export const ExerciseDetailsModal = ({ visible, onClose, exercise }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  if (!exercise) return null;

  const name = t(`exercises.${exercise.id}`);
  const description = t(`exerciseDetails.${exercise.id}.description`, {
    defaultValue: t("routines.noExercises"),
  });
  const submuscles = t(`exerciseDetails.${exercise.id}.submuscles`, {
    defaultValue: t("routines.unspecifiedSubmuscles"),
  });

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlayCentered}>
        <View
          style={[
            styles.modalContentCentered,
            {
              paddingHorizontal: 0,
              paddingBottom: 0,
              paddingTop: verticalScale(25),
              maxHeight: "80%",
            },
          ]}
        >
          <View style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}>
            <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={2}>
              {name}
            </Text>
            <TouchableOpacity onPress={onClose} style={{ padding: scale(5) }}>
              <AntDesign
                name="close"
                size={scale(24)}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={{
              paddingHorizontal: scale(25),
              paddingBottom: Math.max(
                verticalScale(80),
                insets.bottom + verticalScale(40),
              ),
            }}
          >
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
                <FontAwesome5
                  name="image"
                  size={scale(40)}
                  color={colors.textSecondary}
                />
                <Text
                  style={{
                    color: colors.textSecondary,
                    marginTop: verticalScale(10),
                    fontSize: moderateScale(12),
                  }}
                >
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
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: scale(10),
                }}
              >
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
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontWeight: "bold",
                      fontSize: moderateScale(12),
                    }}
                  >
                    {t("routines.synergists")}
                  </Text>
                </View>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: moderateScale(14),
                    flexShrink: 1,
                  }}
                >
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
                ? description.split("\n").map((paragraph, index) => {
                    if (!paragraph.trim()) return null;
                    
                    let text = paragraph.trim();
                    text = text.replace(/^[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]+/, "").trim();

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
                          {prefix ? (
                            <Text style={{ fontWeight: "bold", color: colors.textPrimary }}>
                              {prefix}
                            </Text>
                          ) : null}
                          {content}
                        </Text>
                      </View>
                    );
                  })
                : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/**
 * Modal para crear un nuevo pack semanal, con campos para nombre y descripción, listado de rutinas propias para seleccionar (hasta 6) y botón para guardar el pack
 * @param param0
 * @returns
 */
export const CreatePackModal = ({
  visible,
  onClose,
  packName,
  setPackName,
  packDescription,
  setPackDescription,
  selectedRoutineIds,
  toggleRoutineSelection,
  setReorderedRoutineIds,
  routines,
  handleCreatePack,
  isSavingPack,
  isEditing,
}: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  /**
   * Solo se muestran para seleccionar las rutinas que no fueron creadas por otros usuarios (originalCreatorId nulo) y que no estén ya seleccionadas para el pack (no estén en selectedRoutineIds)
   */
  const availableRoutines = routines.filter(
    (r: any) => !r.originalCreatorId && !selectedRoutineIds.includes(r.id),
  );

  /**
   * Render para cada rutina seleccionada, mostrando su nombre y orden en el pack, con botón para eliminarla del pack (toggleRoutineSelection) y drag handle para reordenar (drag)
   * @param param0
   * @returns
   */
  const renderDraggableSelectedRoutine = ({
    item: routineId,
    drag,
    isActive,
    getIndex,
  }: RenderItemParams<string>) => {
    const routine = routines.find((r: any) => r.id === routineId);
    if (!routine) return null;
    const index = getIndex() || 0;

    return (
      <ScaleDecorator>
        <TouchableOpacity
          onLongPress={drag}
          disabled={isActive}
          delayLongPress={150}
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: isActive ? colors.background : colors.surface,
            padding: scale(15),
            borderRadius: scale(10),
            marginBottom: verticalScale(10),
            borderWidth: 1,
            borderColor: isActive ? colors.primary : colors.border,
            elevation: isActive ? 5 : 0,
          }}
        >
          <TouchableOpacity
            onPress={() => toggleRoutineSelection(routine.id)}
            style={{ marginRight: scale(15) }}
          >
            <Feather name="minus-circle" size={scale(20)} color="#EF4444" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: colors.textPrimary,
                fontSize: moderateScale(16),
                fontWeight: "bold",
              }}
            >
              {t("common.day")} {index + 1}: {routine.name}
            </Text>
          </View>
          <Feather name="menu" size={scale(24)} color={colors.textSecondary} />
        </TouchableOpacity>
      </ScaleDecorator>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <View style={styles.modalOverlayBottomSheet}>
            <View
              style={[
                styles.modalContentBottomSheet,
                {
                  paddingHorizontal: 0,
                  paddingBottom: 0,
                  paddingTop: verticalScale(25),
                  maxHeight: "85%",
                },
              ]}
            >
              <View
                style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}
              >
                <Text style={styles.modalTitle}>
                  {isEditing
                    ? t("weeklyPacks.edit")
                    : t("weeklyPacks.createNew")}
                </Text>
                <TouchableOpacity onPress={onClose}>
                  <AntDesign
                    name="close"
                    size={scale(24)}
                    color={colors.textPrimary}
                  />
                </TouchableOpacity>
              </View>

              <DraggableFlatList
                style={{ flexShrink: 1 }}
                showsVerticalScrollIndicator={true}
                data={selectedRoutineIds}
                onDragEnd={({ data }) => setReorderedRoutineIds(data)}
                keyExtractor={(item) => item}
                contentContainerStyle={{
                  paddingHorizontal: scale(25),
                  paddingBottom: Math.max(
                    verticalScale(80),
                    insets.bottom + verticalScale(40),
                  ),
                }}
                ListHeaderComponent={
                  <View style={{ paddingBottom: verticalScale(15) }}>
                    <Text style={styles.label}>
                      {t("weeklyPacks.packName")}
                    </Text>
                    <CustomInput
                      value={packName}
                      onChangeText={setPackName}
                      placeholder={t("weeklyPacks.packNamePlaceholder")}
                    />
                    <Text
                      style={[styles.label, { marginTop: verticalScale(15) }]}
                    >
                      {t("weeklyPacks.description")}
                    </Text>
                    <CustomInput
                      value={packDescription}
                      onChangeText={setPackDescription}
                      placeholder={t("weeklyPacks.descriptionPlaceholder")}
                    />

                    <Text
                      style={[
                        styles.label,
                        {
                          marginTop: verticalScale(25),
                          marginBottom: verticalScale(10),
                        },
                      ]}
                    >
                      {t("weeklyPacks.availableRoutines")}
                    </Text>

                    {availableRoutines.length === 0 && (
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontStyle: "italic",
                          marginBottom: verticalScale(10),
                        }}
                      >
                        {t("weeklyPacks.noMoreRoutines")}
                      </Text>
                    )}

                    {availableRoutines.map((routine: any) => (
                      <TouchableOpacity
                        key={routine.id}
                        onPress={() => toggleRoutineSelection(routine.id)}
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          padding: scale(15),
                          borderRadius: scale(10),
                          marginBottom: verticalScale(10),
                          borderWidth: 1,
                          borderColor: colors.border,
                          backgroundColor: colors.surface,
                        }}
                      >
                        <Feather
                          name="plus-circle"
                          size={scale(20)}
                          color={colors.textPrimary}
                          style={{ marginRight: scale(15) }}
                        />
                        <Text
                          style={{
                            color: colors.textPrimary,
                            fontSize: moderateScale(16),
                          }}
                        >
                          {routine.name}
                        </Text>
                      </TouchableOpacity>
                    ))}

                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginTop: verticalScale(25),
                        marginBottom: verticalScale(15),
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                        paddingTop: verticalScale(20),
                      }}
                    >
                      <Text style={styles.label}>
                        {t("weeklyPacks.selectedRoutinesTitle")}
                      </Text>
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontWeight: "bold",
                          fontSize: moderateScale(12),
                        }}
                      >
                        {t("weeklyPacks.routinesSelected", {
                          count: selectedRoutineIds.length,
                        })}
                      </Text>
                    </View>

                    {selectedRoutineIds.length === 0 && (
                      <Text
                        style={{
                          color: colors.textSecondary,
                          fontStyle: "italic",
                        }}
                      >
                        {t("weeklyPacks.dragHint")}
                      </Text>
                    )}
                  </View>
                }
                renderItem={renderDraggableSelectedRoutine}
                ListFooterComponent={
                  <View
                    style={{
                      marginTop: verticalScale(30),
                      marginBottom: verticalScale(20),
                    }}
                  >
                    <PrimaryButton
                      title={
                        isEditing
                          ? t("common.saveChanges")
                          : t("weeklyPacks.savePack")
                      }
                      onPress={handleCreatePack}
                      loading={isSavingPack}
                      disabled={
                        !packName.trim() || selectedRoutineIds.length === 0
                      }
                    />
                  </View>
                }
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
};

/**
 * Modal para mostrar los detalles de un pack semanal guardado, con opción a iniciar cada rutina o eliminar el pack del perfil
 * @param param0
 * @returns
 */
export const PackDetailsModal = ({
  visible,
  onClose,
  pack,
  routines,
  handleDeletePack,
  startWorkoutAndClose,
  onEditPack,
}: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();

  if (!pack) return null;
  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlayBottomSheet}>
        <View
          style={[
            styles.modalContentBottomSheet,
            {
              paddingHorizontal: 0,
              paddingBottom: 0,
              paddingTop: verticalScale(25),
              maxHeight: "85%",
            },
          ]}
        >
          <View style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}>
            <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={1}>
              {pack.name}
            </Text>
            {!pack.originalCreatorId && (
              <TouchableOpacity
                onPress={() => onEditPack(pack)}
                style={{ marginRight: scale(20) }}
              >
                <Feather
                  name="edit-2"
                  size={scale(20)}
                  color={colors.textPrimary}
                />
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={onClose}>
              <AntDesign
                name="close"
                size={scale(24)}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={{ flexShrink: 1 }}
            showsVerticalScrollIndicator={true}
            contentContainerStyle={{
              paddingHorizontal: scale(25),
              paddingBottom: Math.max(
                verticalScale(40),
                insets.bottom + verticalScale(20),
              ),
            }}
          >
            {pack.description && (
              <Text
                style={{
                  color: colors.textSecondary,
                  marginBottom: verticalScale(20),
                  fontSize: moderateScale(15),
                }}
              >
                {pack.description}
              </Text>
            )}
            <Text style={[styles.label, { marginBottom: verticalScale(15) }]}>
              {t("weeklyPacks.routinesIncluded")}
            </Text>
            {pack.routineIds.map((rId: string, idx: number) => {
              const routine = routines.find((r: any) => r.id === rId);
              if (!routine) return null;
              const exercisesPreview =
                routine.exercises
                  ?.map((ex: any) => t(`exercises.${ex.exerciseDetails.id}`))
                  .join(", ") || t("routines.noExercises");
              return (
                <ClayCard
                  key={routine.id + idx}
                  style={[
                    styles.routineCard,
                    { padding: scale(15), marginBottom: verticalScale(15) },
                  ]}
                  color={colors.surface}
                >
                  <View style={styles.cardHeader}>
                    <Text style={styles.routineName}>
                      {t("common.day")} {idx + 1}: {routine.name}
                    </Text>
                  </View>
                  <Text style={styles.exercisePreview} numberOfLines={2}>
                    {exercisesPreview}
                  </Text>
                  <ClayCard
                    style={styles.startRoutineButton}
                    color={colors.primary}
                    onPress={() => startWorkoutAndClose(routine)}
                  >
                    <Text style={styles.startRoutineText}>
                      {t("routines.startWorkout")}
                    </Text>
                  </ClayCard>
                </ClayCard>
              );
            })}
            <TouchableOpacity
              style={[
                styles.actionButton,
                {
                  marginTop: verticalScale(20),
                  backgroundColor: "transparent",
                  borderColor: "#EF4444",
                  flexDirection: "row",
                  justifyContent: "center",
                },
              ]}
              onPress={() => handleDeletePack(pack.id)}
            >
              <Feather
                name="trash-2"
                size={scale(18)}
                color="#EF4444"
                style={{ marginRight: scale(10) }}
              />
              <Text style={[styles.actionButtonText, { color: "#EF4444" }]}>
                {pack.originalCreatorId
                  ? t("routines.removeFromProfile")
                  : t("routines.delete")}{" "}
                Pack
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

/**
 * Modal para mostrar una rutina guardada en modo solo lectura, con opción a eliminarla del perfil
 * @param param0
 * @returns
 */
export const ReadonlyRoutineModal = ({
  visible,
  onClose,
  routine,
  handleUnsave,
}: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const [detailsExercise, setDetailsExercise] = useState<any | null>(null);

  if (!routine) return null;
  return (
    <>
      <Modal
        visible={visible}
        animationType="slide"
        transparent={true}
        onRequestClose={onClose}
      >
        <View style={styles.modalOverlayBottomSheet}>
          <View
            style={[
              styles.modalContentBottomSheet,
              {
                paddingHorizontal: 0,
                paddingBottom: 0,
                paddingTop: verticalScale(25),
                maxHeight: "85%",
              },
            ]}
          >
            <View
              style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}
            >
              <Text style={[styles.modalTitle, { flex: 1 }]} numberOfLines={1}>
                {routine.name}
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
              style={{ flexShrink: 1 }}
              showsVerticalScrollIndicator={true}
              contentContainerStyle={{
                paddingHorizontal: scale(25),
                paddingBottom: Math.max(
                  verticalScale(40),
                  insets.bottom + verticalScale(20),
                ),
              }}
            >
              <Text style={[styles.label, { marginBottom: verticalScale(10) }]}>
                {t("routines.exercises")}:
              </Text>
              {routine.exercises?.map((exercise: any, index: number) => {
                return (
                  <View
                    key={index}
                    style={{
                      marginBottom: verticalScale(15),
                      paddingLeft: scale(10),
                    }}
                  >
                    <TouchableOpacity
                      onPress={() =>
                        setDetailsExercise(exercise.exerciseDetails)
                      }
                    >
                      <Text
                        style={{
                          color: colors.textPrimary,
                          fontSize: moderateScale(16),
                          fontWeight: "bold",
                          marginBottom: verticalScale(5),
                        }}
                      >
                        • {t(`exercises.${exercise.exerciseDetails?.id}`)}
                      </Text>
                    </TouchableOpacity>

                    {exercise.sets && exercise.sets.length > 0 && (
                      <Text
                        style={{
                          color: colors.textSecondary,
                          marginLeft: scale(15),
                          fontSize: moderateScale(14),
                        }}
                      >
                        {t("routines.n_sets", {
                          count: exercise.sets.length,
                          defaultValue: `${exercise.sets.length} Series`,
                        })}
                      </Text>
                    )}
                  </View>
                );
              })}
              {(!routine.exercises || routine.exercises.length === 0) && (
                <Text style={{ color: colors.textSecondary }}>
                  {t("routines.noExercises")}
                </Text>
              )}
              <TouchableOpacity
                style={[
                  styles.actionButton,
                  {
                    marginTop: verticalScale(30),
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    flexDirection: "row",
                    justifyContent: "center",
                  },
                ]}
                onPress={() => handleUnsave(routine.id)}
              >
                <FontAwesome
                  name="bookmark"
                  size={scale(18)}
                  color={colors.textPrimary}
                  style={{ marginRight: scale(10) }}
                />
                <Text
                  style={[
                    styles.actionButtonText,
                    { color: colors.textPrimary },
                  ]}
                >
                  {t("routines.removeFromProfile")}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
      <ExerciseDetailsModal
        visible={!!detailsExercise}
        onClose={() => setDetailsExercise(null)}
        exercise={detailsExercise}
      />
    </>
  );
};

/**
 * Modal para crear o editar una rutina, con drag-and-drop para reordenar ejercicios y opción a eliminar la rutina si ya estaba guardada
 * @param param0
 * @returns
 */
export const RoutineEditorModal = ({ editor, isSaving, handleDelete }: any) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const insets = useSafeAreaInsets();
  const [detailsExercise, setDetailsExercise] = useState<any | null>(null);
  const [setTypeModalData, setSetTypeModalData] = useState<{ exId: string; setId: string; currentType: string } | null>(null);
  const [swipingSets, setSwipingSets] = useState<Record<string, boolean>>({});

  const handleAddSet = (exerciseId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    editor.addSetToExercise(exerciseId);
  };

  const handleRemoveSet = (exerciseId: string, setId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    editor.removeSetFromExercise(exerciseId, setId);
  };

  const handleRemoveExercise = (exerciseId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    editor.removeExercise(exerciseId);
  };

  /**
   * Render para cada ejercicio de la rutina, mostrando su nombre, grupo muscular, sets y opciones para eliminar el ejercicio o agregar/quitar sets, con drag handle para reordenar (drag)
   * @param param0
   * @returns
   */
  const renderDraggableExercise = ({
    item: routineEx,
    drag,
    isActive,
    getIndex,
  }: RenderItemParams<any>) => {
    const index = getIndex() || 0;
    return (
      <ScaleDecorator>
        <View
          style={{
            backgroundColor: isActive ? colors.background : colors.surface,
            paddingVertical: verticalScale(15),
            paddingLeft: scale(15),
            paddingRight: scale(5),
            borderRadius: scale(10),
            marginBottom: verticalScale(15),
            borderWidth: 1,
            borderColor: isActive ? colors.primary : colors.border,
            elevation: isActive ? 10 : 0,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "flex-start",
              marginBottom: verticalScale(10),
            }}
          >
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                onPress={() => setDetailsExercise(routineEx.exerciseDetails)}
              >
                <Text
                  style={{
                    color: colors.textPrimary,
                    fontWeight: "bold",
                    fontSize: moderateScale(16),
                  }}
                >
                  {index + 1}. {t(`exercises.${routineEx.exerciseDetails.id}`)}{" "}
                  <Feather
                    name="info"
                    size={scale(14)}
                    color={colors.textSecondary}
                  />
                </Text>
              </TouchableOpacity>
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: moderateScale(13),
                  marginTop: verticalScale(4),
                }}
              >
                {t(`muscles.${routineEx.exerciseDetails.muscleGroup}`)}
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <TouchableOpacity
                onPress={() => handleRemoveExercise(routineEx.id)}
                style={{ padding: scale(8), marginRight: scale(2) }}
              >
                <Feather name="trash-2" size={scale(20)} color="#EF4444" />
              </TouchableOpacity>
              <TouchableOpacity
                onLongPress={drag}
                delayLongPress={150}
                style={{ padding: scale(8) }}
              >
                <Feather
                  name="menu"
                  size={scale(24)}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>
          {routineEx.sets.map((set: any, setIndex: number) => {
            const renderLeftActions = () => (
              <GHTouchableOpacity
                style={{
                  justifyContent: "center",
                  alignItems: "center",
                  width: scale(50),
                  height: "100%",
                }}
                onPress={() => handleRemoveSet(routineEx.id, set.id)}
              >
                <Feather name="trash-2" size={scale(24)} color="#EF4444" />
              </GHTouchableOpacity>
            );

            return (
              <View key={set.id} style={{ marginBottom: verticalScale(5) }}>
                <Swipeable 
                  renderLeftActions={renderLeftActions} 
                  overshootLeft={false}
                  onSwipeableWillOpen={() => setSwipingSets(prev => ({ ...prev, [set.id]: true }))}
                  onSwipeableWillClose={() => setSwipingSets(prev => ({ ...prev, [set.id]: false }))}
                >
                  <View
                    style={[{
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "flex-start",
                      backgroundColor: getSetTypeBackground(set.type),
                      padding: scale(8),
                      borderRadius: scale(6),
                      marginBottom: 0,
                      overflow: "hidden",
                      borderLeftWidth: scale(4),
                      borderLeftColor: "rgba(239, 68, 68, 0.4)",
                    }, swipingSets[set.id] && { backgroundColor: "rgba(239, 68, 68, 0.15)" }]}
                  >
                  <GHTouchableOpacity
                    onPress={() => {
                      if (editor.changeSetType) {
                        setSetTypeModalData({ exId: routineEx.id, setId: set.id, currentType: set.type || "normal" });
                      }
                    }}
                    style={{
                      backgroundColor: (set.type && set.type !== "normal") ? getSetTypeColor(set.type, "transparent") : "rgba(0,0,0,0.05)",
                      width: scale(28),
                      height: scale(28),
                      borderRadius: scale(14),
                      justifyContent: "center",
                      alignItems: "center",
                      marginRight: scale(10),
                      borderWidth: (set.type && set.type !== "normal") ? 0 : 1,
                      borderColor: colors.border,
                    }}
                  >
                    <Text style={{ 
                      color: (set.type && set.type !== "normal") ? "#FFF" : colors.textPrimary, 
                      fontWeight: "bold",
                      fontSize: moderateScale(12) 
                    }}>
                      {getSetTypeLabel(set.type, setIndex, routineEx.sets)}
                    </Text>
                  </GHTouchableOpacity>
                  <Text style={{ color: colors.textPrimary, fontWeight: "500", flex: 1 }}>
                    {t("routines.set")} {setIndex + 1}
                  </Text>
                </View>
              </Swipeable>
            </View>
            );
          })}
          <TouchableOpacity
            style={{
              marginTop: verticalScale(10),
              flexDirection: "row",
              alignItems: "center",
              alignSelf: "flex-start",
            }}
            onPress={() => handleAddSet(routineEx.id)}
          >
            <Feather
              name="plus"
              size={scale(16)}
              color={colors.textPrimary}
              style={{ marginRight: scale(5) }}
            />
            <Text style={{ color: colors.textPrimary, fontWeight: "bold" }}>
              {t("routines.addSet")}
            </Text>
          </TouchableOpacity>
        </View>
      </ScaleDecorator>
    );
  };

  return (
    <>
      <Modal
        visible={editor.modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={editor.closeRoutineModal}
      >
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : undefined}
            style={{ flex: 1 }}
          >
            <View style={styles.modalOverlayBottomSheet}>
              <View
                style={[
                  styles.modalContentBottomSheet,
                  {
                    paddingHorizontal: 0,
                    paddingBottom: 0,
                    paddingTop: verticalScale(25),
                    maxHeight: "85%",
                  },
                ]}
              >
                <View
                  style={[styles.modalHeader, { paddingHorizontal: scale(25) }]}
                >
                  <Text
                    style={[styles.modalTitle, { flex: 1 }]}
                    numberOfLines={1}
                  >
                    {editor.editingRoutine
                      ? t("routines.edit")
                      : t("routines.createNew")}
                  </Text>
                  <TouchableOpacity onPress={editor.closeRoutineModal}>
                    <AntDesign
                      name="close"
                      size={scale(24)}
                      color={colors.textPrimary}
                    />
                  </TouchableOpacity>
                </View>

                <DraggableFlatList
                  style={{ flexShrink: 1 }}
                  showsVerticalScrollIndicator={true}
                  data={editor.routineExercises}
                  onDragEnd={({ data }) => editor.reorderExercises(data)}
                  keyExtractor={(item) => item.id}
                  renderItem={renderDraggableExercise}
                  contentContainerStyle={{
                    paddingHorizontal: scale(25),
                    paddingBottom: Math.max(
                      verticalScale(120),
                      insets.bottom + verticalScale(60),
                    ),
                  }}
                  ListHeaderComponent={
                    <View style={{ marginBottom: verticalScale(20) }}>
                      <Text style={styles.label}>
                        {t("routines.routineName")}
                      </Text>
                      <CustomInput
                        value={editor.routineName}
                        onChangeText={editor.setRoutineName}
                        placeholder={t("routines.routineNamePlaceholder")}
                      />
                      <Text
                        style={[styles.label, { marginTop: verticalScale(20) }]}
                      >
                        {t("routines.exercises")}
                      </Text>
                      {editor.routineExercises.length === 0 && (
                        <Text
                          style={{
                            color: colors.textSecondary,
                            fontStyle: "italic",
                            marginBottom: verticalScale(15),
                          }}
                        >
                          {t("routines.noExercises")}
                        </Text>
                      )}
                    </View>
                  }
                  ListFooterComponent={
                    <View>
                      <TouchableOpacity
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          justifyContent: "center",
                          paddingVertical: verticalScale(12),
                          backgroundColor: "transparent",
                          borderRadius: scale(8),
                          borderWidth: 1,
                          borderColor: colors.border,
                          borderStyle: "dashed",
                          marginBottom: verticalScale(20),
                          marginTop: verticalScale(10),
                        }}
                        onPress={editor.openExerciseSelector}
                      >
                        <Feather
                          name="plus"
                          size={scale(20)}
                          color={colors.textPrimary}
                          style={{ marginRight: scale(8) }}
                        />
                        <Text
                          style={{
                            color: colors.textPrimary,
                            fontWeight: "bold",
                            fontSize: moderateScale(16),
                          }}
                        >
                          {t("routines.addExercise")}
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.buttonsRow}>
                        {editor.editingRoutine && (
                          <View style={{ flex: 1, marginRight: scale(10) }}>
                            <PrimaryButton
                              title={t("routines.delete")}
                              onPress={() =>
                                handleDelete(editor.editingRoutine!.id)
                              }
                              style={{ backgroundColor: "#EF4444" }}
                            />
                          </View>
                        )}
                        <View style={{ flex: 1 }}>
                          <PrimaryButton
                            title={t("routines.save")}
                            onPress={editor.handleSaveRoutine}
                            loading={isSaving}
                            disabled={
                              !editor.routineName.trim() ||
                              editor.routineExercises.length === 0
                            }
                          />
                        </View>
                      </View>
                    </View>
                  }
                />
              </View>
            </View>
          </KeyboardAvoidingView>
        </GestureHandlerRootView>
      </Modal>
      <ExerciseDetailsModal
        visible={!!detailsExercise}
        onClose={() => setDetailsExercise(null)}
        exercise={detailsExercise}
      />
      {setTypeModalData && (
        <SetTypeSelectorModal
          visible={!!setTypeModalData}
          onClose={() => setSetTypeModalData(null)}
          currentType={setTypeModalData.currentType}
          onSelect={(newType) => {
            if (editor.changeSetType) {
              editor.changeSetType(setTypeModalData.exId, setTypeModalData.setId, newType);
            }
          }}
        />
      )}
    </>
  );
};
