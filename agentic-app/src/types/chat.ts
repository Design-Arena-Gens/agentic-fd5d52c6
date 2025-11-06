export type ChatMessage = {
  id: string;
  alias: string;
  content: string;
  createdAt: string;
};

export type ChatEvent =
  | { type: "history"; messages: ChatMessage[] }
  | { type: "message"; message: ChatMessage };
