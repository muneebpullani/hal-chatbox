import { useParams } from 'react-router-dom';
import { ChatContainer } from './chat/chat-container';
import { ChatboxProvider } from '@/contexts/ChatboxContext';
import { UserProvider } from '@/contexts/UserContext';
import { MessageProvider } from '@/contexts/MessageContext';
import { HandoffProvider } from '@/contexts/HandoffContext';

export function ChatboxPage() {
  const { tenantId } = useParams<{ tenantId: string }>();

  if (!tenantId) {
    return (
      <div className="h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-2">Invalid Tenant</h1>
          <p className="text-muted-foreground">Tenant ID is required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen">
      {/* ChatboxProvider is now inside FirebaseProvider from App.tsx */}
      <ChatboxProvider tenantId={tenantId}>
        <UserProvider tenantId={tenantId}>
          <MessageProvider>
            <HandoffProvider>
              <ChatContainer tenantId={tenantId} />
            </HandoffProvider>
          </MessageProvider>
        </UserProvider>
      </ChatboxProvider>
    </div>
  );
} 