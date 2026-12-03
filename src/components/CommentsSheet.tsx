import { AntDesign, Feather, Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { appLocale } from "../config/i18n";
import { supabase } from "../config/supabase";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";

const COMMENT_FIELDS = "id, body, created_at, user_id, author:users!feed_comments_user_id_fkey(username, profile_picture_url)";
const MAX_LENGTH = 500;

/**
 * Comentarios de una publicación del feed: leer, escribir y borrar (los propios, o todos si la
 * publicación es tuya). La base de datos valida permisos y largo del texto.
 */
export const CommentsSheet = ({
  item,
  onClose,
  onCountChange,
}: {
  item: { id: string; userId: string } | null;
  onClose: () => void;
  onCountChange: (key: string, count: number) => void;
}) => {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!item) return;
    setLoading(true);
    setText("");
    supabase
      .from("feed_comments")
      .select(COMMENT_FIELDS)
      .eq("item_key", item.id)
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        setComments(data || []);
        setLoading(false);
      });
  }, [item?.id]);

  const update = (next: any[]) => {
    setComments(next);
    if (item) onCountChange(item.id, next.length);
  };

  const send = async () => {
    const body = text.trim();
    if (!item || !body || sending) return;
    setSending(true);
    const { data, error } = await supabase
      .from("feed_comments")
      .insert({ item_key: item.id, owner_id: item.userId, body })
      .select(COMMENT_FIELDS)
      .single();
    setSending(false);
    if (error || !data) {
      Alert.alert(t("profile.alerts.error"), t("social.commentError"));
      return;
    }
    setText("");
    update([...comments, data]);
  };

  const remove = async (id: string) => {
    const prev = comments;
    update(comments.filter((c) => c.id !== id));
    const { error } = await supabase.from("feed_comments").delete().eq("id", id);
    if (error) update(prev);
  };

  return (
    <Modal visible={!!item} animationType="slide" transparent onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: colors.background, paddingBottom: insets.bottom + verticalScale(10) }]}>
            <View style={styles.header}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>{t("social.comments")}</Text>
              <TouchableOpacity onPress={onClose} style={{ padding: scale(5) }}>
                <AntDesign name="close" size={scale(22)} color={colors.textPrimary} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <ActivityIndicator style={{ flex: 1 }} color={colors.textSecondary} />
            ) : (
              <FlatList
                data={comments}
                keyExtractor={(c) => c.id}
                style={{ flex: 1 }}
                contentContainerStyle={{ paddingHorizontal: scale(20), paddingBottom: verticalScale(10), flexGrow: 1 }}
                ListEmptyComponent={
                  <View style={styles.empty}>
                    <Feather name="message-circle" size={scale(34)} color={colors.textSecondary} />
                    <Text style={{ color: colors.textSecondary, marginTop: verticalScale(8) }}>{t("social.noComments")}</Text>
                  </View>
                }
                renderItem={({ item: c, index }) => {
                  const canDelete = c.user_id === user?.id || item?.userId === user?.id;
                  return (
                    <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 40).duration(250)} style={styles.row}>
                      {c.author?.profile_picture_url ? (
                        <Image source={{ uri: c.author.profile_picture_url }} style={styles.avatar} />
                      ) : (
                        <View style={[styles.avatar, { backgroundColor: colors.surfaceAlt, alignItems: "center", justifyContent: "center" }]}>
                          <AntDesign name="user" size={scale(16)} color={colors.textSecondary} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.textPrimary, fontSize: moderateScale(14) }}>
                          <Text style={{ fontWeight: "800" }}>@{c.author?.username} </Text>
                          {c.body}
                        </Text>
                        <Text style={{ color: colors.textSecondary, fontSize: moderateScale(11), marginTop: verticalScale(3) }}>
                          {new Date(c.created_at).toLocaleDateString(appLocale(), { day: "numeric", month: "short" })}
                        </Text>
                      </View>
                      {canDelete && (
                        <TouchableOpacity onPress={() => remove(c.id)} style={{ padding: scale(6) }} accessibilityLabel={t("social.deleteComment")}>
                          <Feather name="trash-2" size={scale(15)} color={colors.textSecondary} />
                        </TouchableOpacity>
                      )}
                    </Animated.View>
                  );
                }}
              />
            )}

            <View style={[styles.inputRow, { borderTopColor: colors.border }]}>
              <TextInput
                value={text}
                onChangeText={setText}
                placeholder={t("social.writeComment")}
                placeholderTextColor={colors.textSecondary}
                maxLength={MAX_LENGTH}
                multiline
                style={[styles.input, { backgroundColor: colors.surfaceAlt, color: colors.textPrimary }]}
              />
              <TouchableOpacity onPress={send} disabled={!text.trim() || sending} style={{ padding: scale(8) }}>
                {sending ? (
                  <ActivityIndicator color={colors.textSecondary} />
                ) : (
                  <Ionicons name="send" size={scale(22)} color={text.trim() ? colors.primary : colors.textSecondary} />
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  sheet: { height: "75%", borderTopLeftRadius: scale(24), borderTopRightRadius: scale(24), paddingTop: verticalScale(18) },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: scale(20),
    marginBottom: verticalScale(10),
  },
  title: { fontSize: moderateScale(18), fontWeight: "900" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: verticalScale(40) },
  row: { flexDirection: "row", alignItems: "flex-start", gap: scale(10), paddingVertical: verticalScale(10) },
  avatar: { width: scale(34), height: scale(34), borderRadius: scale(17) },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: scale(8),
    paddingHorizontal: scale(16),
    paddingTop: verticalScale(10),
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    maxHeight: verticalScale(100),
    borderRadius: scale(20),
    paddingHorizontal: scale(14),
    paddingVertical: verticalScale(9),
    fontSize: moderateScale(14),
  },
});
