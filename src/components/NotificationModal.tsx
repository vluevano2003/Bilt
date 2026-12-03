import { AntDesign, Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { NotificationItem } from "../../hooks/useNotifications";
import { SocialUser } from "../../hooks/useProfile";
import { supabase } from "../config/supabase";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { CommentsSheet } from "./CommentsSheet";
import { ItemDetailsModal } from "./ProfileModals";
import { moderateScale, scale, verticalScale } from "../utils/Responsive";

interface Props {
  visible: boolean;
  onClose: () => void;
  loading: boolean;
  requestsList: SocialUser[];
  historyList: NotificationItem[];
  onHandleRequest: (id: string, accept: boolean) => void;
}

/**
 * Modal para mostrar notificaciones de solicitudes y actividad social.
 * @param param0
 * @returns
 */
export function NotificationModal({
  visible,
  onClose,
  loading,
  requestsList,
  historyList,
  onHandleRequest,
}: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = getStyles(colors);
  const { user } = useAuth();
  const [opened, setOpened] = useState<{ type: "history" | "routine"; item: any } | null>(null);
  const [commentsItem, setCommentsItem] = useState<{ id: string; userId: string } | null>(null);

  const itemNoun = (key?: string) =>
    key?.startsWith("hist_")
      ? t("social.notif.yourWorkout")
      : key?.startsWith("rout_")
        ? t("social.notif.yourRoutine")
        : t("social.notif.yourAchievement");

  /** Texto de la notificación después del @usuario. */
  const notificationText = (item: NotificationItem) => {
    if (item.type === "new_follower") return t("social.startedFollowing");
    if (item.type === "request_accepted") return t("social.acceptedRequest");
    if (item.type === "comment") return t("social.notif.comment", { text: item.preview || "" });
    const others = (item.groupCount || 1) - 1;
    return others > 0
      ? t("social.notif.likeMany", { count: others, item: itemNoun(item.itemKey) })
      : t("social.notif.likeOne", { item: itemNoun(item.itemKey) });
  };

  /**
   * Abre la publicación de un like o comentario: el detalle del entrenamiento/rutina, o los
   * comentarios (para comentarios y para logros, que no tienen pantalla de detalle).
   */
  const openPublication = async (item: NotificationItem) => {
    const key = item.itemKey;
    if (!key || !user) return;
    const [prefix, id] = [key.slice(0, 5), key.slice(5)];
    if (item.type === "comment" || prefix === "ach_") {
      setCommentsItem({ id: key, userId: user.id });
      return;
    }
    const table = prefix === "hist_" ? "history" : "routines";
    const { data } = await supabase.from(table).select("*").eq("id", id).maybeSingle();
    if (!data) {
      Alert.alert(t("social.notificationsTitle"), t("social.notif.unavailable"));
      return;
    }
    setOpened(
      prefix === "hist_"
        ? {
            type: "history",
            item: {
              id: data.id,
              routineName: data.routine_name,
              completedAt: data.completed_at,
              durationSeconds: data.duration_seconds,
              exercises: data.exercises,
            },
          }
        : { type: "routine", item: { id: data.id, name: data.name, exercises: data.exercises } },
    );
  };

  /**
   * Navega al perfil del usuario que generó la notificación, si no es el propio usuario.
   * @param id
   */
  const handleNavigate = (id: string) => {
    onClose();
    router.push({ pathname: "/userProfile", params: { id } });
  };

  /**
   * Renderiza el avatar del usuario, o un placeholder si no tiene.
   * @param url
   * @returns
   */
  const renderAvatar = (url?: string) => {
    return url ? (
      <Image source={{ uri: url }} style={styles.socialListAvatar} />
    ) : (
      <View style={styles.socialListAvatarPlaceholder}>
        <AntDesign name="user" size={scale(20)} color={colors.textSecondary} />
      </View>
    );
  };

  /**
   * Calcula el tiempo transcurrido desde la fecha dada y lo formatea en un texto legible.
   * @param dateString
   * @returns
   */
  const getTimeAgo = (dateString: string) => {
    const now = new Date();
    const date = new Date(dateString);
    const diffMins = Math.floor((now.getTime() - date.getTime()) / 60000);

    if (diffMins < 1) return t("social.time.justNow");
    if (diffMins < 60)
      return t("social.time.minsAgo", {
        count: diffMins,
        defaultValue: `Hace ${diffMins} min`,
      });

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24)
      return t("social.time.hoursAgo", {
        count: diffHours,
        defaultValue: `Hace ${diffHours} h`,
      });

    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays < 7) {
      return t("social.time.daysAgo", {
        count: diffDays,
        defaultValue: `Hace ${diffDays} d`,
      });
    }

    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths >= 1) {
      return t("social.time.monthsAgo", {
        count: diffMonths,
        defaultValue: `Hace ${diffMonths} mes${diffMonths !== 1 ? 'es' : ''}`,
      });
    }

    const diffWeeks = Math.floor(diffDays / 7);
    return t("social.time.weeksAgo", {
      count: diffWeeks,
      defaultValue: `Hace ${diffWeeks} sem`,
    });
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {t("social.notificationsTitle")}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <AntDesign
                name="close"
                size={scale(24)}
                color={colors.textPrimary}
              />
            </TouchableOpacity>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color={colors.textSecondary}
              style={{ marginTop: verticalScale(50) }}
            />
          ) : requestsList.length === 0 && historyList.length === 0 ? (
            <Text style={styles.emptyText}>{t("social.noNotifications")}</Text>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: verticalScale(20) }}
            >
              {requestsList.length > 0 && (
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>
                    {t("social.requests")}
                  </Text>
                  {requestsList.map((item) => (
                    <View key={`req-${item.id}`} style={styles.socialListItem}>
                      <TouchableOpacity
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          flex: 1,
                        }}
                        onPress={() => handleNavigate(item.id)}
                      >
                        {renderAvatar(item.profilePictureUrl)}
                        <Text
                          style={styles.socialListUsername}
                          numberOfLines={1}
                        >
                          @{item.username}
                        </Text>
                      </TouchableOpacity>
                      <View style={{ flexDirection: "row", gap: scale(10) }}>
                        <TouchableOpacity
                          style={styles.acceptButton}
                          onPress={() => onHandleRequest(item.id, true)}
                        >
                          <Text style={styles.acceptText}>
                            {t("social.accept")}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={styles.rejectButton}
                          onPress={() => onHandleRequest(item.id, false)}
                        >
                          <Text style={styles.rejectText}>X</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {historyList.length > 0 && (
                <View style={styles.sectionContainer}>
                  <Text style={styles.sectionTitle}>
                    {t("social.activity")}
                  </Text>
                  {historyList.map((item) => {
                    const actionText = notificationText(item);
                    const isFeed = item.type === "like" || item.type === "comment";

                    return (
                      <View
                        key={`hist-${item.id}`}
                        style={styles.socialListItem}
                      >
                        <TouchableOpacity
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            flex: 1,
                            paddingRight: scale(10),
                          }}
                          onPress={() => (isFeed ? openPublication(item) : handleNavigate(item.actor.id))}
                        >
                          {renderAvatar(item.actor.profilePictureUrl)}
                          <Text style={styles.historyText} numberOfLines={isFeed ? 3 : 2}>
                            <Text style={styles.historyUsername}>
                              @{item.actor.username}
                            </Text>{" "}
                            {actionText}{" "}
                            <Text style={styles.timeText}>
                              {getTimeAgo(item.createdAt)}
                            </Text>
                          </Text>
                          {isFeed && (
                            <Ionicons
                              name={item.type === "like" ? "heart" : "chatbubble"}
                              size={scale(18)}
                              color={item.type === "like" ? "#FF3040" : colors.textSecondary}
                            />
                          )}
                        </TouchableOpacity>
                      </View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>
      <ItemDetailsModal
        visible={!!opened}
        type={opened?.type}
        item={opened?.item}
        canSave={false}
        ownerId={user?.id}
        system="metric"
        onClose={() => setOpened(null)}
      />
      <CommentsSheet item={commentsItem} onClose={() => setCommentsItem(null)} onCountChange={() => {}} />
    </Modal>
  );
}

const getStyles = (colors: any) =>
  StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.6)",
      justifyContent: "flex-end",
    },
    modalContent: {
      backgroundColor: colors.background,
      borderTopLeftRadius: scale(25),
      borderTopRightRadius: scale(25),
      padding: scale(25),
      paddingBottom: verticalScale(30),
      height: "80%",
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: verticalScale(15),
    },
    modalTitle: {
      color: colors.textPrimary,
      fontSize: moderateScale(22),
      fontWeight: "bold",
    },
    sectionContainer: {
      marginTop: verticalScale(10),
      marginBottom: verticalScale(20),
    },
    sectionTitle: {
      color: colors.textPrimary,
      fontSize: moderateScale(16),
      fontWeight: "bold",
      marginBottom: verticalScale(10),
    },
    socialListItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingVertical: verticalScale(10),
    },
    socialListAvatar: {
      width: scale(44),
      height: scale(44),
      borderRadius: scale(22),
      marginRight: scale(15),
      borderWidth: 1,
      borderColor: colors.border,
    },
    socialListAvatarPlaceholder: {
      width: scale(44),
      height: scale(44),
      borderRadius: scale(22),
      marginRight: scale(15),
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      justifyContent: "center",
      alignItems: "center",
    },
    socialListUsername: {
      flex: 1,
      color: colors.textPrimary,
      fontSize: moderateScale(16),
      fontWeight: "600",
    },
    historyText: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: moderateScale(14),
      lineHeight: moderateScale(20),
    },
    historyUsername: {
      color: colors.textPrimary,
      fontWeight: "bold",
    },
    timeText: {
      color: colors.textSecondary,
      fontSize: moderateScale(12),
    },
    acceptButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: scale(12),
      paddingVertical: verticalScale(6),
      borderRadius: scale(5),
    },
    acceptText: {
      color: "#FFF",
      fontWeight: "bold",
      fontSize: moderateScale(12),
    },
    rejectButton: {
      backgroundColor: colors.surface,
      paddingHorizontal: scale(12),
      paddingVertical: verticalScale(6),
      borderRadius: scale(5),
      borderWidth: 1,
      borderColor: colors.border,
    },
    rejectText: {
      color: colors.textPrimary,
      fontWeight: "bold",
      fontSize: moderateScale(12),
    },
    emptyText: {
      color: colors.textSecondary,
      textAlign: "center",
      marginTop: verticalScale(40),
    },
  });
