import { useEffect, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, Text, TextInput, View, ActivityIndicator, Alert } from "react-native";
import { Headset, Send, Phone } from "lucide-react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Backdrop } from "@/components/ui";
import { secureStorage } from "@/lib/secureStorage";
import { env } from "@/config/env";
import { api } from "@/lib/api";
import { c } from "@/theme";

type ChatMsg = {
  id: number | string;
  content: string;
  sent_at: string;
  is_me: boolean;
  is_system?: boolean;
  sender?: { username: string; is_staff: boolean };
  agent?: { id: number; name: string; image?: string | null } | null;
};

type BlockInfo = {
  type: string;
  title: string;
  message: string;
  can_request_review?: boolean;
};

function wsUrl(token: string) {
  const base = (env.apiBaseUrl || "http://localhost:8000").replace(/\/$/, "");
  const ws = base.startsWith("https") ? base.replace("https", "wss") : base.replace("http", "ws");
  return `${ws}/ws/chat/?token=${encodeURIComponent(token)}`;
}

export default function CustomerCare() {
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [text, setText] = useState("");
  const [connected, setConnected] = useState(false);
  const [typing, setTyping] = useState(false);
  const [blockInfo, setBlockInfo] = useState<BlockInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const wsRef = useRef<WebSocket | null>(null);
  const listRef = useRef<FlatList<ChatMsg>>(null);
  const reconnectRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    const connect = async () => {
      const token = await secureStorage.getAccess();
      if (!token || cancelled) return;

      const ws = new WebSocket(wsUrl(token));
      wsRef.current = ws;

      ws.onopen = () => {
        if (!cancelled) {
          setConnected(true);
          setLoading(false);
          setBlockInfo(null);
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === "chat_history") {
            setMessages(data.messages || []);
            setLoading(false);
          } else if (data.type === "new_message" || data.type === "chat_message") {
            const msg = data.message || data;
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 100);
          } else if (data.type === "typing") {
            setTyping(!!data.is_typing);
          } else if (data.type === "blocked") {
            setBlockInfo(data.block_info);
          }
        } catch {}
      };

      ws.onerror = () => setConnected(false);
      ws.onclose = (e) => {
        setConnected(false);
        if (!cancelled && e.code !== 4001 && e.code !== 4003) {
          reconnectRef.current = setTimeout(connect, 3000);
        }
      };
    };

    connect();

    return () => {
      cancelled = true;
      wsRef.current?.close();
      if (reconnectRef.current) clearTimeout(reconnectRef.current);
    };
  }, []);

  const send = () => {
    const content = text.trim();
    if (!content || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: "message", content }));
    setText("");
  };

  const initiateCall = async () => {
    try {
      const res = await api.post<{ call_id: number; message: string }>("/api/customercare/call/initiate/");
      Alert.alert("Calling", res.message || "Connecting you to the next available agent...");
    } catch (e: any) {
      Alert.alert("Call failed", e.message || "Could not start call");
    }
  };

  const requestReview = async () => {
    try {
      await api.post("/api/customercare/chat/review/");
      Alert.alert("Review requested", "We'll get back within 48 hours.");
    } catch (e: any) {
      Alert.alert("Error", e.message || "Could not request review");
    }
  };

  return (
    <Backdrop>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
        {/* Header */}
        <View style={{ padding: 16, paddingBottom: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ color: c.text, fontSize: 26, fontWeight: "800" }}>Support</Text>
            <Text style={{ color: connected ? "#10B981" : c.muted, fontSize: 12 }}>
              {connected ? "Connected" : loading ? "Connecting…" : "Reconnecting…"}
            </Text>
          </View>
          <Pressable onPress={initiateCall} style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#EC4899", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 }}>
            <Phone size={16} color="#fff" />
            <Text style={{ color: "#fff", fontWeight: "700" }}>Call</Text>
          </Pressable>
        </View>

        {/* Agent header */}
        <View style={{ marginHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.card, borderWidth: 1, borderColor: c.border }}>
          <LinearGradient colors={["#14B8A6", "#059669"]} style={{ width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" }}>
            <Headset size={20} color="#fff" />
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontWeight: "700" }}>TradeRiser Support</Text>
            <Text style={{ color: c.muted, fontSize: 12 }}>Real-time chat with our team</Text>
          </View>
        </View>

        {blockInfo ? (
          <View style={{ margin: 16, padding: 16, borderRadius: 16, backgroundColor: "rgba(244,63,94,0.1)", borderWidth: 1, borderColor: "#F43F5E", gap: 8 }}>
            <Text style={{ color: "#F43F5E", fontWeight: "800", fontSize: 16 }}>{blockInfo.title}</Text>
            <Text style={{ color: c.text }}>{blockInfo.message}</Text>
            {blockInfo.can_request_review && (
              <Pressable onPress={requestReview} style={{ alignSelf: "flex-start", backgroundColor: "#EC4899", paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, marginTop: 6 }}>
                <Text style={{ color: "#fff", fontWeight: "700" }}>Request Review</Text>
              </Pressable>
            )}
          </View>
        ) : (
          <>
            {loading && (
              <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
                <ActivityIndicator color={c.muted} />
                <Text style={{ color: c.muted, marginTop: 8 }}>Loading chat…</Text>
              </View>
            )}
            <FlatList
              ref={listRef}
              data={messages}
              keyExtractor={(m) => String(m.id)}
              contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 20 }}
              onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
              renderItem={({ item }) => {
                const mine = item.is_me;
                const name = item.agent?.name || item.sender?.username || (item.is_system ? "Support" : "You");
                return (
                  <View style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "80%" }}>
                    {!mine && <Text style={{ color: c.muted, fontSize: 11, marginBottom: 2 }}>{name}</Text>}
                    <View style={{
                      backgroundColor: mine ? "#EC4899" : c.cardAlt,
                      paddingHorizontal: 14,
                      paddingVertical: 10,
                      borderRadius: 16,
                      borderBottomRightRadius: mine ? 4 : 16,
                      borderBottomLeftRadius: mine ? 16 : 4,
                    }}>
                      <Text style={{ color: mine ? "#fff" : c.text }}>{item.content}</Text>
                    </View>
                    <Text style={{ color: c.muted, fontSize: 10, marginTop: 2, alignSelf: mine ? "flex-end" : "flex-start" }}>
                      {new Date(item.sent_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </Text>
                  </View>
                );
              }}
            />
            {typing && (
              <Text style={{ color: c.muted, fontSize: 12, paddingHorizontal: 16, paddingBottom: 4 }}>Support is typing…</Text>
            )}
          </>
        )}

        {/* Input */}
        {!blockInfo && (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: c.border }}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Type a message…"
              placeholderTextColor={c.muted}
              style={{ flex: 1, backgroundColor: c.bg, color: c.text, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: c.border }}
              onSubmitEditing={send}
            />
            <Pressable onPress={send} disabled={!text.trim() || !connected} style={{ opacity: text.trim() && connected ? 1 : 0.4 }}>
              <LinearGradient colors={["#EC4899", "#BE185D"]} style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" }}>
                <Send size={18} color="#fff" />
              </LinearGradient>
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </Backdrop>
  );
}
