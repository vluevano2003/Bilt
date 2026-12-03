import { Feather, Ionicons } from "@expo/vector-icons";
import { Audio } from "expo-av";
import * as Haptics from "expo-haptics";
import React, { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Modal, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  FadeInDown,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import { ACHIEVEMENTS_LIST } from "../../hooks/useAchievements";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { PrimaryButton } from "./PrimaryButton";

const FLAME = "#F26419";
const STAGE = moderateScale(170);
const RAYS = 12;
const SPARKS = 10;
const SOUNDS = {
  streak: require("../../assets/sounds/racha.mp3"),
  achievement: require("../../assets/sounds/achievement.mp3"),
  beep: require("../../assets/sounds/beep.mp3"),
};

/** Reproduce un sonido de la app por el canal de medios (mismo volumen que la música). */
export const playAppSound = (kind: keyof typeof SOUNDS) => playOnce(SOUNDS[kind]);

/** Reproduce un sonido una vez y libera el reproductor al terminar. */
const playOnce = async (source: number) => {
  try {
    const { sound } = await Audio.Sound.createAsync(source, { shouldPlay: true });
    sound.setOnPlaybackStatusUpdate((st) => {
      if (st.isLoaded && st.didJustFinish) sound.unloadAsync();
    });
  } catch {
    // Sin audio la celebración sigue funcionando.
  }
};

/** Chispa que sale disparada desde el centro y se desvanece. */
const Spark = ({ index, color, progress }: { index: number; color: string; progress: SharedValue<number> }) => {
  const angle = (index / SPARKS) * Math.PI * 2;
  const style = useAnimatedStyle(() => {
    const d = progress.value * STAGE * 0.55;
    return {
      opacity: 1 - progress.value,
      transform: [{ translateX: Math.cos(angle) * d }, { translateY: Math.sin(angle) * d }, { scale: 1 - progress.value * 0.5 }],
    };
  });
  return <Animated.View style={[styles.spark, { backgroundColor: color }, style]} />;
};

/**
 * Escenario de celebración estilo Duolingo: rayos que giran, halo que late,
 * chispas que estallan y el ícono que aparece con un "pop" controlado.
 */
const CelebrationStage = ({ color, sound, children }: { color: string; sound: keyof typeof SOUNDS; children: React.ReactNode }) => {
  const pop = useSharedValue(0);
  const rays = useSharedValue(0);
  const glow = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playOnce(SOUNDS[sound]);
    pop.value = withSequence(
      withTiming(1.18, { duration: 260, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 180, easing: Easing.inOut(Easing.quad) }),
    );
    rays.value = withRepeat(withTiming(1, { duration: 14000, easing: Easing.linear }), -1);
    glow.value = withDelay(250, withRepeat(withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.sin) }), -1, true));
    burst.value = withDelay(120, withTiming(1, { duration: 750, easing: Easing.out(Easing.quad) }));
  }, []);

  const popStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }], opacity: Math.min(1, pop.value * 2) }));
  const raysStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.value) * 0.35,
    transform: [{ rotate: `${rays.value * 360}deg` }],
  }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + glow.value * 0.17,
    transform: [{ scale: 0.85 + glow.value * 0.15 }],
  }));

  return (
    <View style={styles.stage}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.center, raysStyle]}>
        {Array.from({ length: RAYS }).map((_, i) => (
          <View
            key={i}
            style={[styles.ray, { backgroundColor: color, transform: [{ rotate: `${(i * 360) / RAYS}deg` }, { translateY: -STAGE * 0.3 }] }]}
          />
        ))}
      </Animated.View>
      <Animated.View style={[styles.glow, { backgroundColor: color }, glowStyle]} />
      {Array.from({ length: SPARKS }).map((_, i) => (
        <Spark key={i} index={i} color={color} progress={burst} />
      ))}
      <Animated.View style={popStyle}>{children}</Animated.View>
    </View>
  );
};

/** Número que "sube": el anterior sale hacia arriba y entra el nuevo desde abajo. */
const RollingNumber = ({ from, to, color }: { from: number; to: number; color: string }) => {
  const p = useSharedValue(0);
  const h = moderateScale(64);
  useEffect(() => {
    p.value = withDelay(450, withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) }));
  }, []);
  const outStyle = useAnimatedStyle(() => ({ opacity: 1 - p.value, transform: [{ translateY: -p.value * h }] }));
  const inStyle = useAnimatedStyle(() => ({ opacity: p.value, transform: [{ translateY: (1 - p.value) * h }] }));
  return (
    <View style={{ height: h, overflow: "hidden", alignItems: "center" }}>
      <Animated.Text style={[styles.bigNumber, { color, height: h }, outStyle]}>{from}</Animated.Text>
      <Animated.Text style={[styles.bigNumber, { color, height: h, position: "absolute" }, inStyle]}>{to}</Animated.Text>
    </View>
  );
};

interface StreakModalProps {
  visible: boolean;
  streak: number;
  onClose: () => void;
}

export const StreakModal = ({ visible, streak, onClose }: StreakModalProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (!visible) return null;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <CelebrationStage color={FLAME} sound="streak">
            <Ionicons name="flame" size={moderateScale(84)} color={FLAME} />
          </CelebrationStage>

          <RollingNumber from={Math.max(0, streak - 1)} to={streak} color={colors.textPrimary} />
          <Animated.Text entering={FadeInDown.delay(550).duration(400)} style={[styles.caption, { color: colors.textSecondary }]}>
            {t("gamification.streakDays", { count: streak })}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(700).duration(400)} style={[styles.title, { color: colors.textPrimary }]}>
            {t("gamification.streakTitle")}
          </Animated.Text>

          <Animated.View entering={FadeInDown.delay(850).duration(400)} style={styles.buttonWrap}>
            <PrimaryButton title={t("gamification.streakCta")} onPress={onClose} />
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

interface AchievementModalProps {
  visible: boolean;
  achievementId: string | null;
  onClose: () => void;
}

export const AchievementModal = ({ visible, achievementId, onClose }: AchievementModalProps) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const achievement = ACHIEVEMENTS_LIST.find((a) => a.id === achievementId);

  if (!visible || !achievement) return null;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* key: si se encadenan varios logros, la animación se reinicia con cada uno */}
        <View key={achievement.id} style={[styles.card, { backgroundColor: colors.surface }]}>
          <CelebrationStage color={achievement.color} sound="achievement">
            <View style={[styles.badge, { backgroundColor: achievement.color + "26", borderColor: achievement.color }]}>
              <Feather name={achievement.icon as any} size={moderateScale(46)} color={achievement.color} />
            </View>
          </CelebrationStage>

          <Animated.Text entering={FadeInDown.delay(350).duration(400)} style={[styles.overline, { color: colors.textSecondary }]}>
            {t("gamification.achievementUnlocked")}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(480).duration(400)} style={[styles.title, { color: colors.textPrimary }]}>
            {t(achievement.titleKey)}
          </Animated.Text>
          <Animated.Text entering={FadeInDown.delay(600).duration(400)} style={[styles.caption, { color: colors.textSecondary }]}>
            {t(achievement.descKey)}
          </Animated.Text>

          <Animated.View entering={FadeInDown.delay(750).duration(400)} style={styles.buttonWrap}>
            <PrimaryButton title={t("gamification.achievementCta")} onPress={onClose} style={{ backgroundColor: achievement.color }} />
          </Animated.View>
        </View>
      </View>
    </Modal>
  );
};

/** Explicación de cómo funcionan la racha y los logros, con íconos. */
export const StreakInfoModal = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (!visible) return null;

  const rules: { icon: React.ComponentProps<typeof Ionicons>["name"]; color: string; title: string; desc: string }[] = [
    { icon: "flame", color: FLAME, title: t("gamification.streakInfoActiveTitle"), desc: t("gamification.streakInfoActiveDesc") },
    { icon: "trophy", color: "#EAB308", title: t("gamification.streakInfoWeeklyTitle"), desc: t("gamification.streakInfoWeeklyDesc") },
  ];

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.card, styles.infoCard, { backgroundColor: colors.surface }]}>
          <View style={[styles.infoHero, { backgroundColor: FLAME + "1F" }]}>
            <Ionicons name="flame" size={moderateScale(40)} color={FLAME} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary, marginBottom: verticalScale(18) }]}>
            {t("gamification.streakInfoTitle")}
          </Text>

          {rules.map((r) => (
            <View key={r.title} style={[styles.rule, { backgroundColor: colors.surfaceAlt }]}>
              <View style={[styles.ruleIcon, { backgroundColor: r.color + "26" }]}>
                <Ionicons name={r.icon} size={moderateScale(20)} color={r.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.ruleTitle, { color: colors.textPrimary }]}>{r.title}</Text>
                <Text style={[styles.ruleDesc, { color: colors.textSecondary }]}>{r.desc}</Text>
              </View>
            </View>
          ))}

          <View style={styles.buttonWrap}>
            <PrimaryButton title={t("common.close")} onPress={onClose} />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "86%",
    borderRadius: scale(28),
    paddingHorizontal: scale(22),
    paddingTop: verticalScale(10),
    paddingBottom: verticalScale(18),
    alignItems: "center",
  },
  infoCard: { width: "90%", paddingTop: verticalScale(24) },
  center: { alignItems: "center", justifyContent: "center" },
  stage: { width: STAGE, height: STAGE, alignItems: "center", justifyContent: "center" },
  ray: {
    position: "absolute",
    width: scale(6),
    height: STAGE * 0.22,
    borderRadius: scale(3),
  },
  glow: {
    position: "absolute",
    width: STAGE * 0.62,
    height: STAGE * 0.62,
    borderRadius: STAGE * 0.31,
  },
  spark: {
    position: "absolute",
    width: scale(8),
    height: scale(8),
    borderRadius: scale(4),
  },
  badge: {
    width: moderateScale(96),
    height: moderateScale(96),
    borderRadius: moderateScale(48),
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  bigNumber: {
    fontSize: moderateScale(52),
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
    lineHeight: moderateScale(64),
    textAlign: "center",
  },
  overline: {
    fontSize: moderateScale(12),
    fontWeight: "800",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: verticalScale(6),
  },
  title: {
    fontSize: moderateScale(22),
    fontWeight: "900",
    textAlign: "center",
    marginTop: verticalScale(4),
  },
  caption: {
    fontSize: moderateScale(14),
    textAlign: "center",
    marginTop: verticalScale(4),
    lineHeight: moderateScale(20),
  },
  buttonWrap: { width: "100%", marginTop: verticalScale(14) },
  infoHero: {
    width: moderateScale(72),
    height: moderateScale(72),
    borderRadius: moderateScale(36),
    alignItems: "center",
    justifyContent: "center",
    marginBottom: verticalScale(12),
  },
  rule: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: scale(12),
    width: "100%",
    padding: scale(14),
    borderRadius: scale(16),
    marginBottom: verticalScale(10),
  },
  ruleIcon: {
    width: scale(38),
    height: scale(38),
    borderRadius: scale(12),
    alignItems: "center",
    justifyContent: "center",
  },
  ruleTitle: { fontSize: moderateScale(15), fontWeight: "800", marginBottom: verticalScale(2) },
  ruleDesc: { fontSize: moderateScale(13), lineHeight: moderateScale(19) },
});
