import { useHandoff } from "@/contexts/HandoffContext"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

export function HandoffDebug() {
  const { handoffStatus, updateHandoffStatus, clearHandoffStatus, isHandoffPending, isHandoffActive } = useHandoff();

  const testSetPending = () => {
    console.log('HandoffDebug - Setting status to pending');
    updateHandoffStatus({
      requestId: 'test-123',
      status: 'pending',
      reason: 'Test handoff',
      timestamp: new Date(),
    });
  };

  const testSetAccepted = () => {
    console.log('HandoffDebug - Setting status to accepted');
    updateHandoffStatus({
      status: 'accepted',
      agentName: 'Test Agent',
      timestamp: new Date(),
    });
  };

  const testClear = () => {
    console.log('HandoffDebug - Clearing handoff status');
    clearHandoffStatus();
  };

  return (
    <Card className="mb-4">
      <CardContent className="p-4">
        <h3 className="font-semibold mb-2">Handoff Debug Panel</h3>
        <div className="space-y-2 text-sm">
          <div><strong>Status:</strong> {handoffStatus.status}</div>
          <div><strong>Request ID:</strong> {handoffStatus.requestId || 'None'}</div>
          <div><strong>Reason:</strong> {handoffStatus.reason || 'None'}</div>
          <div><strong>isHandoffActive:</strong> {isHandoffActive.toString()}</div>
          <div><strong>isHandoffPending:</strong> {isHandoffPending.toString()}</div>
          <div><strong>Timestamp:</strong> {handoffStatus.timestamp?.toISOString() || 'None'}</div>
        </div>
        <div className="flex gap-2 mt-3">
          <Button size="sm" onClick={testSetPending}>Set Pending</Button>
          <Button size="sm" onClick={testSetAccepted}>Set Accepted</Button>
          <Button size="sm" onClick={testClear}>Clear</Button>
        </div>
      </CardContent>
    </Card>
  );
}
