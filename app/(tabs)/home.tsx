import { Feather, FontAwesome, FontAwesome5 } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  Tabs,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useTranslation } from "react-i18next";
import {
  Alert,
  BackHandler,
  FlatList,
  Platform,
  RefreshControl,
  Text,
  ToastAndroid,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  moderateScale,
  scale,
  verticalScale,
} from "../../src/utils/Responsive";

import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from "react-native-google-mobile-ads";
import { useNotifications } from "../../hooks/useNotifications";
import { useProfile } from "../../hooks/useProfile";
import { usePushNotifications } from "../../hooks/usePushNotifications";
import { useRoutineEditor } from "../../hooks/useRoutineEditor";
import { useRoutines } from "../../hooks/useRoutines";
import { useRoutinesActions } from "../../hooks/useRoutinesActions";
import { useUserActivity } from "../../hooks/useUserActivity";
import { useWeeklyPacks, WeeklyPack } from "../../hooks/useWeeklyPacks";
import { ExerciseSelectorModal } from "../../src/components/ExerciseSelectorModal";
import { FeedbackModal } from "../../src/components/FeedbackModal";
import { NotificationModal } from "../../src/components/NotificationModal";
import { StreakInfoModal } from "../../src/components/GamificationModals";
import { ClayCard } from "../../src/components/ClayCard";
import {
  CreatePackModal,
  PackDetailsModal,
  ReadonlyRoutineModal,
  RoutineEditorModal,
} from "../../src/components/RoutinesModals";
import { useActiveWorkout } from "../../src/context/ActiveWorkoutContext";
import { useAuth } from "../../src/context/AuthContext";
import { useTheme } from "../../src/context/ThemeContext";
import { getHomeStyles } from "../../src/styles/Home.styles";
import { getStyles as getRoutineStyles } from "../../src/styles/Routines.styles";
import { HomeSkeleton } from "../../src/components/Skeleton";

/**
 * Acciones del header para abrir feedback y notificaciones, mostrando un badge si hay nuevas notificaciones
 * @param param0
 * @returns
 */
const HeaderRightActions = ({
  colors,
  styles,
  hasNewNotifications,
  onOpenFeedback,
  onOpenNotifications,
  currentStreak,
  onOpenStreakInfo,
}: any) => (
  <View style={styles.headerRightContainer}>
    <TouchableOpacity 
      onPress={onOpenStreakInfo}
      style={{ flexDirection: 'row', alignItems: 'center', marginRight: scale(10), backgroundColor: colors.surface, paddingHorizontal: scale(8), paddingVertical: scale(4), borderRadius: scale(12), borderColor: colors.border, borderWidth: 1 }}
    >
      <FontAwesome5 name="fire" size={scale(14)} color={currentStreak > 0 ? "#f97316" : colors.textSecondary} />
      <Text style={{ color: currentStreak > 0 ? "#f97316" : colors.textSecondary, fontWeight: "bold", fontSize: scale(12), marginLeft: scale(4) }}>
        {currentStreak || 0}
      </Text>
    </TouchableOpacity>
    <TouchableOpacity onPress={onOpenFeedback}>
      <Feather
        name="message-square"
        size={moderateScale(24)}
        color={colors.textPrimary}
      />
    </TouchableOpacity>

    <TouchableOpacity
      style={styles.notificationIconContainer}
      onPress={onOpenNotifications}
    >
      <Feather
        name="bell"
        size={moderateScale(24)}
        color={colors.textPrimary}
      />
      {hasNewNotifications && (
        <View
          style={{
            position: "absolute",
            top: -scale(2),
            right: -scale(2),
            width: scale(10),
            height: scale(10),
            borderRadius: scale(5),
            backgroundColor: "#EF4444",
            borderWidth: 2,
            borderColor: colors.background,
          }}
        />
      )}
    </TouchableOpacity>
  </View>
);

/**
 * Header del dashboard con saludo, resumen semanal y tabs para rutinas y packs
 * @param param0
 * @returns
 */
const DashboardHeader = ({
  t,
  i18n,
  colors,
  homeStyles,
  routineStyles,
  username,
  totalWorkouts,
  currentStreak,
  trainedDays,
  activeTab,
  setActiveTab,
  ownRoutinesCount,
  ownPacksCount,
  onCreate,
}: any) => {
  /**
   * Genera un saludo dinámico basado en la hora del día
   * @returns
   */
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return t("home.morning");
    if (hour < 19) return t("home.afternoon");
    return t("home.evening");
  };

  const daysLabel = i18n.language.includes("es")
    ? ["L", "M", "M", "J", "V", "S", "D"]
    : ["M", "T", "W", "T", "F", "S", "S"];

  return (
    <View style={homeStyles.dashboardPadding}>
      <View style={homeStyles.greetingContainer}>
        <Text style={homeStyles.greetingText}>{getGreeting()}, </Text>
        <Text style={homeStyles.usernameText}>
          {username || t("home.defaultName")}!
        </Text>
      </View>

      <ClayCard style={homeStyles.card}>
        <View style={homeStyles.weeklySummaryHeader}>
          <Feather
            name="bar-chart-2"
            size={moderateScale(20)}
            color={colors.textPrimary}
            style={homeStyles.weeklySummaryIcon}
          />
          <Text style={homeStyles.cardTitle}>{t("home.weeklySummary")}</Text>
        </View>
        <View style={homeStyles.statsRow}>
          <View style={[homeStyles.statBoxLeft, { flex: 1, alignItems: "center", justifyContent: "center" }]}>
            <Text style={homeStyles.statNumber}>{totalWorkouts}</Text>
            <Text style={homeStyles.statLabelSmall}>{t("home.workouts")}</Text>
          </View>
          <View style={homeStyles.divider} />
          <View style={homeStyles.statBoxRight}>
            <Text
              style={[homeStyles.statLabel, homeStyles.statLabelMarginBottom]}
            >
              {t("home.thisWeek")}
            </Text>
            <View style={homeStyles.daysContainer}>
              {daysLabel.map((day, idx) => {
                const isTrained = trainedDays.has(idx);
                return (
                  <View
                    key={idx}
                    style={[
                      homeStyles.dayBadge,
                      {
                        backgroundColor: isTrained
                          ? colors.primary
                          : colors.background,
                        borderColor: isTrained ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        homeStyles.dayBadgeText,
                        { color: isTrained ? "#FFF" : colors.textSecondary },
                      ]}
                    >
                      {day}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ClayCard>

      <View style={routineStyles.tabsContainer}>
        <TouchableOpacity
          style={[
            routineStyles.tab,
            activeTab === "own" && routineStyles.activeTab,
          ]}
          onPress={() => setActiveTab("own")}
        >
          <Text
            style={[
              routineStyles.tabText,
              activeTab === "own" && routineStyles.activeTabText,
            ]}
          >
            {t("routines.title")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            routineStyles.tab,
            activeTab === "packs" && routineStyles.activeTab,
          ]}
          onPress={() => setActiveTab("packs")}
        >
          <Text
            style={[
              routineStyles.tabText,
              activeTab === "packs" && routineStyles.activeTabText,
            ]}
          >
            {t("weeklyPacks.tabPacks")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[
            routineStyles.tab,
            activeTab === "saved" && routineStyles.activeTab,
          ]}
          onPress={() => setActiveTab("saved")}
        >
          <Text
            style={[
              routineStyles.tabText,
              activeTab === "saved" && routineStyles.activeTabText,
            ]}
          >
            {t("routines.savedRoutines", { defaultValue: "Guardados" })}
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === "own" && (
        <View style={{ marginTop: verticalScale(10), paddingHorizontal: scale(5) }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.primary,
                paddingHorizontal: scale(16),
                paddingVertical: verticalScale(8),
                borderRadius: moderateScale(25),
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 3,
                elevation: 4,
              }}
              activeOpacity={0.8}
              onPress={onCreate}
            >
              <Feather name="plus" size={moderateScale(16)} color="#FFF" style={{ marginRight: scale(6) }} />
              <Text style={{ color: "#FFF", fontWeight: "bold", fontSize: moderateScale(14) }}>
                {t("routines.createNew")}
              </Text>
            </TouchableOpacity>

            <View
              style={{
                backgroundColor:
                  ownRoutinesCount >= 10
                    ? "rgba(239, 68, 68, 0.1)"
                    : colors.surface,
                paddingHorizontal: scale(10),
                paddingVertical: verticalScale(4),
                borderRadius: moderateScale(15),
                borderWidth: 1,
                borderColor: ownRoutinesCount >= 10 ? "#EF4444" : colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: moderateScale(11),
                  fontWeight: "bold",
                  color:
                    ownRoutinesCount >= 10 ? "#EF4444" : colors.textSecondary,
                }}
              >
                {ownRoutinesCount} / 10 {t("routines.createdLabel")}
              </Text>
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border, marginTop: verticalScale(10) }} />
        </View>
      )}

      {activeTab === "packs" && (
        <View style={{ marginTop: verticalScale(10), paddingHorizontal: scale(5) }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.primary,
                paddingHorizontal: scale(16),
                paddingVertical: verticalScale(8),
                borderRadius: moderateScale(25),
                shadowColor: colors.primary,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 3,
                elevation: 4,
              }}
              activeOpacity={0.8}
              onPress={onCreate}
            >
              <Feather name="plus" size={moderateScale(16)} color="#FFF" style={{ marginRight: scale(6) }} />
              <Text style={{ color: "#FFF", fontWeight: "bold", fontSize: moderateScale(14) }}>
                {t("weeklyPacks.createNew")}
              </Text>
            </TouchableOpacity>

            <View
              style={{
                backgroundColor:
                  ownPacksCount >= 6 ? "rgba(239, 68, 68, 0.1)" : colors.surface,
                paddingHorizontal: scale(10),
                paddingVertical: verticalScale(4),
                borderRadius: moderateScale(15),
                borderWidth: 1,
                borderColor: ownPacksCount >= 6 ? "#EF4444" : colors.border,
              }}
            >
              <Text
                style={{
                  fontSize: moderateScale(11),
                  fontWeight: "bold",
                  color: ownPacksCount >= 6 ? "#EF4444" : colors.textSecondary,
                }}
              >
                {ownPacksCount} / 6 {t("weeklyPacks.createdLabel")}
              </Text>
            </View>
          </View>
          <View style={{ height: 1, backgroundColor: colors.border, marginTop: verticalScale(10) }} />
        </View>
      )}
    </View>
  );
};

/**
 * Pantalla principal del tab de workout, mostrando el dashboard con saludo y resumen semanal, y una lista de rutinas o packs según el tab seleccionado. Permite iniciar entrenamientos, crear nuevas rutinas/pack, y acceder a notificaciones y feedback.
 * @returns
 */
export default function HomeScreen() {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { colors } = useTheme();
  const { user } = useAuth();
  usePushNotifications(user?.id);
  const insets = useSafeAreaInsets();

  const homeStyles = getHomeStyles(colors);
  const routineStyles = getRoutineStyles(colors);

  // Manejo del botón de retroceso en Android para salir de la app desde el home, mostrando un mensaje de confirmación
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== "android") return;

      let backPressCount = 0;

      const onBackPress = () => {
        if (backPressCount === 1) {
          BackHandler.exitApp();
          return true;
        }

        backPressCount = 1;
        ToastAndroid.show(t("common.pressBackAgain"), ToastAndroid.SHORT);

        setTimeout(() => {
          backPressCount = 0;
        }, 2000);

        return true;
      };

      const subscription = BackHandler.addEventListener(
        "hardwareBackPress",
        onBackPress,
      );

      return () => subscription.remove();
    }, [t]),
  );

  const { username, currentStreak, refetchData: refetchProfile } = useProfile();

  const {
    loading: notificationsLoading,
    requests,
    history,
    handleRequest,
    refetch: refetchNotifications,
    markAllRead,
  } = useNotifications();

  const { userHistory, isLoadingActivity, refetchActivity } = useUserActivity(user?.id);

  const [notificationsVisible, setNotificationsVisible] = useState(false);
  const [feedbackModalVisible, setFeedbackModalVisible] = useState(false);
  const [hasNewNotifications, setHasNewNotifications] = useState(false);
  const [streakInfoVisible, setStreakInfoVisible] = useState(false);

  const lastHistoryId = useRef<string | null>(null);
  const lastRequestsCount = useRef<number>(0);
  const [isInitialized, setIsInitialized] = useState(false);

  // Al cargar la pantalla, se recupera el último estado conocido de notificaciones (último ID de historia y cantidad de solicitudes) desde AsyncStorage para poder comparar con el estado actual y determinar si hay nuevas notificaciones. Esto se hace solo una vez al montar el componente.
  useEffect(() => {
    const loadNotificationState = async () => {
      try {
        const savedHistoryId = await AsyncStorage.getItem("@last_history_id");
        const savedRequestsCount = await AsyncStorage.getItem(
          "@last_requests_count",
        );

        if (savedHistoryId !== null) lastHistoryId.current = savedHistoryId;
        if (savedRequestsCount !== null)
          lastRequestsCount.current = parseInt(savedRequestsCount, 10);
      } catch (e) {
        console.error("Error al cargar el estado de las notificaciones", e);
      } finally {
        setIsInitialized(true);
      }
    };

    loadNotificationState();
  }, []);

  // Cada vez que cambian las solicitudes, la historia, o la visibilidad de las notificaciones, se compara el estado actual con el último estado conocido para determinar si hay nuevas notificaciones. Si las notificaciones están abiertas, se actualiza el último estado conocido y se guarda en AsyncStorage. Si están cerradas, se verifica si hubo cambios en la historia o un aumento en las solicitudes para mostrar un badge de nuevas notificaciones.
  useEffect(() => {
    if (!isInitialized) return;

    // id + fecha: un like agrupado actualiza la misma notificación, así también cuenta como nueva.
    const currentHistoryId = history.length > 0 ? `${history[0].id}:${history[0].createdAt}` : null;
    const currentRequestsCount = requests.length;

    if (notificationsVisible) {
      markAllRead();
      lastHistoryId.current = currentHistoryId;
      lastRequestsCount.current = currentRequestsCount;
      setHasNewNotifications(false);

      const saveNotificationState = async () => {
        try {
          if (currentHistoryId) {
            await AsyncStorage.setItem("@last_history_id", currentHistoryId);
          }
          await AsyncStorage.setItem(
            "@last_requests_count",
            currentRequestsCount.toString(),
          );
        } catch (e) {
          console.error("Error al guardar el estado de las notificaciones", e);
        }
      };
      saveNotificationState();
    } else {
      const historyChanged =
        currentHistoryId !== null && currentHistoryId !== lastHistoryId.current;
      const requestsIncreased =
        currentRequestsCount > lastRequestsCount.current;

      if (historyChanged || requestsIncreased) {
        setHasNewNotifications(true);
      }
    }
  }, [history, requests, notificationsVisible, isInitialized]);

  const {
    routines,
    exercisesDb,
    isLoading,
    isSaving,
    saveRoutine,
    deleteRoutine,
    refetchRoutines,
    refetchExercises,
  } = useRoutines();
  const { startWorkout, activeRoutine } = useActiveWorkout();
  const editor = useRoutineEditor(saveRoutine, exercisesDb);
  const { packs, isLoadingPacks, isSavingPack, saveWeeklyPack, deletePack, refetchPacks } =
    useWeeklyPacks();

  const actions = useRoutinesActions(
    packs,
    deleteRoutine,
    deletePack,
    saveWeeklyPack,
    editor.closeRoutineModal,
  );

  const [activeTab, setActiveTab] = useState<"own" | "saved" | "packs">("own");
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [selectedReadonlyRoutine, setSelectedReadonlyRoutine] =
    useState<any>(null);
  const [packDetailsModalVisible, setPackDetailsModalVisible] = useState(false);
  const [selectedPack, setSelectedPack] = useState<WeeklyPack | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      refetchRoutines && refetchRoutines(),
      refetchPacks && refetchPacks(),
      refetchActivity && refetchActivity(),
      refetchProfile && refetchProfile(),
      refetchExercises && refetchExercises(),
    ]);
    setRefreshing(false);
  }, [refetchRoutines, refetchPacks, refetchActivity, refetchProfile, refetchExercises]);

  // Si la pantalla se abre con el parámetro openNotifications=true, se abre automáticamente el modal de notificaciones para mostrar las nuevas notificaciones al usuario. Esto permite redirigir al usuario directamente a las notificaciones desde otras partes de la app o desde una notificación push.
  useEffect(() => {
    if (params.openNotifications === "true") setNotificationsVisible(true);
  }, [params.openNotifications]);

  const totalWorkouts = userHistory ? new Set(userHistory.map((s: any) => new Date(s.completedAt).toDateString())).size : 0;

  /**
   * Maneja el inicio de un entrenamiento al presionar el botón "Iniciar" en una rutina. Si ya hay un entrenamiento activo que no es la rutina seleccionada, muestra una alerta. Si no hay entrenamiento activo o es la misma rutina, inicia el entrenamiento y navega a la pantalla de entrenamiento activo.
   * @param routine
   */
  const handleStartWorkout = (routine: any) => {
    if (activeRoutine && activeRoutine.id === routine.id) {
      router.push("/activeWorkout");
    } else if (activeRoutine) {
      Alert.alert(
        t("activeWorkout.workoutInProgressTitle"),
        t("activeWorkout.workoutInProgressMsg"),
      );
    } else {
      let routineToStart = routine;
      if (routine.originalCreatorId) {
        routineToStart = {
          ...routine,
          exercises: routine.exercises.map((ex: any) => ({
            ...ex,
            sets: ex.sets.map((set: any) => ({
              ...set,
              weight: 0,
              reps: 0,
            })),
          })),
        };
      }
      startWorkout(routineToStart);
      router.push("/activeWorkout");
    }
  };

  /**
   * Calcula los días entrenados en la semana actual a partir del historial de entrenamientos del usuario. Compara las fechas de los entrenamientos con el inicio de la semana para determinar qué días han sido entrenados y devuelve un conjunto con los índices de los días entrenados (0-6). Esto se utiliza para mostrar el resumen semanal en el dashboard.
   */
  const getTrainingDaysThisWeek = useCallback(() => {
    const now = new Date();
    const dayOfWeek = now.getDay() === 0 ? 6 : now.getDay() - 1;
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    startOfWeek.setHours(0, 0, 0, 0);

    const trainedDays = new Set();
    userHistory?.forEach((session: any) => {
      let sessionDate = new Date();
      if (session.completedAt) sessionDate = new Date(session.completedAt);
      else if (session.createdAt) sessionDate = new Date(session.createdAt);

      if (!isNaN(sessionDate.getTime()) && sessionDate >= startOfWeek) {
        const sessionDay =
          sessionDate.getDay() === 0 ? 6 : sessionDate.getDay() - 1;
        trainedDays.add(sessionDay);
      }
    });
    return trainedDays;
  }, [userHistory]);

  if (isLoading || isLoadingPacks || isLoadingActivity) {
    return <HomeSkeleton />;
  }

  /**
   * Determina qué rutinas mostrar en la lista según el tab activo. Si el tab es "own", muestra solo las rutinas creadas por el usuario (sin originalCreatorId). Si el tab es "saved", muestra solo las rutinas guardadas de otros creadores (con originalCreatorId). Esto permite filtrar la lista de rutinas para mostrar solo las relevantes según la selección del usuario.
   */
  const displayedRoutines =
    activeTab === "own"
      ? routines.filter((r) => !r.originalCreatorId)
      : routines.filter((r) => !!r.originalCreatorId);

  return (
    <View style={homeStyles.container}>
      <Tabs.Screen
        options={{
          title: t("tabs.workout"),
          headerTitle: t("tabs.workout"),
          headerRight: () => (
            <HeaderRightActions
              colors={colors}
              styles={homeStyles}
              hasNewNotifications={hasNewNotifications}
              onOpenFeedback={() => setFeedbackModalVisible(true)}
              onOpenNotifications={() => {
                refetchNotifications();
                setNotificationsVisible(true);
              }}
              currentStreak={currentStreak}
              onOpenStreakInfo={() => {
                setStreakInfoVisible(true);
              }}
            />
          ),
        }}
      />

      <FlatList<any>
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.textSecondary]}
            tintColor={colors.textSecondary}
          />
        }
        ListHeaderComponent={
          <DashboardHeader
            t={t}
            i18n={i18n}
            colors={colors}
            homeStyles={homeStyles}
            routineStyles={routineStyles}
            username={username}
            totalWorkouts={totalWorkouts}
            currentStreak={currentStreak}
            trainedDays={getTrainingDaysThisWeek()}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            ownRoutinesCount={
              routines.filter((r) => !r.originalCreatorId).length
            }
            ownPacksCount={packs.filter((p) => !p.originalCreatorId).length}
            onCreate={() => {
              if (activeTab === "packs") {
                const ownPacks = packs.filter((p) => !p.originalCreatorId);
                if (ownPacks.length >= 6) {
                  Alert.alert(
                    t("alerts.limitReached"),
                    t("weeklyPacks.limitReached"),
                  );
                } else {
                  actions.openPackModal();
                }
              } else {
                const ownRoutines = routines.filter((r) => !r.originalCreatorId);
                if (ownRoutines.length >= 10) {
                  Alert.alert(
                    t("alerts.limitReached"),
                    t("routines.limitReached"),
                  );
                } else {
                  editor.openRoutineModal();
                }
              }
            }}
          />
        }
        data={activeTab === "packs" ? packs : displayedRoutines}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          routineStyles.listContainer,
          {
            paddingHorizontal: scale(20),
            paddingBottom: verticalScale(100) + insets.bottom,
          },
        ]}
        ListEmptyComponent={
          <View style={routineStyles.emptyState}>
            <Feather
              name={
                activeTab === "packs"
                  ? "layers"
                  : activeTab === "saved"
                  ? "bookmark"
                  : "clipboard"
              }
              size={moderateScale(60)}
              color={colors.textSecondary}
            />
            <Text style={routineStyles.emptyText}>
              {activeTab === "packs"
                ? t("weeklyPacks.emptyMessage")
                : activeTab === "saved"
                ? t("routines.emptySavedMessage")
                : t("routines.emptyMessage")}
            </Text>
          </View>
        }
        renderItem={({ item, index }) => {
          const showAd = (index + 1) % 4 === 0;
          let cardContent;

          if (activeTab === "packs") {
            const packItem = item as WeeklyPack;
            cardContent = (
              <ClayCard
                style={routineStyles.routineCard}
                activeOpacity={0.8}
                onPress={() => {
                  setSelectedPack(packItem);
                  setPackDetailsModalVisible(true);
                }}
              >
                <View style={routineStyles.cardHeader}>
                  <Text style={routineStyles.routineName}>{packItem.name}</Text>
                  <Feather
                    name="chevron-right"
                    size={moderateScale(20)}
                    color={colors.textSecondary}
                  />
                </View>
                {packItem.originalCreatorId && (
                  <View style={homeStyles.bookmarkContainer}>
                    <FontAwesome
                      name="bookmark"
                      size={moderateScale(12)}
                      color={colors.textSecondary}
                      style={homeStyles.bookmarkIcon}
                    />
                    <Text style={homeStyles.creatorText}>
                      {t("routines.fromCreator", {
                        creator: packItem.originalCreatorName,
                      })}
                    </Text>
                  </View>
                )}
                {packItem.description ? (
                  <Text style={homeStyles.packDescription}>
                    {packItem.description}
                  </Text>
                ) : null}
                <View style={homeStyles.packRoutinesContainer}>
                  <Feather
                    name="list"
                    size={moderateScale(14)}
                    color={colors.textSecondary}
                    style={homeStyles.packRoutinesIcon}
                  />
                  <Text style={homeStyles.packRoutinesText}>
                    {packItem.routineIds.length}{" "}
                    {t("weeklyPacks.routinesCount")}
                  </Text>
                </View>
              </ClayCard>
            );
          } else {
            const routineItem = item as any;
            const exercisesPreview =
              routineItem.exercises
                ?.map((ex: any) => t(`exercises.${ex.exerciseDetails.id}`))
                .join(", ") || t("routines.noExercises");

            cardContent = (
              <ClayCard style={routineStyles.routineCard}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => {
                    if (routineItem.originalCreatorId) {
                      setSelectedReadonlyRoutine(routineItem);
                      setDetailsModalVisible(true);
                    } else {
                      editor.openRoutineModal(routineItem);
                    }
                  }}
                >
                  <View style={routineStyles.cardHeader}>
                    <Text style={routineStyles.routineName}>
                      {routineItem.name}
                    </Text>
                    <Feather
                      name="more-horizontal"
                      size={moderateScale(20)}
                      color={colors.textSecondary}
                    />
                  </View>
                  {routineItem.originalCreatorId && (
                    <View style={homeStyles.bookmarkContainer}>
                      <FontAwesome
                        name="bookmark"
                        size={moderateScale(12)}
                        color={colors.textSecondary}
                        style={homeStyles.bookmarkIcon}
                      />
                      <Text style={homeStyles.creatorText}>
                        {t("routines.fromCreator", {
                          creator: routineItem.originalCreatorName,
                        })}
                      </Text>
                    </View>
                  )}
                  <Text style={routineStyles.exercisePreview} numberOfLines={2}>
                    {exercisesPreview}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={routineStyles.startRoutineButton}
                  onPress={() => handleStartWorkout(routineItem)}
                >
                  <Text style={routineStyles.startRoutineText}>
                    {t("routines.startWorkout")}
                  </Text>
                </TouchableOpacity>
              </ClayCard>
            );
          }

          return (
            // Entrada escalonada; el delay se limita para que listas largas no esperen.
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 60).duration(260)}>
              {cardContent}
              {showAd && (
                <View
                  style={{
                    alignItems: "center",
                    marginBottom: verticalScale(15),
                  }}
                >
                  <Text
                    style={{
                      fontSize: moderateScale(10),
                      color: colors.textSecondary,
                      marginBottom: verticalScale(5),
                    }}
                  >
                    {t("social.advertisement")}
                  </Text>
                  <BannerAd
                    unitId={
                      __DEV__
                        ? TestIds.BANNER
                        : (process.env.EXPO_PUBLIC_ADMOB_BANNER_HOME as string)
                    }
                    size={BannerAdSize.MEDIUM_RECTANGLE}
                    requestOptions={{ requestNonPersonalizedAdsOnly: true }}
                  />
                </View>
              )}
            </Animated.View>
          );
        }}
      />

      <FeedbackModal
        visible={feedbackModalVisible}
        onClose={() => setFeedbackModalVisible(false)}
        userId={user?.id}
        colors={colors}
        homeStyles={homeStyles}
        routineStyles={routineStyles}
        insets={insets}
      />

      <NotificationModal
        visible={notificationsVisible}
        onClose={() => setNotificationsVisible(false)}
        loading={notificationsLoading}
        requestsList={requests}
        historyList={history}
        onHandleRequest={handleRequest}
      />

      <CreatePackModal
        visible={actions.packModalVisible}
        onClose={() => actions.setPackModalVisible(false)}
        packName={actions.packName}
        setPackName={actions.setPackName}
        packDescription={actions.packDescription}
        setPackDescription={actions.setPackDescription}
        selectedRoutineIds={actions.selectedRoutineIds}
        toggleRoutineSelection={actions.toggleRoutineSelection}
        setReorderedRoutineIds={actions.setReorderedRoutineIds}
        routines={routines}
        handleCreatePack={actions.handleCreatePack}
        isSavingPack={isSavingPack}
        isEditing={!!actions.editingPackId}
      />
      <PackDetailsModal
        visible={packDetailsModalVisible}
        onClose={() => setPackDetailsModalVisible(false)}
        pack={selectedPack}
        routines={routines}
        handleDeletePack={(id: string) =>
          actions.handleDeletePack(id, () => setPackDetailsModalVisible(false))
        }
        startWorkoutAndClose={(r: any) => {
          setPackDetailsModalVisible(false);
          handleStartWorkout(r);
        }}
        onEditPack={(pack: any) => {
          setPackDetailsModalVisible(false);
          actions.openPackModal(pack);
        }}
      />
      <ReadonlyRoutineModal
        visible={detailsModalVisible}
        onClose={() => setDetailsModalVisible(false)}
        routine={selectedReadonlyRoutine}
        handleUnsave={(id: string) =>
          actions.handleUnsaveRoutine(id, () => setDetailsModalVisible(false))
        }
      />
      <RoutineEditorModal
        editor={editor}
        isSaving={isSaving}
        handleDelete={(id: string) =>
          actions.handleDelete(id, () => setDetailsModalVisible(false))
        }
      />
      <ExerciseSelectorModal
        visible={editor.exerciseModalVisible}
        onClose={() => editor.setExerciseModalVisible(false)}
        searchQuery={editor.searchQuery}
        setSearchQuery={editor.setSearchQuery}
        selectedMuscle={editor.selectedMuscle}
        setSelectedMuscle={editor.setSelectedMuscle}
        uniqueMuscles={editor.uniqueMuscles}
        filteredExercises={editor.filteredExercises}
        tempSelectedExercises={editor.tempSelectedExercises}
        toggleExerciseSelection={editor.toggleExerciseSelection}
        onConfirm={editor.confirmSelectedExercises}
      />

      <StreakInfoModal visible={streakInfoVisible} onClose={() => setStreakInfoVisible(false)} />
    </View>
  );
}
