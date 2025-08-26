import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Clock, UserCheck, CheckCircle, XCircle, AlertCircle, Users, Loader2 } from "lucide-react"
import { useState } from "react"
import { useHandoff } from "@/contexts/HandoffContext"
import { useAuth } from "@/contexts/AuthContext"
import { useChatbox } from "@/contexts/ChatboxContext"
import { useParams } from "react-router-dom"
import { cancelHandoff } from "@/lib/api-service"

import { formatDistanceToNow } from "date-fns"

export function HandoffStatusIndicator() {
  const { handoffStatus, updateHandoffStatus, clearHandoffStatus } = useHandoff();
  const { user } = useAuth();
  const { authToken } = useChatbox();
  const { tenantId } = useParams<{ tenantId: string }>();
  const [isCancelDialogOpen, setIsCancelDialogOpen] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  // Debug logging
  console.log('HandoffStatusIndicator - Current status:', handoffStatus);
  console.log('HandoffStatusIndicator - isHandoffActive:', handoffStatus.isHandoffActive);

  // Don't show anything if no handoff is active
  if (!handoffStatus.isHandoffActive) {
    console.log('HandoffStatusIndicator - Not showing, no active handoff');
    return null;
  }

  const getStatusIcon = () => {
    switch (handoffStatus.status) {
      case 'pending':
      case 'queued':
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case 'accepted':
        return <UserCheck className="h-4 w-4 text-green-600" />;
      case 'recently_cancelled':
        return <XCircle className="h-4 w-4 text-gray-600" />;
      default:
        return <Users className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusColor = () => {
    switch (handoffStatus.status) {
      case 'pending':
      case 'queued':
        return 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800';
      case 'accepted':
        return 'bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800';
      case 'recently_cancelled':
        return 'bg-gray-50 border-gray-200 dark:bg-gray-900/20 dark:border-gray-800';
      default:
        return 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800';
    }
  };

  const getStatusText = () => {
    switch (handoffStatus.status) {
      case 'pending':
        return 'Waiting for human agent...';
      case 'queued':
        return handoffStatus.teamId 
          ? `Queued for team ${handoffStatus.teamId}${handoffStatus.priority ? ` (Priority: ${handoffStatus.priority})` : ''}`
          : 'Queued for human agent...';
      case 'accepted':
        return handoffStatus.agentName 
          ? `Connected to ${handoffStatus.agentName}`
          : 'Connected to human agent';
      case 'recently_cancelled':
        return 'Handoff was recently cancelled';
      default:
        return 'Handoff in progress';
    }
  };

  const handleCancelHandoff = async () => {
    if (!tenantId || !authToken || !user?.uid || !handoffStatus.requestId) {
      console.error("Unable to cancel handoff: missing required information");
      return;
    }

    if (!cancelReason.trim()) {
      console.error("Please provide a reason for cancelling");
      return;
    }

    setIsCancelling(true);

    try {
      await cancelHandoff({
        chatId: user.uid,
        tenantId,
        reason: cancelReason.trim(),
        authToken,
      });

      updateHandoffStatus({
        status: 'cancelled',
        timestamp: new Date(),
      });

      console.log("Handoff request cancelled successfully");
      setIsCancelDialogOpen(false);
      setCancelReason("");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to cancel handoff";
      console.error(errorMessage);
      console.error("Cancel handoff error:", error);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleClose = () => {
    setIsCancelDialogOpen(false);
    setCancelReason("");
  };

  return (
    <div className="flex justify-center my-4">
      <Card className={`max-w-md border ${getStatusColor()}`}>
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {getStatusIcon()}
            <div className="flex-1 space-y-2">
              {/* Status and Request ID */}
              <div className="flex items-center justify-between gap-2">
                <Badge variant="outline" className="text-xs">
                  {handoffStatus.status.charAt(0).toUpperCase() + handoffStatus.status.slice(1)}
                </Badge>
                {handoffStatus.requestId && (
                  <span className="text-xs text-muted-foreground font-mono">
                    {handoffStatus.requestId}
                  </span>
                )}
              </div>

              {/* Status text */}
              <div className="text-sm font-medium">
                {getStatusText()}
              </div>

              {/* Reason */}
              {handoffStatus.reason && (
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium">Reason:</span> {handoffStatus.reason}
                </div>
              )}

              {/* Agent info if accepted */}
              {handoffStatus.status === 'accepted' && handoffStatus.agentName && (
                <div className="text-xs text-muted-foreground">
                  <span className="font-medium">Agent:</span> {handoffStatus.agentName}
                </div>
              )}

              {/* Timestamp */}
              {handoffStatus.timestamp && (
                <div className="text-xs text-muted-foreground">
                  {formatDistanceToNow(handoffStatus.timestamp, { addSuffix: true })}
                </div>
              )}

              {/* Cancel button for pending/queued handoffs */}
              {(handoffStatus.status === 'pending' || handoffStatus.status === 'queued') && (
                <div className="pt-2">
                  <Dialog open={isCancelDialogOpen} onOpenChange={setIsCancelDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="w-full">
                        <XCircle className="h-3 w-3 mr-1" />
                        Cancel Request
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Cancel Handoff Request</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                          Are you sure you want to cancel your request for human assistance?
                        </p>
                        
                        <div className="space-y-2">
                          <label htmlFor="cancel-reason" className="text-sm font-medium">
                            Reason for cancellation
                          </label>
                          <textarea
                            id="cancel-reason"
                            placeholder="Please describe why you want to cancel..."
                            value={cancelReason}
                            onChange={(e) => setCancelReason(e.target.value)}
                            className="w-full min-h-[80px] p-3 border rounded-md resize-none"
                            disabled={isCancelling}
                          />
                        </div>

                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            className="flex-1" 
                            onClick={handleClose}
                            disabled={isCancelling}
                          >
                            Keep Request
                          </Button>
                          <Button 
                            variant="destructive"
                            onClick={handleCancelHandoff} 
                            className="flex-1"
                            disabled={isCancelling || !cancelReason.trim()}
                          >
                            {isCancelling ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Cancelling...
                              </>
                            ) : (
                              "Cancel Request"
                            )}
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
