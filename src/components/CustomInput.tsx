import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  StyleSheet,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";

interface CustomInputProps extends TextInputProps {
  style?: any;
  containerStyle?: any;
  isPassword?: boolean;
}

/**
 * Componente de entrada personalizada que admite campos de texto normales y campos de contraseña con un ícono para mostrar/ocultar la contraseña.
 * @param param0
 * @returns
 */
export const CustomInput = ({
  style,
  containerStyle,
  isPassword,
  ...props
}: CustomInputProps) => {
  const { colors } = useTheme();
  const styles = getStyles(colors);

  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  // Borde de marca mientras el campo está enfocado; respeta los onFocus/onBlur del llamador.
  const focusProps = {
    onFocus: (e: any) => { setIsFocused(true); props.onFocus?.(e); },
    onBlur: (e: any) => { setIsFocused(false); props.onBlur?.(e); },
  };
  const focusStyle = isFocused && { borderColor: colors.primary };

  return isPassword ? (
    <View style={[styles.passwordContainer, containerStyle]}>
      <TextInput
        style={[
          styles.input,
          style,
          focusStyle,
          { paddingRight: scale(45), marginBottom: 0 },
        ]}
        placeholderTextColor={colors.textSecondary}
        secureTextEntry={!isPasswordVisible}
        {...props}
        {...focusProps}
      />
      <TouchableOpacity
        style={styles.iconContainer}
        onPress={() => setIsPasswordVisible(!isPasswordVisible)}
      >
        <Feather
          name={isPasswordVisible ? "eye" : "eye-off"}
          size={scale(20)}
          color={colors.textSecondary}
        />
      </TouchableOpacity>
    </View>
  ) : (
    <TextInput
      style={[styles.input, style, containerStyle, focusStyle]}
      placeholderTextColor={colors.textSecondary}
      {...props}
      {...focusProps}
    />
  );
};

const getStyles = (colors: any) =>
  StyleSheet.create({
    passwordContainer: {
      width: "100%",
      marginBottom: verticalScale(15),
      position: "relative",
      justifyContent: "center",
    },
    input: {
      width: "100%",
      backgroundColor: colors.surfaceAlt,
      color: colors.textPrimary,
      borderRadius: scale(14),
      padding: scale(15),
      fontSize: moderateScale(15),
      borderWidth: 1.5,
      borderColor: colors.border,
      marginBottom: verticalScale(15),
    },
    iconContainer: {
      position: "absolute",
      right: scale(15),
      height: "100%",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1,
    },
  });
