export type ConversationReplyBlockCode =
  | "SELLER_MESSAGE_ACCESS_REQUIRED"
  | "BUYER_MESSAGE_ACCESS_REQUIRED"
  | "BUYER_EMAIL_REQUIRED";

const REPLY_BLOCK_MESSAGES: Record<ConversationReplyBlockCode, string> = {
  SELLER_MESSAGE_ACCESS_REQUIRED:
    "Messaging is locked because your seller package does not include active messaging access.",
  BUYER_MESSAGE_ACCESS_REQUIRED:
    "Messaging is locked because your buyer package does not include supplier messaging.",
  BUYER_EMAIL_REQUIRED:
    "This is a guest inquiry with no linked account or email address. The buyer name was entered on the request form; it does not confirm registration. Please contact the buyer by phone.",
};

export function getConversationReplyBlockMessage(code: string | null): string {
  if (code && code in REPLY_BLOCK_MESSAGES) {
    return REPLY_BLOCK_MESSAGES[code as ConversationReplyBlockCode];
  }

  return "Messaging is unavailable for this conversation.";
}
