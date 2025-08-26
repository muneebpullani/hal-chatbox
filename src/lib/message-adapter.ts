import type { ChatMessage } from '@/types/notification';
import type { Message, MessageStatus, MessageTimestamps } from '@/types/message';
import type { UserMessage } from '@/types/api';

/**
 * Converts a ChatMessage (Firebase format) to Message (new format)
 * Firebase only handles response messages (AI, human-agent, notifications)
 */
export function convertChatMessageToMessage(chatMessage: ChatMessage): Message {
  const timestamps: MessageTimestamps = {
    sentAt: chatMessage.timestamp,
    receivedAt: chatMessage.timestamp, // For now, assume received at same time
  };

  // Determine status based on message type
  // Firebase only handles response messages, not user messages
  let status: MessageStatus = 'delivered';
  if (chatMessage.type === 'ai' || chatMessage.type === 'human-agent') {
    status = 'delivered'; // Response messages start as delivered
  } else if (chatMessage.type === 'notification' || chatMessage.type === 'system' || chatMessage.type === 'workflow') {
    status = 'delivered'; // Notifications and system/workflow messages are delivered
  }

  const message: Message = {
    id: chatMessage.id,
    text: chatMessage.text,
    sender: chatMessage.sender,
    userId: chatMessage.userId,
    type: chatMessage.type,
    status,
    timestamps,
    notificationData: chatMessage.notificationData,
    systemData: chatMessage.systemData,
    workflowData: chatMessage.workflowData,
  };

  return message;
}

/**
 * Updates message status based on API response or Firebase receipt
 */
export function updateMessageStatus(message: Message, newStatus: MessageStatus): Message {
  return {
    ...message,
    status: newStatus,
    timestamps: {
      ...message.timestamps,
      receivedAt: newStatus === 'sent' ? new Date() : message.timestamps.receivedAt,
      deliveredAt: newStatus === 'delivered' ? new Date() : message.timestamps.deliveredAt,
      readAt: newStatus === 'read' ? new Date() : message.timestamps.readAt,
    }
  };
}

/**
 * Converts a Message (new format) to ChatMessage (Firebase format)
 */
export function convertMessageToChatMessage(message: Message): ChatMessage {
  const chatMessage: ChatMessage = {
    id: message.id,
    text: message.text,
    sender: message.sender,
    timestamp: message.timestamps.sentAt,
    userId: message.userId,
    type: message.type,
    notificationData: message.notificationData,
    systemData: message.systemData,
    workflowData: message.workflowData,
  };

  return chatMessage;
}

/**
 * Converts an array of ChatMessages to Messages
 */
export function convertChatMessagesToMessages(chatMessages: ChatMessage[]): Message[] {
  return chatMessages.map(convertChatMessageToMessage);
}

/**
 * Converts an array of Messages to ChatMessages
 */
export function convertMessagesToChatMessages(messages: Message[]): ChatMessage[] {
  return messages.map(convertMessageToChatMessage);
}

/**
 * Converts an API UserMessage to internal Message format
 */
export function convertApiMessageToMessage(apiMessage: UserMessage): Message {
  // Convert timestamp from Unix timestamp to Date
  const sentAt = new Date(apiMessage.timestamp.sent * 1000);
  
  // Determine message type based on sender source
  let messageType: 'user' | 'ai' | 'human-agent' | 'notification' | 'system' | 'workflow' = 'user';
  if (apiMessage.sender.source === 'ai_agent') {
    messageType = 'ai';
  } else if (apiMessage.sender.source === 'human_agent') {
    messageType = 'human-agent';
  } else if (apiMessage.sender.source === 'notification') {
    messageType = 'notification';
  } else if (apiMessage.sender.source === 'system') {
    messageType = 'system';
  } else if (apiMessage.sender.source === 'workflow') {
    messageType = 'workflow';
  }

  // Determine status based on timestamp data
  let status: MessageStatus = 'sent';
  if (apiMessage.timestamp.delivered) {
    status = 'delivered';
  }
  if (apiMessage.timestamp.read) {
    status = 'read';
  }

  const timestamps: MessageTimestamps = {
    sentAt,
    receivedAt: apiMessage.timestamp.delivered ? sentAt : undefined,
    deliveredAt: apiMessage.timestamp.delivered ? sentAt : undefined,
    readAt: apiMessage.timestamp.read ? sentAt : undefined,
  };

  const message: Message = {
    id: apiMessage.message_id,
    text: apiMessage.content,
    sender: apiMessage.sender.name,
    userId: apiMessage.sender.id,
    type: messageType,
    status,
    timestamps,
    notificationData: undefined, // Not available in this API response
  };

  return message;
}

/**
 * Converts an array of API UserMessages to Messages
 */
export function convertApiMessagesToMessages(apiMessages: UserMessage[]): Message[] {
  return apiMessages.map(convertApiMessageToMessage);
} 