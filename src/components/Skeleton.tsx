import React, { useEffect } from "react";
import { DimensionValue, StyleProp, View, ViewStyle } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useTheme } from "../context/ThemeContext";
import { scale, verticalScale } from "../utils/Responsive";

/**
 * Siluetas de carga (estilo Instagram): bloques grises que laten mientras llega el contenido.
 * Las variantes imitan la forma real de cada pantalla para que el cambio no "brinque".
 */
export const SkeletonBlock = ({
  width = "100%",
  height,
  radius = scale(8),
  style,
}: {
  width?: DimensionValue;
  height: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) => {
  const { colors } = useTheme();
  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 850, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, []);
  const animated = useAnimatedStyle(() => ({ opacity: 0.45 + pulse.value * 0.4 }));
  return (
    <Animated.View
      style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceAlt }, animated, style]}
    />
  );
};

const Card = ({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) => {
  const { colors } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: scale(20),
          borderWidth: 1,
          borderColor: colors.border,
          padding: scale(18),
          marginBottom: verticalScale(14),
          gap: verticalScale(10),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

/** Tarjetas genéricas para listas (historial, logros, rutinas de un perfil). */
export const ListSkeleton = ({ count = 2 }: { count?: number }) => (
  <View>
    {Array.from({ length: count }).map((_, i) => (
      <Card key={i}>
        <SkeletonBlock width="60%" height={verticalScale(18)} />
        <SkeletonBlock width="40%" height={verticalScale(12)} />
        <SkeletonBlock width="85%" height={verticalScale(12)} />
      </Card>
    ))}
  </View>
);

/** Inicio: saludo, resumen semanal, pestañas y rutinas. */
export const HomeSkeleton = () => {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: scale(20), paddingTop: verticalScale(50) }}>
      <SkeletonBlock width="70%" height={verticalScale(30)} style={{ marginBottom: verticalScale(25) }} />
      <Card>
        <SkeletonBlock width="55%" height={verticalScale(18)} />
        <View style={{ flexDirection: "row", gap: scale(8), marginTop: verticalScale(6) }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <SkeletonBlock key={i} width={scale(30)} height={scale(30)} radius={scale(15)} />
          ))}
        </View>
      </Card>
      <View style={{ flexDirection: "row", gap: scale(12), marginVertical: verticalScale(14) }}>
        <SkeletonBlock width="30%" height={verticalScale(16)} />
        <SkeletonBlock width="20%" height={verticalScale(16)} />
        <SkeletonBlock width="25%" height={verticalScale(16)} />
      </View>
      <ListSkeleton count={2} />
    </View>
  );
};

/** Comunidad: publicaciones con avatar, nombre y contenido. */
export const FeedSkeleton = () => (
  <View style={{ paddingHorizontal: scale(20), paddingTop: verticalScale(20) }}>
    {Array.from({ length: 3 }).map((_, i) => (
      <Card key={i}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: scale(12) }}>
          <SkeletonBlock width={scale(44)} height={scale(44)} radius={scale(22)} />
          <View style={{ flex: 1, gap: verticalScale(6) }}>
            <SkeletonBlock width="50%" height={verticalScale(14)} />
            <SkeletonBlock width="30%" height={verticalScale(11)} />
          </View>
        </View>
        <SkeletonBlock width="75%" height={verticalScale(16)} />
        <SkeletonBlock height={verticalScale(44)} radius={scale(12)} />
      </Card>
    ))}
  </View>
);

/** Perfil: foto, nombre, seguidores, botón y primeras tarjetas. */
export const ProfileSkeleton = () => {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: colors.background, padding: scale(20), paddingTop: verticalScale(70) }}>
      <View style={{ alignItems: "center", gap: verticalScale(12), marginBottom: verticalScale(24) }}>
        <SkeletonBlock width={scale(110)} height={scale(110)} radius={scale(55)} />
        <SkeletonBlock width="40%" height={verticalScale(22)} />
        <View style={{ flexDirection: "row", gap: scale(40) }}>
          <SkeletonBlock width={scale(70)} height={verticalScale(34)} />
          <SkeletonBlock width={scale(70)} height={verticalScale(34)} />
        </View>
        <SkeletonBlock height={verticalScale(46)} radius={scale(14)} style={{ marginTop: verticalScale(8) }} />
      </View>
      <ListSkeleton count={2} />
    </View>
  );
};
