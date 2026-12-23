export const MAX_MESSAGE_LENGTH = 500;
const HISTORY_LIMIT = 100;
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

export type ChatMessage = {
  id: string;
  username: string;
  body: string;
  sentAt: string;
};

export type DisplayMessage = ChatMessage & { own: boolean };

export function isGuest(value: unknown): value is string {
  return typeof value === "string" && /^Guest[1-9]\d{3}$/.test(value);
}

export function parseMessage(value: unknown): ChatMessage | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const { id, username, body, sentAt } = value as Record<string, unknown>;
  if (
    typeof id !== "string" || !UUID.test(id) ||
    !isGuest(username) ||
    typeof body !== "string" || body.length > MAX_MESSAGE_LENGTH || !body.trim() ||
    typeof sentAt !== "string" || sentAt.length !== 24 ||
    !Number.isFinite(Date.parse(sentAt)) || new Date(sentAt).toISOString() !== sentAt
  ) return null;

  // Never copy sender-supplied display flags or arbitrary fields into state.
  return { id, username, body: body.trim(), sentAt };
}

export function appendMessage(
  history: DisplayMessage[],
  message: ChatMessage,
  own = false,
): DisplayMessage[] {
  if (history.some((item) => item.id === message.id)) return history;
  return [...history.slice(1 - HISTORY_LIMIT), { ...message, own }];
}
