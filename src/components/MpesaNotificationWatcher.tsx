import { useEffect, useRef, useState } from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { api } from "@/lib/api";
import { c } from "@/theme";
import { notifyLocal, requestNotificationPermission } from "@/lib/notifications";

type MpesaNotif = {
  id: number;
  mpesa_id: string | null;
  notification_type: "received" | "sent";
  message: string;
  is_read: boolean;
  created_at: string;
  transaction_type: string | null;
  caller_id?: string;
};

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&/g, "&")
    .replace(/\\s+/g, " ")
    .trim();
}

/** Polls /api/notifications/ (same as PWA) and shows in-app popup + local notification. */
export function MpesaNotificationWatcher() {
  const seen = useRef<Set<number>>(new Set());
  const initialized = useRef(false);
  const [current, setCurrent] = useState<MpesaNotif | null>(null);

  useEffect(() => {
    let alive = true;
    requestNotificationPermission().catch(() => {});

    const show = (n: MpesaNotif) => {
      setCurrent(n);
      const plain = stripHtml(n.message);
      notifyLocal(n.caller_id || "MPESA", plain.slice(0, 200));
    };

    const fetchOnce = async () => {
      try {
        const data = await api.get<MpesaNotif[] | { results?: MpesaNotif[] }>("/api/notifications/");
        const list = Array.isArray(data) ? data : data?.results ?? [];
        if (!alive) return;

        if (!initialized.current) {
          // On first load, pop the newest unread so the user sees it even if it arrived before open
          const unread = list.filter((n) => !n.is_read);
          list.forEach((n) => seen.current.add(n.id));
          initialized.current = true;
          if (unread.length) show(unread[0]);
          return;
        }

        for (const n of list) {
          if (!seen.current.has(n.id)) {
            seen.current.add(n.id);
            show(n);
            break;
          }
        }
      } catch {
        // silent – endpoint may be under a different prefix on some setups
      }
    };

    fetchOnce();
    const id = setInterval(fetchOnce, 5000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  if (!current) return null;

  const plain = stripHtml(current.message);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => setCurrent(null)}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.65)", justifyContent: "center", padding: 20 }}>
        <View style={{ backgroundColor: c.card, borderRadius: 24, padding: 22, borderWidth: 1, borderColor: c.border }}>
          <Text style={{ color: c.text, fontSize: 18, fontWeight: "800", marginBottom: 6 }}>
            {current.caller_id || "MPESA"} · {current.notification_type === "received" ? "Received" : "Sent"}
          </Text>
          <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20, marginBottom: 12 }}>{plain}</Text>
          {current.mpesa_id ? (
            <Text style={{ color: c.emeraldLight, fontSize: 13, fontWeight: "700", marginBottom: 16 }}>
              M-PESA ID: {current.mpesa_id}
            </Text>
          ) : null}
          <Pressable
            onPress={() => setCurrent(null)}
            style={{ backgroundColor: "#9333EA", borderRadius: 12, paddingVertical: 14, alignItems: "center" }}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>Okay</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
