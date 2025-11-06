"use client";

import {
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ChatMessage } from "@/types/chat";

type Status = "connecting" | "connected" | "disconnected";

const HISTORY_ENDPOINT = "/api/messages";
const STREAM_ENDPOINT = "/api/messages/stream";

function generateAlias() {
  const adjectives = [
    "Swift",
    "Bright",
    "Calm",
    "Brave",
    "Keen",
    "Mellow",
    "Nimble",
    "Quiet",
    "Sly",
    "Vivid",
  ];
  const animals = [
    "Fox",
    "Lynx",
    "Falcon",
    "Otter",
    "Panda",
    "Stingray",
    "Orca",
    "Hawk",
    "Badger",
    "Wolf",
  ];

  const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
  const animal = animals[Math.floor(Math.random() * animals.length)];
  const suffix = Math.floor(100 + Math.random() * 900);
  return `${adjective}${animal}${suffix}`;
}

const aliasStorageKey = "chat-anon-alias";

export function ChatRoom() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<Status>("connecting");
  const [alias, setAlias] = useState("");
  const eventSourceRef = useRef<EventSource | null>(null);
  const reconnectTimeoutRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToLatest = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    const storedAlias = localStorage.getItem(aliasStorageKey);
    if (storedAlias) {
      setAlias(storedAlias);
      return;
    }

    const generated = generateAlias();
    localStorage.setItem(aliasStorageKey, generated);
    setAlias(generated);
  }, []);

  useEffect(() => {
    scrollToLatest();
  }, [messages, scrollToLatest]);

  const fetchHistory = useCallback(async () => {
    try {
      const response = await fetch(HISTORY_ENDPOINT, {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("Failed to load history");
      }
      const data = (await response.json()) as { messages?: ChatMessage[] };
      setMessages(data.messages ?? []);
    } catch (error) {
      console.error("Failed to load history", error);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const setupStream = useCallback(() => {
    eventSourceRef.current?.close();

    const source = new EventSource(STREAM_ENDPOINT);
    eventSourceRef.current = source;
    setStatus("connecting");

    source.addEventListener("open", () => setStatus("connected"));

    source.addEventListener("history", (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as ChatMessage[];
        setMessages(parsed);
      } catch (error) {
        console.error("Failed to parse history event", error);
      }
    });

    source.addEventListener("message", (event) => {
      try {
        const parsed = JSON.parse((event as MessageEvent).data) as ChatMessage;
        setMessages((prev) => {
          const next = [...prev, parsed];
          return next.slice(-200);
        });
      } catch (error) {
        console.error("Failed to parse message event", error);
      }
    });

    const scheduleReconnect = () => {
      if (reconnectTimeoutRef.current) {
        return;
      }
      reconnectTimeoutRef.current = setTimeout(() => {
        reconnectTimeoutRef.current = null;
        setupStream();
      }, 4000);
    };

    source.addEventListener("error", () => {
      setStatus("disconnected");
      source.close();
      scheduleReconnect();
    });
  }, []);

  useEffect(() => {
    setupStream();
    return () => {
      eventSourceRef.current?.close();
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [setupStream]);

  const sendMessage = useCallback(
    async (event?: FormEvent<HTMLFormElement>) => {
      event?.preventDefault();
      const trimmed = input.trim();
      if (!trimmed) return;

      try {
        const response = await fetch(HISTORY_ENDPOINT, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: trimmed, alias }),
        });

        if (!response.ok) {
          throw new Error("Failed to send message");
        }

        setInput("");
      } catch (error) {
        console.error(error);
      }
    },
    [alias, input],
  );

  const statusLabel = useMemo(() => {
    if (status === "connected") return "Live";
    if (status === "connecting") return "Connecting…";
    return "Reconnecting…";
  }, [status]);

  return (
    <div className="flex h-full w-full flex-col rounded-lg border border-zinc-200 bg-white shadow-lg ring-1 ring-zinc-950/[0.05] dark:border-zinc-800 dark:bg-zinc-950 dark:ring-white/10">
      <header className="flex items-center justify-between border-b border-zinc-200 px-6 py-4 dark:border-zinc-800">
        <div>
          <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-100">
            Anonymous Commons
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            You are chatting as{" "}
            <span className="font-medium text-zinc-900 dark:text-zinc-200">
              {alias || "…"}
            </span>
            .
          </p>
        </div>
        <span
          className={`flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${
            status === "connected"
              ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"
              : "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              status === "connected" ? "bg-emerald-500" : "bg-amber-500"
            }`}
          />
          {statusLabel}
        </span>
      </header>

      <div className="flex-1 overflow-y-auto bg-zinc-50 px-4 py-6 dark:bg-zinc-900/80">
        <ul className="space-y-4">
          {messages.map((message) => (
            <li
              key={message.id}
              className="flex flex-col gap-1 rounded-lg bg-white px-4 py-3 shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800"
            >
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-zinc-900 dark:text-zinc-200">
                  {message.alias}
                </span>
                <time
                  className="text-xs text-zinc-500 dark:text-zinc-400"
                  dateTime={message.createdAt}
                >
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                {message.content}
              </p>
            </li>
          ))}
        </ul>
        <div ref={messagesEndRef} />
      </div>

      <form
        onSubmit={sendMessage}
        className="border-t border-zinc-200 px-4 py-4 dark:border-zinc-800"
      >
        <div className="flex items-end gap-3">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Share something with everyone…"
            maxLength={500}
            rows={2}
            className="w-full resize-none rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm text-zinc-900 shadow-sm transition focus:border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-200 dark:focus:ring-indigo-400"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:bg-zinc-400 disabled:text-zinc-700 disabled:opacity-80 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:disabled:bg-zinc-700 dark:disabled:text-zinc-400"
          >
            Send
          </button>
        </div>
      </form>
    </div>
  );
}
