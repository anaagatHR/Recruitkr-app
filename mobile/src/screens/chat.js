import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Image, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { chat as chatApi } from "../api";
import { onLive } from "../lib/socket";
import { pickAttachment } from "../lib/pickFile";
import { formatDate, formatTime } from "../lib/format";
import { useSession } from "../state/session";
import { useT } from "../state/i18n";
import { useToast } from "../state/toast";
import { SkeletonRows, StateMessage, T } from "../ui/kit";
import { color, hit, radius, space, type } from "../ui/theme";

/* -------------------------------------------- unread count for the tab */

const UnreadContext = createContext({ unread: 0, setUnread: () => {} });

export function ChatUnreadProvider({ children }) {
  const { status } = useSession();
  const [unread, setUnread] = useState(0);
  const threadId = useRef(null);

  useEffect(() => {
    if (status !== "in") {
      setUnread(0);
      return undefined;
    }
    chatApi
      .teamThread()
      .then((c) => {
        threadId.current = c?.id;
        setUnread(c?.unread ?? c?.unreadCount ?? 0);
      })
      .catch(() => {});
    return onLive("message", (p) => {
      if (!threadId.current || p?.conversationId === threadId.current) setUnread((n) => n + 1);
    });
  }, [status]);

  return <UnreadContext.Provider value={{ unread, setUnread }}>{children}</UnreadContext.Provider>;
}

export const useChatUnread = () => useContext(UnreadContext);

/* ------------------------------------------------------------- screen */

export function ChatScreen({ route, navigation }) {
  const { t } = useT();
  const toast = useToast();
  const focused = useIsFocused();
  const { setUnread } = useChatUnread();
  const [thread, setThread] = useState(null);
  const [messages, setMessages] = useState([]);
  const [state, setState] = useState("loading");
  const [text, setText] = useState("");
  const [sendingFile, setSendingFile] = useState(false);
  const listRef = useRef(null);

  const load = useCallback(async () => {
    try {
      const conv = await chatApi.teamThread();
      setThread(conv);
      const res = await chatApi.messages(conv.id);
      setMessages(res?.messages || []);
      setState("ready");
      chatApi.markRead(conv.id);
      setUnread(0);
    } catch {
      setState("error");
    }
  }, [setUnread]);

  useEffect(() => {
    load();
  }, [load]);

  // A draft handed over from a job or application ("Ask about this job").
  useFocusEffect(
    useCallback(() => {
      const draft = route.params?.draft;
      if (draft) {
        setText(draft);
        navigation.setParams({ draft: undefined });
      }
    }, [route.params?.draft, navigation])
  );

  // Live: recruiter replies and read receipts.
  useEffect(() => {
    if (!thread) return undefined;
    const offMsg = onLive("message", (p) => {
      if (p?.conversationId !== thread.id || !p.message) return;
      setMessages((list) => (list.some((m) => m.id === p.message.id) ? list : [...list, p.message]));
      if (focused) {
        chatApi.markRead(thread.id);
        setUnread(0);
      }
    });
    const offRead = onLive("message-read", (p) => {
      if (p?.conversationId !== thread.id) return;
      setMessages((list) => list.map((m) => (m.mine ? { ...m, status: "read" } : m)));
    });
    return () => {
      offMsg();
      offRead();
    };
  }, [thread, focused, setUnread]);

  useEffect(() => {
    if (focused && thread) {
      chatApi.markRead(thread.id);
      setUnread(0);
    }
  }, [focused, thread, setUnread]);

  async function deliver(local) {
    setMessages((list) => list.map((m) => (m.id === local.id ? { ...m, status: "pending" } : m)));
    try {
      const saved = await chatApi.send(thread.id, local.body);
      setMessages((list) => list.map((m) => (m.id === local.id ? { ...saved, mine: true } : m)));
    } catch {
      setMessages((list) => list.map((m) => (m.id === local.id ? { ...m, status: "failed" } : m)));
    }
  }

  function send() {
    const body = text.trim();
    if (!body || !thread) return;
    const local = { id: `local-${Date.now()}`, body, mine: true, status: "pending", createdAt: new Date().toISOString() };
    setMessages((list) => [...list, local]);
    setText("");
    deliver(local);
  }

  async function attach() {
    const picked = await pickAttachment();
    if (!picked) return;
    if (picked.error) return toast(t(picked.error), "danger");
    setSendingFile(true);
    try {
      const saved = await chatApi.sendFile(thread.id, picked.file);
      setMessages((list) => [...list, { ...saved, mine: true }]);
    } catch (e) {
      toast(e.message, "danger");
    } finally {
      setSendingFile(false);
    }
  }

  // Inverted list: newest at the bottom, keyboard-friendly, no manual scrolling.
  const data = [...messages].reverse();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: color.bg }} edges={["top"]}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Image source={require("../assets/icon.png")} style={{ width: 28, height: 28 }} accessibilityIgnoresInvertColors />
        </View>
        <View style={{ flex: 1 }}>
          <T v="subheading">{t("chat.title")}</T>
          <T v="caption">{t("chat.subtitle")}</T>
        </View>
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {state === "loading" ? (
          <View style={{ padding: space.lg }}><SkeletonRows count={3} /></View>
        ) : state === "error" ? (
          <StateMessage icon="cloud-offline-outline" tone="danger" title={t("chat.error")} body={t("common.offline")} action={t("common.retry")} onAction={() => { setState("loading"); load(); }} />
        ) : (
          <FlatList
            ref={listRef}
            data={data}
            inverted
            keyExtractor={(m) => String(m.id)}
            contentContainerStyle={{ padding: space.lg }}
            renderItem={({ item, index }) => (
              <Bubble m={item} prev={data[index + 1]} onRetry={() => deliver(item)} t={t} />
            )}
            ListEmptyComponent={
              <View style={{ transform: [{ scaleY: -1 }] }}>
                <T v="bodySmall" style={{ textAlign: "center", color: color.textMuted, padding: space.xxl }}>{t("chat.empty")}</T>
              </View>
            }
          />
        )}

        <View style={styles.composer}>
          <Pressable onPress={attach} disabled={!thread || sendingFile} style={styles.roundBtn} accessibilityRole="button" accessibilityLabel={t("chat.attach")}>
            {sendingFile ? <ActivityIndicator color={color.primary} /> : <Ionicons name="attach" size={24} color={color.textMuted} />}
          </Pressable>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t("chat.placeholder")}
            placeholderTextColor={color.textFaint}
            style={styles.input}
            multiline
            maxLength={2000}
            accessibilityLabel={t("chat.placeholder")}
          />
          <Pressable
            onPress={send}
            disabled={!text.trim() || !thread}
            style={[styles.roundBtn, styles.sendBtn, (!text.trim() || !thread) && { backgroundColor: color.surfaceAlt }]}
            accessibilityRole="button"
            accessibilityLabel={t("chat.send")}
          >
            <Ionicons name="send" size={20} color={text.trim() ? color.onPrimary : color.textFaint} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function sameDay(a, b) {
  return a && b && new Date(a).toDateString() === new Date(b).toDateString();
}

function Bubble({ m, prev, onRetry, t }) {
  const mine = !!m.mine;
  const showDay = !prev || !sameDay(prev.createdAt, m.createdAt);
  const isToday = sameDay(m.createdAt, new Date());
  const showName = !mine && m.staffName && (!prev || prev.mine || prev.staffName !== m.staffName || showDay);
  const att = m.attachment;

  if (m.system || m.senderRole === "system") {
    return <T v="caption" style={styles.system}>{m.body}</T>;
  }

  return (
    <View>
      {showDay ? <T v="caption" style={styles.day}>{isToday ? t("chat.today") : formatDate(m.createdAt)}</T> : null}
      {showName ? <T v="caption" style={styles.name}>{m.staffName}</T> : null}
      <Pressable
        onPress={m.status === "failed" ? onRetry : att ? () => Linking.openURL(att.url) : undefined}
        style={[styles.bubble, mine ? styles.mine : styles.theirs]}
        accessibilityRole={m.status === "failed" || att ? "button" : "text"}
      >
        {att ? (
          att.type?.startsWith("image/") ? (
            <Image source={{ uri: att.url }} style={styles.image} resizeMode="cover" accessibilityLabel={att.name} />
          ) : (
            <View style={styles.file}>
              <Ionicons name="document-outline" size={20} color={mine ? color.onPrimary : color.primary} />
              <T v="bodySmall" style={{ marginLeft: 6, color: mine ? color.onPrimary : color.primary, flexShrink: 1 }} numberOfLines={1}>{att.name}</T>
            </View>
          )
        ) : null}
        {m.body ? <T v="body" style={{ color: mine ? color.onPrimary : color.text }}>{m.body}</T> : null}
        <View style={styles.meta}>
          <T v="caption" style={{ color: mine ? "rgba(255,255,255,0.8)" : color.textFaint, fontSize: 11 }}>{formatTime(m.createdAt)}</T>
          {mine ? <Tick status={m.status} /> : null}
        </View>
      </Pressable>
      {m.status === "failed" ? <T v="caption" style={styles.failed}>{t("chat.failed")}</T> : null}
    </View>
  );
}

function Tick({ status }) {
  const icon = status === "pending" ? "time-outline" : status === "failed" ? "alert-circle" : status === "sent" ? "checkmark" : "checkmark-done";
  const tint = status === "read" ? "#B9E3A6" : "rgba(255,255,255,0.85)";
  return <Ionicons name={icon} size={14} color={tint} style={{ marginLeft: 4 }} />;
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    backgroundColor: color.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: color.border,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: color.primarySoft,
    alignItems: "center",
    justifyContent: "center",
    marginRight: space.md,
    overflow: "hidden",
  },
  bubble: { maxWidth: "82%", borderRadius: radius.lg, paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: 6, marginBottom: space.xs },
  mine: { alignSelf: "flex-end", backgroundColor: color.primary, borderBottomRightRadius: 4 },
  theirs: { alignSelf: "flex-start", backgroundColor: color.surface, borderBottomLeftRadius: 4, borderWidth: StyleSheet.hairlineWidth, borderColor: color.border },
  meta: { flexDirection: "row", alignItems: "center", alignSelf: "flex-end", marginTop: 2 },
  name: { marginTop: space.sm, marginBottom: 2, marginLeft: space.xs, color: color.primary, fontWeight: "600" },
  day: { alignSelf: "center", marginVertical: space.md, color: color.textFaint },
  system: { alignSelf: "center", textAlign: "center", marginVertical: space.sm, paddingHorizontal: space.xl },
  failed: { alignSelf: "flex-end", color: color.danger, marginBottom: space.sm },
  image: { width: 220, height: 160, borderRadius: radius.md, marginBottom: 4 },
  file: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  composer: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: space.sm,
    backgroundColor: color.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border,
  },
  roundBtn: { width: hit, height: hit, borderRadius: hit / 2, alignItems: "center", justifyContent: "center" },
  sendBtn: { backgroundColor: color.action, marginLeft: space.xs },
  input: {
    flex: 1,
    ...type.body,
    minHeight: hit,
    maxHeight: 120,
    paddingHorizontal: space.md,
    paddingTop: 12,
    paddingBottom: 12,
    backgroundColor: color.bg,
    borderRadius: radius.lg,
  },
});
