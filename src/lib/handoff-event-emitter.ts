import type { HandoffStatus } from '@/contexts/HandoffContext';

type HandoffStatusUpdate = Partial<HandoffStatus>;

type HandoffEventListener = (status: HandoffStatusUpdate) => void;

class HandoffEventEmitter {
  private listeners: HandoffEventListener[] = [];

  addListener(listener: HandoffEventListener) {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  emit(status: HandoffStatusUpdate) {
    console.log('HandoffEventEmitter - Emitting status update:', status);
    console.log('HandoffEventEmitter - Number of listeners:', this.listeners.length);
    this.listeners.forEach((listener, index) => {
      try {
        console.log(`HandoffEventEmitter - Calling listener ${index}:`, listener);
        listener(status);
      } catch (error) {
        console.error('Error in handoff event listener:', error);
      }
    });
  }

  removeAllListeners() {
    this.listeners = [];
  }
}

// Create a singleton instance
export const handoffEventEmitter = new HandoffEventEmitter();

// Helper functions for common handoff status updates
export const updateHandoffStatus = (status: HandoffStatusUpdate) => {
  handoffEventEmitter.emit(status);
};

export const clearHandoffStatus = () => {
  handoffEventEmitter.emit({
    requestId: null,
    status: 'idle',
    reason: '',
    timestamp: null,
  });
};
