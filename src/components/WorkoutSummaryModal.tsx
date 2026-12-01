import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  Dimensions,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import {
  BannerAd,
  BannerAdSize,
  TestIds,
} from "react-native-google-mobile-ads";
import Reanimated, {
  FadeInDown,
  SlideInDown,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { verticalScale } from "../utils/Responsive";

const { width, height } = Dimensions.get("window");

const COLORS = ["#F26419", "#FFC107", "#FF5252", "#4CAF50", "#2196F3", "#E040FB"];

const NativeCelebration = () => {
  const particles = React.useMemo(() => {
    return Array.from({ length: 45 }).map((_, i) => ({
      id: i,
      x: Math.random() * width,
      progress: new Animated.Value(0),
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
      w: Math.random() * 6 + 6,
      h: Math.random() * 8 + 10,
      sway: (Math.random() - 0.5) * 120,
      spins: (Math.random() > 0.5 ? 1 : -1) * (2 + Math.random() * 3),
      duration: Math.random() * 1500 + 2200,
      delay: Math.random() * 900,
    }));
  }, []);

  React.useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    particles.forEach(p => {
      Animated.timing(p.progress, {
        toValue: 1,
        duration: p.duration,
        delay: p.delay,
        easing: Easing.in(Easing.quad),
        useNativeDriver: true,
      }).start();
    });
  }, []);

  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 999, elevation: 999 }]} pointerEvents="none">
      {particles.map(p => (
        <Animated.View
          key={p.id}
          style={{
            position: "absolute",
            left: p.x,
            width: p.w,
            height: p.h,
            backgroundColor: p.color,
            borderRadius: 2,
            opacity: p.progress.interpolate({ inputRange: [0, 0.85, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.progress.interpolate({ inputRange: [0, 1], outputRange: [-30, height + 40] }) },
              // Vaivén lateral: el confeti "flota" en vez de caer recto.
              { translateX: p.progress.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, p.sway, 0, -p.sway, 0] }) },
              { rotate: p.progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.spins * 360}deg`] }) },
              { rotateX: p.progress.interpolate({ inputRange: [0, 1], outputRange: ["0deg", `${p.spins * 180}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
};



/**
 * Número que sube de 0 al valor final (ease-out), estilo "conteo" de Duolingo.
 */
const CountUp = ({ value, format = (n: number) => n.toLocaleString(), delay = 300 }: { value: number; format?: (n: number) => string; delay?: number }) => {
  const [shown, setShown] = React.useState(0);
  React.useEffect(() => {
    let frame: number;
    const start = Date.now() + delay;
    const tick = () => {
      const t = Math.min(1, Math.max(0, (Date.now() - start) / 1200));
      setShown(t >= 1 ? value : Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{format(shown)}</>;
};

/**
 * Barra de músculo que se llena al aparecer.
 */
const MuscleBar = ({ percentage, index, style }: { percentage: number; index: number; style: any }) => {
  const w = useSharedValue(0);
  React.useEffect(() => {
    w.value = withDelay(600 + index * 120, withTiming(percentage, { duration: 700 }));
  }, [percentage]);
  const animated = useAnimatedStyle(() => ({ width: `${w.value}%` }));
  return <Reanimated.View style={[style, animated]} />;
};

/**
 * Modal que muestra un resumen del entrenamiento al finalizar, incluyendo duración, volumen total, series completadas y distribución muscular.
 * @param param0
 * @returns
 */
export const WorkoutSummaryModal = ({
  visible,
  insets,
  styles,
  t,
  elapsedSeconds,
  stats,
  volumeUnitText,
  formatTime,
  muscleDistribution,
  handleCloseSummary,
  isSavingHistory,
}: any) => {
  // Botón "atrás" de Android: cierra el resumen (ya no es un Modal que lo maneje solo).
  React.useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!isSavingHistory) handleCloseSummary();
      return true;
    });
    return () => sub.remove();
  }, [visible, isSavingHistory, handleCloseSummary]);

  if (!visible) return null;

  // Capa dentro de la pantalla (no Modal): al cerrar baja junto con la pantalla como una sola hoja.
  return (
  <Reanimated.View entering={SlideInDown.duration(380)} style={[StyleSheet.absoluteFill, { zIndex: 1000, elevation: 1000 }]}>
    <SafeAreaView style={styles.summaryOverlay}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + verticalScale(20),
          paddingBottom: verticalScale(160) + insets.bottom,
        }}
      >
        <Reanimated.View entering={FadeInDown.duration(450)} style={styles.summaryHeader}>
          <Text style={styles.summaryHeaderTitle}>
            {t("activeWorkout.goodJob")}
          </Text>
          <Text style={styles.summaryHeaderSub}>
            {t("activeWorkout.workoutCompleted")}
          </Text>
        </Reanimated.View>

        <Reanimated.View entering={FadeInDown.delay(150).duration(450)} style={styles.summaryCard}>
          <View
            style={[
              styles.summaryStatsRow,
              {
                flexDirection: "row",
                justifyContent: "space-between",
                width: "100%",
              },
            ]}
          >
            <View
              style={[
                styles.summaryStatCol,
                { flex: 1, alignItems: "flex-start" },
              ]}
            >
              <Text
                style={[styles.summaryStatLabel, { textAlign: "left" }]}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {t("activeWorkout.duration")}
              </Text>
              <Text
                style={styles.summaryStatValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                <CountUp value={elapsedSeconds} format={formatTime} />
              </Text>
            </View>

            <View
              style={[
                styles.summaryStatCol,
                { flex: 1, alignItems: "center", paddingHorizontal: 5 },
              ]}
            >
              <Text
                style={[styles.summaryStatLabel, { textAlign: "center" }]}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {t("activeWorkout.totalVolume")}
              </Text>
              <Text
                style={styles.summaryStatValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                <CountUp value={stats.volume} />{" "}
                <Text style={styles.summaryStatUnit}>{volumeUnitText}</Text>
              </Text>
            </View>

            <View
              style={[
                styles.summaryStatCol,
                { flex: 1, alignItems: "flex-end" },
              ]}
            >
              <Text
                style={[styles.summaryStatLabel, { textAlign: "right" }]}
                numberOfLines={2}
                adjustsFontSizeToFit
              >
                {t("activeWorkout.completedSets")}
              </Text>
              <Text
                style={styles.summaryStatValue}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                <CountUp value={stats.sets} />
              </Text>
            </View>
          </View>

          <Text style={styles.summaryMusclesTitle}>
            {t("activeWorkout.musclesWorked")}
          </Text>
          {muscleDistribution.length > 0 ? (
            muscleDistribution.map((muscle: any, index: number) => (
              <View key={muscle.name} style={styles.muscleRow}>
                <View style={styles.muscleHeader}>
                  <Text style={styles.muscleName}>
                    {t(`muscles.${muscle.name}`)}
                  </Text>
                  <Text style={styles.musclePercentage}>
                    {Math.round(muscle.percentage)}%
                  </Text>
                </View>
                <View style={styles.muscleBarBg}>
                  <MuscleBar
                    percentage={muscle.percentage}
                    index={index}
                    style={styles.muscleBarFill}
                  />
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.noSetsValid}>
              {t("activeWorkout.noSetsValid")}
            </Text>
          )}
        </Reanimated.View>
      </ScrollView>
      <NativeCelebration />

      <View
        style={[
          styles.summaryFooter,
          {
            bottom: Math.max(
              verticalScale(35),
              insets.bottom + verticalScale(15),
            ),
          },
        ]}
      >
        <View style={styles.adWrapper}>
          <BannerAd
            unitId={
              __DEV__
                ? TestIds.BANNER
                : (process.env.EXPO_PUBLIC_ADMOB_BANNER_RESUMEN as string)
            }
            size={BannerAdSize.BANNER}
            requestOptions={{ requestNonPersonalizedAdsOnly: true }}
          />
        </View>
        <TouchableOpacity
          style={styles.summaryFinishBtn}
          onPress={handleCloseSummary}
          disabled={isSavingHistory}
        >
          {isSavingHistory && (
            <ActivityIndicator color="#FFF" style={styles.summaryLoadingIcon} />
          )}
          <Text style={styles.summaryFinishBtnText}>
            {isSavingHistory
              ? t("common.saving")
              : t("activeWorkout.closeSummary")}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  </Reanimated.View>
  );
};
