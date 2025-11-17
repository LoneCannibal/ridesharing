import { databases, DATABASE_ID, COLLECTIONS, ID, Query } from './appwrite';
import { Message, CreateMessageInput } from '@/types/message';

export const messagesService = {
  // Send a message
  async sendMessage(
    senderId: string,
    senderName: string,
    messageInput: CreateMessageInput
  ): Promise<Message> {
    try {
      const message = await databases.createDocument(
        DATABASE_ID,
        COLLECTIONS.MESSAGES,
        ID.unique(),
        {
          tripId: messageInput.tripId,
          senderId,
          senderName,
          message: messageInput.message,
          timestamp: new Date().toISOString(),
        }
      );
      return message as Message;
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  },

  // Get all messages for a trip
  async getTripMessages(tripId: string): Promise<Message[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.MESSAGES,
        [
          Query.equal('tripId', tripId),
          Query.orderAsc('timestamp'),
          Query.limit(100), // Limit to last 100 messages
        ]
      );
      return response.documents as Message[];
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  },

  // Get unread message count for a trip (messages after user's last read)
  async getUnreadCount(tripId: string, lastReadTime: string): Promise<number> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        COLLECTIONS.MESSAGES,
        [
          Query.equal('tripId', tripId),
          Query.greaterThan('timestamp', lastReadTime),
        ]
      );
      return response.total;
    } catch (error) {
      console.error('Error fetching unread count:', error);
      return 0;
    }
  },

  // Delete a message (only by sender)
  async deleteMessage(messageId: string): Promise<void> {
    try {
      await databases.deleteDocument(
        DATABASE_ID,
        COLLECTIONS.MESSAGES,
        messageId
      );
    } catch (error) {
      console.error('Error deleting message:', error);
      throw error;
    }
  },
};
