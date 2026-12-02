import React, { useEffect, useRef } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { verticalScale } from "../utils/Responsive";

/**
 * Línea en el borde superior del banner de descanso que se acorta de derecha a izquierda.
 * El total es el mayor tiempo restante visto en este descanso (crece con +15).
 */
export const RestProgressBar = ({ remaining, color }: { remaining: number; color: string }) => {
  // Ancho en px de pantalla: un % se calcula sin el padding del banner y deja hueco a la derecha.
  const { width } = useWindowDimensions();
  const total = useRef(remaining);
  if (remaining > total.current) total.current = remaining;

  const progress = useSharedValue(remaining / total.current);
  useEffect(() => {
    // 1 s lineal hacia el siguiente valor: avanza continuo, no a saltos.
    progress.value = withTiming(Math.max(0, remaining / total.current), {
      duration: 1000,
      easing: Easing.linear,
    });
  }, [remaining]);

  const style = useAnimatedStyle(() => ({ width: progress.value * width }));

  return <Animated.View style={[styles.bar, { backgroundColor: color }, style]} />;
};

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    top: 0,
    left: 0,
    height: verticalScale(4),
  },
});
