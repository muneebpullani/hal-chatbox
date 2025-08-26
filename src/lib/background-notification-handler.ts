import type { FCMPayload } from '@/types/notification';

export class BackgroundNotificationHandler {
  // Check for and process background notifications
  static async processBackgroundNotifications(addNotificationMessage: (payload: FCMPayload) => void) {
    try {
      const notifications = await this.getStoredNotifications();
      
      if (notifications.length > 0) {
        console.log('Processing background notifications:', notifications.length);
        
        // Process each stored notification
        for (const notification of notifications) {
          addNotificationMessage(notification);
        }
        
        // Clear stored notifications
        await this.clearBackgroundNotifications();
        
        return notifications.length;
      }
      
      return 0;
    } catch (error) {
      console.error('Error processing background notifications:', error);
      return 0;
    }
  }

  // Get stored notifications from IndexedDB
  private static async getStoredNotifications(): Promise<FCMPayload[]> {
    return new Promise((resolve) => {
      const request = indexedDB.open('NotificationsDB', 1);
      
      request.onupgradeneeded = (event) => {
        const target = event.target as IDBOpenDBRequest;
        if (target && target.result) {
          const db = target.result;
          if (!db.objectStoreNames.contains('notifications')) {
            db.createObjectStore('notifications', { keyPath: 'id', autoIncrement: true });
          }
        }
      };
      
      request.onsuccess = (event) => {
        const target = event.target as IDBOpenDBRequest;
        if (target && target.result) {
          const db = target.result;
          const transaction = db.transaction(['notifications'], 'readonly');
          const store = transaction.objectStore('notifications');
          const getAllRequest = store.getAll();
          
          getAllRequest.onsuccess = () => {
            const notifications = getAllRequest.result || [];
            
            // Convert stored notifications back to FCMPayload format
            const fcmPayloads = notifications.map((notification: any) => {
              // If the notification has a sentTimestamp, use it to update the data
              if (notification.sentTimestamp) {
                const data = notification.data || {};
                data['google.c.a.ts'] = Math.floor(new Date(notification.sentTimestamp).getTime() / 1000).toString();
                return {
                  ...notification,
                  data: data
                };
              }
              return notification;
            });
            
            resolve(fcmPayloads);
          };
          
          getAllRequest.onerror = () => {
            console.error('Error getting notifications from IndexedDB');
            resolve([]);
          };
        } else {
          resolve([]);
        }
      };
      
      request.onerror = () => {
        console.error('Error opening IndexedDB');
        resolve([]);
      };
    });
  }

  // Get count of unprocessed background notifications
  static async getBackgroundNotificationCount(): Promise<number> {
    try {
      const notifications = await this.getStoredNotifications();
      return notifications.length;
    } catch (error) {
      console.error('Error getting background notification count:', error);
      return 0;
    }
  }

  // Clear all background notifications
  static async clearBackgroundNotifications(): Promise<void> {
    try {
      const request = indexedDB.open('NotificationsDB', 1);
      
      request.onupgradeneeded = (event) => {
        const target = event.target as IDBOpenDBRequest;
        if (target && target.result) {
          const db = target.result;
          if (!db.objectStoreNames.contains('notifications')) {
            db.createObjectStore('notifications', { keyPath: 'id', autoIncrement: true });
          }
        }
      };
      
      request.onsuccess = (event) => {
        const target = event.target as IDBOpenDBRequest;
        if (target && target.result) {
          const db = target.result;
          const transaction = db.transaction(['notifications'], 'readwrite');
          const store = transaction.objectStore('notifications');
          store.clear();
        }
      };
    } catch (error) {
      console.error('Error clearing background notifications:', error);
    }
  }
} 