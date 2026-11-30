import React from "react";
import { StyleProp, ViewStyle } from "react-native";
import { ChunkyButton } from "./PrimaryButton";

interface ButtonProps {
  title: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}

/**
 * Botón secundario: superficie neutra con borde, mismo efecto 3D que el primario.
 */
export const SecondaryButton = (props: ButtonProps) => (
  <ChunkyButton {...props} variant="secondary" />
);
