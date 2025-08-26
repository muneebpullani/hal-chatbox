import { toast } from 'sonner';
import type { NotificationData, FCMPayload } from '@/types/notification';

export class NotificationService {
  // Send a notification to a specific user
  static async sendNotificationToUser(userId: string, notification: NotificationData) {
    try {
      // Store notification locally
      const notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
      notifications.push({
        userId,
        title: notification.title,
        body: notification.body,
        data: notification.data || {},
        messageId: notification.messageId,
        timestamp: new Date().toISOString(),
        read: false
      });
      localStorage.setItem('notifications', JSON.stringify(notifications));

      console.log('Notification stored for user:', userId);
    } catch (error) {
      console.error('Error sending notification:', error);
    }
  }

  // Send a notification to all users
  static async sendNotificationToAll(notification: NotificationData) {
    try {
      const notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
      notifications.push({
        title: notification.title,
        body: notification.body,
        data: notification.data || {},
        messageId: notification.messageId,
        timestamp: new Date().toISOString(),
        read: false,
        global: true
      });
      localStorage.setItem('notifications', JSON.stringify(notifications));
    } catch (error) {
      console.error('Error sending global notification:', error);
    }
  }

  // Handle incoming FCM notification
  static async handleFCMNotification(payload: FCMPayload) {
    const notification = payload.notification;
    const data = payload.data;
    
    if (notification) {
      const notificationData: NotificationData = {
        title: notification.title,
        body: notification.body,
        data: data,
        messageId: payload.messageId
      };

      // Show toast notification for foreground messages
      toast(notificationData.title, {
        description: notificationData.body,
        action: {
          label: 'View',
          onClick: () => {
            // Scroll to the message or open message details
            console.log('Navigate to notification:', payload.messageId);
          }
        }
      });

      return notificationData;
    }
    
    return null;
  }

  // Handle incoming message notification
  static async handleMessageNotification(messageId: string, sender: string, messageText: string) {
    const notification: NotificationData = {
      title: `New message from ${sender}`,
      body: messageText.length > 50 ? `${messageText.substring(0, 50)}...` : messageText,
      data: {
        type: 'message',
        messageId,
        sender
      },
      messageId
    };

    // Show toast notification for foreground messages
    toast(notification.title, {
      description: notification.body,
      action: {
        label: 'View',
        onClick: () => {
          // Scroll to the message or open message details
          console.log('Navigate to message:', messageId);
        }
      }
    });

    return notification;
  }

  // Get unread notifications for a user
  static async getUnreadNotifications(userId: string) {
    try {
      const notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
      return notifications.filter((notification: any) => 
        notification.userId === userId && !notification.read
      );
    } catch (error) {
      console.error('Error getting unread notifications:', error);
      return [];
    }
  }

  // Mark notification as read
  static async markNotificationAsRead(notificationId: string) {
    try {
      // In a real app, you would update the document in Firestore
      console.log('Marking notification as read:', notificationId);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }
} 