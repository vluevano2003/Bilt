import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../src/config/supabase";
import { useAuth } from "../src/context/AuthContext";

export type Engagement = { likes: number; liked: boolean; comments: number };
const EMPTY: Engagement = { likes: 0, liked: false, comments: 0 };

/**
 * Likes y comentarios de las publicaciones del feed visibles.
 * shortcut: cuenta en el cliente trayendo las filas; si una publicación llega a miles de likes,
 * cambiar a una vista o RPC que devuelva los conteos agregados.
 */
export const useFeedEngagement = (items: { id: string; userId: string }[]) => {
  const { user } = useAuth();
  const [byKey, setByKey] = useState<Record<string, Engagement>>({});
  const keys = items.map((i) => i.id).join(",");

  const load = useCallback(async () => {
    const ids = keys ? keys.split(",") : [];
    if (!ids.length || !user) return;
    const [likes, comments] = await Promise.all([
      supabase.from("feed_likes").select("item_key, user_id").in("item_key", ids),
      supabase.from("feed_comments").select("item_key").in("item_key", ids),
    ]);
    const next: Record<string, Engagement> = {};
    for (const id of ids) next[id] = { ...EMPTY };
    likes.data?.forEach((l) => {
      next[l.item_key].likes++;
      if (l.user_id === user.id) next[l.item_key].liked = true;
    });
    comments.data?.forEach((c) => next[c.item_key].comments++);
    setByKey(next);
  }, [keys, user]);

  useEffect(() => {
    load();
  }, [load]);

  const get = (key: string) => byKey[key] || EMPTY;

  const patch = (key: string, fn: (e: Engagement) => Engagement) =>
    setByKey((prev) => ({ ...prev, [key]: fn(prev[key] || EMPTY) }));

  /** Like/quitar like. Con onlyLike (doble toque) nunca quita el like, como en Instagram. */
  const toggleLike = async (item: { id: string; userId: string }, onlyLike = false) => {
    if (!user) return;
    const wasLiked = get(item.id).liked;
    if (onlyLike && wasLiked) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    patch(item.id, (e) => ({ ...e, liked: !wasLiked, likes: e.likes + (wasLiked ? -1 : 1) }));

    const { error } = wasLiked
      ? await supabase.from("feed_likes").delete().eq("item_key", item.id).eq("user_id", user.id)
      : await supabase.from("feed_likes").insert({ item_key: item.id, owner_id: item.userId });
    // Revertir si falló (sin red, publicación ya no visible, etc.)
    if (error) patch(item.id, (e) => ({ ...e, liked: wasLiked, likes: e.likes + (wasLiked ? 1 : -1) }));
  };

  const setCommentCount = (key: string, count: number) => patch(key, (e) => ({ ...e, comments: count }));

  return { get, toggleLike, setCommentCount, reload: load };
};
