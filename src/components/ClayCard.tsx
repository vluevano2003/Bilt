import React from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '../context/ThemeContext';
import { scale } from '../utils/Responsive';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const PRESS = { duration: 120, easing: Easing.out(Easing.quad) };

interface ClayCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  color?: string;
  onPress?: () => void;
  activeOpacity?: number;
}

/**
 * Tarjeta base de la app: superficie plana con borde fino.
 * (Mantiene el nombre ClayCard para no tocar sus 60+ usos.)
 * Si recibe onPress, se encoge levemente al presionarla.
 */
export const ClayCard: React.FC<ClayCardProps> = ({ children, style, color, onPress, activeOpacity = 0.85 }) => {
  const { colors } = useTheme();
  const pressed = useSharedValue(0);
  const pressStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * 0.025 }],
    opacity: 1 - pressed.value * (1 - activeOpacity),
  }));

  const cardStyles = [
    styles.baseCard,
    {
      backgroundColor: color || colors.surface,
      // Con color propio (p. ej. botones) el borde se funde con el fondo.
      borderColor: color ? color : colors.border,
    },
    style,
  ];

  if (onPress) {
    return (
      <AnimatedPressable
        onPress={onPress}
        onPressIn={() => { pressed.value = withTiming(1, PRESS); }}
        onPressOut={() => { pressed.value = withTiming(0, PRESS); }}
        accessibilityRole="button"
        style={[cardStyles, pressStyle]}
      >
        {children}
      </AnimatedPressable>
    );
  }

  return <View style={cardStyles}>{children}</View>;
};

const styles = StyleSheet.create({
  baseCard: {
    borderRadius: scale(20),
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
});
