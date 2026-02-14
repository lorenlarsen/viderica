"use client";

import { useGame } from "@/lib/game/context";
import { useState, useRef, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  getMentorById,
  MENTOR_TEMPLATES,
  MENTOR_COLORS,
  MENTOR_ALIASES,
} from "@/lib/ai/mentors";
import type { InteractionContext } from "@/lib/ai/prompt-layers";

// --- Types ---

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  mentorId?: string;
}

interface ConversationSummary {
  id: string;
  title: string | null;
  mentorId: string | null;
  updatedAt: string;
  playerId?: string;
  playerName?: string;
}

// --- @-mention parsing ---

function parseMentions(input: string): {
  mentorIds: string[];
  cleanedText: string;
} {
  const mentionRegex = /@(\w+)/gi;
  const mentorIds: string[] = [];
  let cleaned = input;

  const matches = [...input.matchAll(mentionRegex)];
  for (const match of matches) {
    const alias = match[1].toLowerCase();
    const resolved = MENTOR_ALIASES[alias];
    if (resolved) {
      mentorIds.push(resolved);
      cleaned = cleaned.replace(match[0], "").trim();
    }
  }

  return { mentorIds, cleanedText: cleaned || input };
}

// --- Voice Playback ---

function VoiceButton({
  message,
  playingId,
  onPlay,
  onStop,
}: {
  message: ChatMessage;
  playingId: string | null;
  onPlay: (id: string) => void;
  onStop: () => void;
}) {
  const isPlaying = playingId === message.id;
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function handlePlay() {
    if (isPlaying) {
      audioRef.current?.pause();
      if (audioRef.current) audioRef.current.currentTime = 0;
      onStop();
      return;
    }

    if (!message.text || !message.mentorId) return;

    setIsLoadingAudio(true);
    onPlay(message.id);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: message.text,
          mentorId: message.mentorId,
        }),
      });

      if (!res.ok) throw new Error("TTS failed");

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onended = () => {
        onStop();
        URL.revokeObjectURL(url);
      };

      audio.onerror = () => {
        onStop();
        URL.revokeObjectURL(url);
      };

      await audio.play();
    } catch {
      onStop();
    } finally {
      setIsLoadingAudio(false);
    }
  }

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
    };
  }, []);

  return (
    <button
      onClick={handlePlay}
      disabled={isLoadingAudio && !isPlaying}
      className="ml-2 text-neutral-500 hover:text-neutral-300 transition-colors disabled:opacity-40"
      title={isPlaying ? "Stop" : "Listen"}
    >
      {isLoadingAudio && !isPlaying ? (
        <span className="inline-block w-4 h-4 border-2 border-neutral-500 border-t-transparent rounded-full animate-spin" />
      ) : isPlaying ? (
        <span className="text-sm">◼</span>
      ) : (
        <span className="text-sm">🔊</span>
      )}
    </button>
  );
}

// --- Conversation Sidebar ---

type ChatScope = "my" | "team";

function ConversationList({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  loading,
  scope,
  onScopeChange,
}: {
  conversations: ConversationSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  loading: boolean;
  scope: ChatScope;
  onScopeChange: (scope: ChatScope) => void;
}) {
  return (
    <div className="w-56 border-r border-neutral-800 bg-neutral-900/50 flex flex-col h-full">
      {/* Scope tabs */}
      <div className="flex border-b border-neutral-800">
        <button
          onClick={() => onScopeChange("my")}
          className={`flex-1 text-xs py-2 text-center transition-colors ${
            scope === "my"
              ? "text-neutral-100 border-b-2 border-indigo-500"
              : "text-neutral-500 hover:text-neutral-300"
          }`}
        >
          My Chats
        </button>
        <button
          onClick={() => onScopeChange("team")}
          className={`flex-1 text-xs py-2 text-center transition-colors ${
            scope === "team"
              ? "text-neutral-100 border-b-2 border-indigo-500"
              : "text-neutral-500 hover:text-neutral-300"
          }`}
        >
          Team Chats
        </button>
      </div>

      {scope === "my" && (
        <div className="p-3 border-b border-neutral-800">
          <Button
            onClick={onNewChat}
            variant="outline"
            className="w-full border-neutral-700 text-neutral-300 hover:bg-neutral-800 hover:text-white text-xs"
          >
            + New Chat
          </Button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        {loading && conversations.length === 0 && (
          <p className="text-xs text-neutral-600 p-3">Loading...</p>
        )}
        {conversations.map((c) => (
          <button
            key={c.id}
            onClick={() => onSelect(c.id)}
            className={`w-full text-left px-3 py-2.5 border-b border-neutral-800/50 transition-colors ${
              activeId === c.id
                ? "bg-neutral-800 text-neutral-100"
                : "text-neutral-400 hover:bg-neutral-800/30 hover:text-neutral-200"
            }`}
          >
            <div className="text-xs font-medium truncate">
              {c.title || "New conversation"}
            </div>
            <div className="text-[10px] text-neutral-600 mt-0.5">
              {scope === "team" && c.playerName && (
                <span className="text-neutral-500">{c.playerName} · </span>
              )}
              {c.mentorId && getMentorById(c.mentorId)?.name}
              {c.mentorId && " · "}
              {formatRelativeTime(c.updatedAt)}
            </div>
          </button>
        ))}
        {!loading && conversations.length === 0 && (
          <p className="text-xs text-neutral-600 p-3">
            {scope === "my" ? "No conversations yet. Start a new chat!" : "No team conversations yet."}
          </p>
        )}
      </div>
    </div>
  );
}

function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

// --- Main Component ---

export function GuideChamber() {
  const { state, session, setMentorId, getRecommendedQuests } = useGame();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingMentorId, setStreamingMentorId] = useState<string | null>(null);
  const [showMentorPicker, setShowMentorPicker] = useState(false);
  const [playingMessageId, setPlayingMessageId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Conversation persistence state
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [chatScope, setChatScope] = useState<ChatScope>("my");
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [readOnlyOwner, setReadOnlyOwner] = useState<string | null>(null);

  const primaryMentor = getMentorById(state.mentorId);
  const isAuthenticated = !!session;

  const loadConversationList = useCallback(async (scope: ChatScope = "my") => {
    setLoadingConversations(true);
    try {
      const url = scope === "team" ? "/api/conversations?scope=team" : "/api/conversations";
      const res = await fetch(url);
      if (res.ok) {
        const { conversations: list } = await res.json();
        setConversations(list);
      }
    } catch {
      // silently fail — conversations just won't load
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  // Load conversation list on mount and when scope changes
  useEffect(() => {
    if (!isAuthenticated) return;
    loadConversationList(chatScope);
  }, [isAuthenticated, chatScope, loadConversationList]);

  // Welcome message when no active conversation
  useEffect(() => {
    if (!activeConversationId && messages.length === 0) {
      const mentor = getMentorById(state.mentorId);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          text: getWelcomeMessage(state.company.name, mentor?.name ?? "Guide"),
          mentorId: state.mentorId,
        },
      ]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConversationId]);

  // Auto-scroll
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  async function loadConversation(id: string) {
    try {
      const scopeParam = chatScope === "team" ? "?scope=team" : "";
      const res = await fetch(`/api/conversations/${id}${scopeParam}`);
      if (!res.ok) return;

      const { conversation } = await res.json();
      const dbMessages = conversation.messages as Array<{
        role: "user" | "assistant";
        content: string;
        timestamp: string;
        mentorId?: string;
      }>;

      // Convert DB messages to ChatMessage format
      const chatMessages: ChatMessage[] = dbMessages.map((m, i) => ({
        id: `db-${id}-${i}`,
        role: m.role,
        text: m.content,
        mentorId: m.mentorId,
      }));

      // Determine if this is someone else's conversation (read-only)
      const isOwnConversation = conversation.playerId === session?.playerId;
      setIsReadOnly(!isOwnConversation);

      // Find the owner name from the team conversation list
      if (!isOwnConversation) {
        const match = conversations.find((c) => c.id === id);
        setReadOnlyOwner(match?.playerName ?? null);
      } else {
        setReadOnlyOwner(null);
      }

      setActiveConversationId(id);
      setMessages(chatMessages);
    } catch {
      // silently fail
    }
  }

  function handleNewChat() {
    setActiveConversationId(null);
    setIsReadOnly(false);
    setReadOnlyOwner(null);
    setChatScope("my");
    const mentor = getMentorById(state.mentorId);
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        text: getWelcomeMessage(state.company.name, mentor?.name ?? "Guide"),
        mentorId: state.mentorId,
      },
    ]);
  }

  function handleScopeChange(scope: ChatScope) {
    setChatScope(scope);
    // Reset active conversation when switching scope
    setActiveConversationId(null);
    setIsReadOnly(false);
    setReadOnlyOwner(null);
    if (scope === "my") {
      const mentor = getMentorById(state.mentorId);
      setMessages([
        {
          id: "welcome",
          role: "assistant",
          text: getWelcomeMessage(state.company.name, mentor?.name ?? "Guide"),
          mentorId: state.mentorId,
        },
      ]);
    } else {
      setMessages([]);
    }
  }

  /** Save messages to DB (create or append) */
  async function saveMessages(
    userMsg: ChatMessage,
    assistantMsgs: ChatMessage[]
  ) {
    if (!isAuthenticated) return;

    const toSave = [
      {
        role: userMsg.role as "user",
        content: userMsg.text,
        timestamp: new Date().toISOString(),
      },
      ...assistantMsgs.map((m) => ({
        role: m.role as "assistant",
        content: m.text,
        timestamp: new Date().toISOString(),
        mentorId: m.mentorId,
      })),
    ];

    try {
      if (activeConversationId) {
        // Append to existing
        await fetch(`/api/conversations/${activeConversationId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: toSave }),
        });
      } else {
        // Create new conversation
        const res = await fetch("/api/conversations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mentorId: state.mentorId,
            contextType: "guide_chamber",
            messages: toSave,
          }),
        });
        if (res.ok) {
          const { conversation } = await res.json();
          setActiveConversationId(conversation.id);
        }
      }
      // Refresh the list
      loadConversationList(chatScope);
    } catch {
      // silently fail — messages are still in local state
    }
  }

  const buildInteractionContext = useCallback((): InteractionContext => {
    const recommended = getRecommendedQuests();
    return {
      location: "guide_chamber",
      activeQuest: state.activeQuest
        ? {
            name: state.activeQuest.name,
            goal: state.activeQuest.goal,
            status: state.activeQuest.status,
            obstacles: state.activeQuest.obstacles,
            decisionPoints: state.activeQuest.decisionPoints,
          }
        : null,
      playerName: state.player.name,
      playerRole: state.player.role,
      playerDomain: state.player.domain,
      recommendedQuestNames: recommended.map((sq) => sq.template.name),
    };
  }, [state.activeQuest, state.player, getRecommendedQuests]);

  async function callMentor(
    mentorId: string,
    conversationHistory: ChatMessage[],
    signal: AbortSignal
  ): Promise<ChatMessage> {
    const apiMessages = conversationHistory.map((m) => ({
      id: m.id,
      role: m.role,
      parts: [{ type: "text" as const, text: m.text }],
    }));

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: apiMessages,
        companyContext: state.company,
        interactionContext: buildInteractionContext(),
        mentorId,
      }),
      signal,
    });

    if (!res.ok) throw new Error(`Chat API error: ${res.status}`);
    if (!res.body) throw new Error("No response body");

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let fullText = "";
    const msgId = `msg-${Date.now()}-${mentorId}`;

    setMessages((prev) => [
      ...prev,
      { id: msgId, role: "assistant", text: "", mentorId },
    ]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      fullText += chunk;
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msgId ? { ...m, text: fullText } : m
        )
      );
    }

    return { id: msgId, role: "assistant", text: fullText, mentorId };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const rawInput = input.trim();
    setInput("");

    const { mentorIds, cleanedText } = parseMentions(rawInput);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: rawInput,
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const assistantResponses: ChatMessage[] = [];

    try {
      const isAll = mentorIds.includes("all");
      const targetMentors = isAll
        ? MENTOR_TEMPLATES.map((m) => m.id)
        : mentorIds.length > 0
          ? mentorIds.filter((id) => id !== "all")
          : [state.mentorId];

      const historyForApi: ChatMessage[] = [
        ...messages.filter((m) => m.id !== "welcome"),
        { ...userMsg, text: cleanedText },
      ];

      const roundtableResponses: ChatMessage[] = [];

      for (const mentorId of targetMentors) {
        if (controller.signal.aborted) break;
        setStreamingMentorId(mentorId);

        const contextForThisMentor = isAll && roundtableResponses.length > 0
          ? [...historyForApi, ...roundtableResponses]
          : historyForApi;

        const responseMsg = await callMentor(mentorId, contextForThisMentor, controller.signal);
        assistantResponses.push(responseMsg);

        if (isAll) {
          const mentorName = getMentorLabel(mentorId);
          roundtableResponses.push({
            ...responseMsg,
            text: `[${mentorName}]: ${responseMsg.text}`,
          });
        }
      }

      // Save to DB after all responses are complete
      await saveMessages(userMsg, assistantResponses);
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${Date.now()}`,
            role: "assistant",
            text: `Error: ${(err as Error).message}. Please try again.`,
            mentorId: state.mentorId,
          },
        ]);
      }
    } finally {
      setIsLoading(false);
      setStreamingMentorId(null);
      abortRef.current = null;
    }
  }

  function getMentorLabel(mentorId: string): string {
    return getMentorById(mentorId)?.name ?? "Guide";
  }

  function getMentorColor(mentorId: string) {
    return MENTOR_COLORS[mentorId] ?? MENTOR_COLORS.neutral;
  }

  return (
    <div className="h-full flex">
      {/* Conversation Sidebar */}
      {isAuthenticated && (
        <ConversationList
          conversations={conversations}
          activeId={activeConversationId}
          onSelect={loadConversation}
          onNewChat={handleNewChat}
          loading={loadingConversations}
          scope={chatScope}
          onScopeChange={handleScopeChange}
        />
      )}

      {/* Chat Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Header */}
        <header className="border-b border-neutral-800 bg-neutral-900/50 px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold">Guide Chamber</h2>

            <div className="relative">
              <button
                onClick={() => setShowMentorPicker(!showMentorPicker)}
                className="flex items-center gap-1.5"
              >
                <Badge
                  variant="outline"
                  className={`${getMentorColor(state.mentorId).border} ${getMentorColor(state.mentorId).text} cursor-pointer hover:opacity-80`}
                >
                  {primaryMentor?.name ?? "Guide"} ▾
                </Badge>
              </button>

              {showMentorPicker && (
                <div className="absolute top-full left-0 mt-1 z-50 bg-neutral-900 border border-neutral-700 rounded-lg shadow-xl py-1 min-w-[240px]">
                  {MENTOR_TEMPLATES.map((m) => {
                    const colors = getMentorColor(m.id);
                    const isActive = m.id === state.mentorId;
                    return (
                      <button
                        key={m.id}
                        onClick={() => {
                          setMentorId(m.id);
                          setShowMentorPicker(false);
                        }}
                        className={`w-full text-left px-3 py-2 hover:bg-neutral-800 flex items-center gap-2 ${
                          isActive ? "bg-neutral-800/60" : ""
                        }`}
                      >
                        <span className={`text-sm font-medium ${colors.text}`}>
                          {m.name}
                        </span>
                        <span className="text-xs text-neutral-500 truncate">
                          {m.areasOfExpertise.slice(0, 2).join(", ")}
                        </span>
                        {isActive && (
                          <span className="ml-auto text-xs text-neutral-400">✓</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            {state.activeQuest && (
              <span className="text-sm text-neutral-500">
                Active quest: {state.activeQuest.name}
              </span>
            )}
          </div>
        </header>

        {/* Chat Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-4" ref={scrollRef}>
          <div className="max-w-3xl mx-auto space-y-4">
            {messages.map((message) => {
              const isUser = message.role === "user";
              const mentorColor = message.mentorId
                ? getMentorColor(message.mentorId)
                : null;
              const hasText = message.text.length > 0;

              return (
                <div
                  key={message.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-4 py-3 ${
                      isUser
                        ? "bg-indigo-900/60 text-indigo-100"
                        : `bg-neutral-800 text-neutral-200 border-l-2 ${mentorColor?.border ?? "border-neutral-700"}`
                    }`}
                  >
                    {!isUser && message.mentorId && (
                      <div className={`text-xs font-semibold mb-1 flex items-center gap-1 ${mentorColor?.text ?? "text-neutral-400"}`}>
                        {getMentorLabel(message.mentorId)}
                        {hasText && (
                          <VoiceButton
                            message={message}
                            playingId={playingMessageId}
                            onPlay={setPlayingMessageId}
                            onStop={() => setPlayingMessageId(null)}
                          />
                        )}
                      </div>
                    )}
                    <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {message.text || (
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce" />
                          <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce [animation-delay:0.1s]" />
                          <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {isLoading && streamingMentorId && !messages.some(
              (m) => m.mentorId === streamingMentorId && m.text === ""
            ) && (
              <div className="flex justify-start">
                <div className={`bg-neutral-800 rounded-lg px-4 py-3 border-l-2 ${getMentorColor(streamingMentorId).border}`}>
                  <div className={`text-xs font-semibold mb-1 ${getMentorColor(streamingMentorId).text}`}>
                    {getMentorLabel(streamingMentorId)}
                  </div>
                  <div className="flex gap-1">
                    <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce" />
                    <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce [animation-delay:0.1s]" />
                    <span className="w-2 h-2 bg-neutral-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Context Hint */}
        {state.activeQuest && (
          <div className="border-t border-neutral-800 bg-neutral-900/30 px-6 py-2">
            <div className="max-w-3xl mx-auto flex items-center gap-4 text-xs text-neutral-500">
              <span>Quest: {state.activeQuest.name}</span>
              {state.activeQuest.obstacles.filter((o) => o.status === "active").length > 0 && (
                <span className="text-red-400">
                  {state.activeQuest.obstacles.filter((o) => o.status === "active").length} active obstacle(s)
                </span>
              )}
              {state.activeQuest.decisionPoints.filter((d) => d.status === "pending").length > 0 && (
                <span className="text-amber-400">
                  {state.activeQuest.decisionPoints.filter((d) => d.status === "pending").length} decision(s) pending
                </span>
              )}
            </div>
          </div>
        )}

        {/* Input (hidden when viewing someone else's conversation) */}
        {isReadOnly ? (
          <div className="border-t border-neutral-800 bg-neutral-900/50 px-6 py-3">
            <div className="max-w-3xl mx-auto text-center text-sm text-neutral-500">
              Viewing {readOnlyOwner ? `${readOnlyOwner}'s` : "a team"} conversation (read-only)
            </div>
          </div>
        ) : (
          <div className="border-t border-neutral-800 bg-neutral-900/50 px-6 py-4">
            <div className="max-w-3xl mx-auto">
              <div className="text-xs text-neutral-600 mb-2">
                Use <span className="text-neutral-400">@Graham</span>, <span className="text-neutral-400">@Bezos</span>, <span className="text-neutral-400">@Jobs</span>, <span className="text-neutral-400">@Horowitz</span>, <span className="text-neutral-400">@Collison</span> to ask a specific mentor · <span className="text-neutral-400">@all</span> for the whole table
              </div>
              <form onSubmit={handleSubmit} className="flex gap-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={`Talk to ${primaryMentor?.name ?? "your guide"}...`}
                  className="flex-1 bg-neutral-800 border border-neutral-700 rounded-lg px-4 py-2.5 text-sm text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:ring-1 focus:ring-indigo-600"
                />
                <Button
                  type="submit"
                  disabled={isLoading || !input.trim()}
                  className="bg-indigo-700 hover:bg-indigo-600 text-white px-6"
                >
                  Send
                </Button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function getWelcomeMessage(companyName: string, mentorName: string): string {
  return `Welcome to the Guide Chamber, ${companyName}.

I'm ${mentorName}, your primary advisor — but you have a full table of mentors at your disposal.

Use @Graham, @Bezos, @Jobs, @Horowitz, or @Collison to direct a question to a specific mentor. Use @all to hear from everyone.

I can see your company data, your current quest, and the obstacles ahead. What's on your mind?`;
}
