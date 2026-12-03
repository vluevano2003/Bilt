import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";

interface ButtonProps {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  loading?: boolean;
}

const LIP = verticalScale(4);
const PRESS = { duration: 90, easing: Easing.out(Easing.quad) };

/**
 * Botón "3D" con un borde inferior más oscuro que se hunde al presionarlo.
 * `style` aplica ancho/márgenes al contenedor; backgroundColor y padding a la cara del botón.
 */
export const ChunkyButton = ({
  title,
  onPress,
  style,
  disabled,
  loading,
  variant,
}: ButtonProps & { variant: "primary" | "secondary" }) => {
  const { colors } = useTheme();
  const pressed = useSharedValue(0);
  const faceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressed.value * LIP }],
  }));

  const {
    backgroundColor,
    padding,
    paddingVertical,
    paddingHorizontal,
    alignItems: _a,
    justifyContent: _j,
    ...layout
  } = StyleSheet.flatten(style) || {};
  const isPrimary = variant === "primary";
  const face = backgroundColor ?? (isPrimary ? colors.primary : colors.surface);
  const inactive = disabled || loading;

  return (
    <Pressable
      disabled={inactive}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onPressIn={() => { pressed.value = withTiming(1, PRESS); }}
      onPressOut={() => { pressed.value = withTiming(0, PRESS); }}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: !!loading }}
      style={[styles.container, layout, disabled && { opacity: 0.5 }]}
    >
      {/* Borde inferior: el mismo color oscurecido, o el color de borde en el secundario */}
      <View
        style={[
          styles.lip,
          { backgroundColor: isPrimary ? face : colors.border },
        ]}
      >
        {isPrimary && <View style={[StyleSheet.absoluteFill, styles.shade]} />}
      </View>
      <Animated.View
        style={[
          styles.face,
          {
            backgroundColor: face,
            borderColor: isPrimary ? face : colors.border,
          },
          padding != null && { padding },
          paddingVertical != null && { paddingVertical },
          paddingHorizontal != null && { paddingHorizontal },
          faceStyle,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={isPrimary ? "#FFF" : colors.primary} />
        ) : (
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            style={[
              styles.text,
              { color: isPrimary ? "#FFF" : colors.textPrimary },
            ]}
          >
            {title}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
};

/**
 * Botón primario de la app (color de marca).
 */
export const PrimaryButton = (props: ButtonProps) => (
  <ChunkyButton {...props} variant="primary" />
);

const styles = StyleSheet.create({
  container: {
    marginTop: verticalScale(10),
    paddingBottom: LIP,
  },
  lip: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    top: LIP,
    borderRadius: scale(16),
    overflow: "hidden",
  },
  shade: {
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  face: {
    borderRadius: scale(16),
    borderWidth: 2,
    // Altura fija: si el texto se encoge para caber, el botón no cambia de tamaño.
    minHeight: verticalScale(52),
    paddingVertical: verticalScale(12),
    paddingHorizontal: scale(12),
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: moderateScale(15),
    fontWeight: "800",
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
});
