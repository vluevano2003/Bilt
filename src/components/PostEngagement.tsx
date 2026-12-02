import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useFeedEngagement } from "../../hooks/useFeedEngagement";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";
import { CommentsSheet } from "./CommentsSheet";

const LIKE_RED = "#FF3040";

/**
 * Likes y comentarios de una publicación dentro de su detalle (entrenamiento o rutina),
 * igual que en la tarjeta del feed. Así el dueño también ve lo que recibió.
 */
export const PostEngagement = ({ itemKey, ownerId }: { itemKey: string; ownerId: string }) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const item = { id: itemKey, userId: ownerId };
  const engagement = useFeedEngagement([item]);
  const e = engagement.get(itemKey);
  const [commentsOpen, setCommentsOpen] = useState(false);

  return (
    <View style={[styles.row, { borderColor: colors.border }]}>
      <TouchableOpacity
        onPress={() => engagement.toggleLike(item)}
        style={styles.action}
        accessibilityRole="button"
        accessibilityState={{ selected: e.liked }}
      >
        <Ionicons name={e.liked ? "heart" : "heart-outline"} size={moderateScale(22)} color={e.liked ? LIKE_RED : colors.textSecondary} />
        <Text style={[styles.count, { color: colors.textPrimary }]}>{e.likes}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setCommentsOpen(true)} style={styles.action} accessibilityRole="button">
        <Ionicons name="chatbubble-outline" size={moderateScale(20)} color={colors.textSecondary} />
        <Text style={[styles.count, { color: colors.textPrimary }]}>
          {e.comments > 0 ? `${e.comments} ${t("social.comments").toLowerCase()}` : t("social.comments")}
        </Text>
      </TouchableOpacity>

      <CommentsSheet
        item={commentsOpen ? item : null}
        onClose={() => setCommentsOpen(false)}
        onCountChange={engagement.setCommentCount}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: scale(22),
    paddingVertical: verticalScale(12),
    marginBottom: verticalScale(18),
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  action: { flexDirection: "row", alignItems: "center", gap: scale(7) },
  count: { fontSize: moderateScale(14), fontWeight: "700" },
});
