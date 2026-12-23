"use client";

import { useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase/client";

import {
  appendMessage, isGuest, MAX_MESSAGE_LENGTH, parseMessage,
  type ChatMessage, type DisplayMessage,
} from "@/lib/chat";

const ROOM_NAME = "chat-room:lobby";
const USERNAME_STORAGE_KEY = "chat-room:username";

function randomUsername() {
  return `Guest${Math.floor(1000 + Math.random() * 9000)}`;
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ChatRoom() {
  const [username, setUsername] = useState("");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");
  const nextSend = useRef(0);
  const [onlineCount, setOnlineCount] = useState(1);
  const [status, setStatus] = useState<"connecting" | "connected" | "error">(
    "connecting"
  );

  const channelRef = useRef<RealtimeChannel | null>(null);
  const presenceKeyRef = useRef<string>("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Pick (or restore) a display name once on mount.
  useEffect(() => {
    if (!supabase) return;
    let name = randomUsername();
    try {
      const stored = window.localStorage.getItem(USERNAME_STORAGE_KEY);
      if (isGuest(stored)) name = stored;
      else window.localStorage.setItem(USERNAME_STORAGE_KEY, name);
    } catch {
      // Storage may be disabled. Keep the guest name in memory.
    }
    // localStorage isn't available during SSR, so this has to run post-mount —
    // rendering it straight from state would mismatch the server-rendered HTML.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUsername(name);
    presenceKeyRef.current = crypto.randomUUID();
  }, []);

  // Open the realtime channel once we have a username.
  useEffect(() => {
    const client = supabase;
    if (!username || !client) return;
    let active = true;

    const channel = client.channel(ROOM_NAME, {
      config: {
        broadcast: { self: false, ack: true },
        presence: { key: presenceKeyRef.current },
      },
    });
    channelRef.current = channel;

    channel
      .on("broadcast", { event: "message" }, ({ payload }) => {
        const message = parseMessage(payload);
        if (active && message) setMessages((prev) => appendMessage(prev, message));
      })
      .on("presence", { event: "sync" }, () => {
        if (active) setOnlineCount(Object.keys(channel.presenceState()).length);
      })
      .subscribe((state) => {
        if (!active) return;
        if (state === "SUBSCRIBED") {
          setStatus("connected");
          // Presence is optional. A failed count must not block messaging.
          void channel.track({ username }).catch(() => {});
        } else {
          setStatus("error");
        }
      });

    return () => {
      active = false;
      void client.removeChannel(channel);
      channelRef.current = null;
    };
  }, [username]);

  // Keep the latest message in view.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function sendMessage(event: React.FormEvent) {
    event.preventDefault();
    const body = draft.trim();
    const channel = channelRef.current;
    if (!body || body.length > MAX_MESSAGE_LENGTH || !channel || sending || status !== "connected") return;
    // Local pacing prevents accidental repeats. Public clients can bypass it.
    const now = performance.now();
    if (now < nextSend.current) {
      setNotice("Please wait a second before sending again.");
      return;
    }
    nextSend.current = now + 1000;
    setNotice("");
    setSending(true);
    const message: ChatMessage = {
      id: crypto.randomUUID(),
      username,
      body,
      sentAt: new Date().toISOString(),
    };
    try {
      const result = await channel.send({ type: "broadcast", event: "message", payload: message });
      if (result !== "ok") throw new Error("Unconfirmed broadcast");
      setMessages((prev) => appendMessage(prev, message, true));
      setDraft("");
    } catch {
      setNotice("Delivery unconfirmed. Your draft is still here.");
    } finally {
      setSending(false);
    }
  }

  if (!supabase) {
    return <p role="status">Chat is temporarily unavailable. Please try again later.</p>;
  }

  return (
    <div className="flex h-[70vh] w-full flex-col overflow-hidden rounded-xl border border-foreground/10">
      <header className="flex items-center justify-between border-b border-foreground/10 px-4 py-3">
        <div>
          <h1 className="text-sm font-semibold">Lobby</h1>
          <p className="text-xs text-foreground/50">
            Public room · Unverified guest names · You are <span className="text-foreground/80">{username || "…"}</span>
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-foreground/50">
          <span
            className={`h-2 w-2 rounded-full ${
              status === "connected"
                ? "bg-green-500"
                : status === "error"
                  ? "bg-red-500"
                  : "bg-yellow-500"
            }`}
          />
          {status === "connected"
            ? `${onlineCount} online`
            : status === "error"
              ? "connection error"
              : "connecting…"}
        </div>
      </header>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="pt-8 text-center text-sm text-foreground/40">
            No messages yet — say hello.
          </p>
        )}
        {messages.map((message) => {
          const isOwn = message.own;
          return (
            <div
              key={message.id}
              className={`flex flex-col ${isOwn ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${
                  isOwn
                    ? "bg-foreground text-background"
                    : "bg-foreground/10 text-foreground"
                }`}
              >
                {!isOwn && (
                  <p className="mb-0.5 text-xs font-semibold text-foreground/60">
                    {message.username}
                  </p>
                )}
                <p className="whitespace-pre-wrap break-words">{message.body}</p>
              </div>
              <span className="mt-1 text-[10px] text-foreground/40">
                {formatTime(message.sentAt)}
              </span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {notice && <p role="status" className="px-4 text-sm">{notice}</p>}
      <form
        onSubmit={sendMessage}
        className="flex items-center gap-2 border-t border-foreground/10 p-3"
      >
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type a message…"
          aria-label="Message"
          maxLength={MAX_MESSAGE_LENGTH}
          disabled={sending || status !== "connected"}
          className="flex-1 rounded-md border border-foreground/15 bg-transparent px-3 py-2 text-sm outline-none placeholder:text-foreground/40 focus:border-foreground/40 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={sending || status !== "connected" || !draft.trim()}
          className="rounded-md bg-foreground px-4 py-2 text-sm font-medium text-background disabled:opacity-50"
        >
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
