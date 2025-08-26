import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Users, UserCheck, Info, Loader2, XCircle, Clock, RefreshCw } from "lucide-react"
import { useState, useEffect } from "react"
import { useChatbox } from "@/contexts/ChatboxContext"
import { useAuth } from "@/contexts/AuthContext"
import { useMessages, useRequestHandoff, useCancelHandoff, useHandoff } from "@/hooks"
import { HandoffMode } from "@/types/api.d"
import { useParams } from "react-router-dom"



export function HandoffButton() {
  const { tenantId } = useParams<{ tenantId: string }>()
  const { authToken } = useChatbox()
  const { user } = useAuth()
  // Use messages query helpers for system info messages
  const { addMessage } = useMessages({
    userId: user?.uid || '',
    authToken: authToken || '',
    enabled: !!user?.uid && !!authToken,
    userType: 'guest'
  })
  const { handoffStatus, updateHandoffStatus, clearHandoffStatus, isHandoffActive } = useHandoff(
    user?.uid || '', 
    tenantId || '', 
    authToken || '', 
    true
  )
  
  // React Query mutations
  const requestHandoffMutation = useRequestHandoff()
  const cancelHandoffMutation = useCancelHandoff()
  
  const [isOpen, setIsOpen] = useState(false)
  const [handoffReason, setHandoffReason] = useState("")

  // Countdown for auto-reset when handoff is cancelled
  const [countdown, setCountdown] = useState(5);

  // Start countdown when handoff is cancelled
  useEffect(() => {
    if (handoffStatus.status === 'recently_cancelled') {
      setCountdown(5);
      
      const timer = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearHandoffStatus();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [handoffStatus.status, clearHandoffStatus]);

  const handleHandoff = async () => {
    if (!tenantId || !authToken) {
      console.error("Unable to request handoff: missing tenant or auth token")
      return
    }

    if (!user?.uid) {
      console.error("Unable to request handoff: no authenticated user")
      return
    }

    if (!handoffReason.trim()) {
      console.error("Please provide a reason for the handoff")
      return
    }

    try {
      // Use React Query mutation
      const response = await requestHandoffMutation.mutateAsync({
        chatId: user.uid,
        tenantId,
        reason: handoffReason.trim(),
        mode: HandoffMode.REQUEST_WITH_AI_RESPONSE,
        authToken,
      })

      // Add a system message to the chat about the handoff request
      addMessage({
        id: `system-${Date.now()}`,
        text: `Handoff requested to human agent. Reason: ${handoffReason.trim()}. Request ID: ${response.request_id}. Please wait while we connect you with a human support agent.`,
        sender: 'system',
        userId: user.uid,
        type: 'system',
        status: 'sent',
        timestamps: {
          sentAt: new Date(),
        },
        error: undefined,
        retryCount: 0,
      });

      console.log(`Handoff requested successfully! Request ID: ${response.request_id}`)
      setIsOpen(false)
      setHandoffReason("")
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to request handoff"
      console.error("Handoff error:", error)
    }
  }

  const handleCancel = () => {
    setIsOpen(false)
    setHandoffReason("")
  }

  const handleCancelHandoff = async () => {
    if (!tenantId || !authToken || !user?.uid || !handoffStatus.requestId) {
      console.error("Unable to cancel handoff: missing required information");
      return;
    }

    try {

      
      // Use React Query mutation
      await cancelHandoffMutation.mutateAsync({
        chatId: user.uid,
        tenantId,
        reason: "User cancelled the request",
        authToken,
      });

      console.log("Handoff request cancelled successfully");
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Failed to cancel handoff";
      console.error(errorMessage);
      console.error("Cancel handoff error:", error);
    }
  };



  // Show different buttons based on handoff status
  if (handoffStatus.status === 'pending' || handoffStatus.status === 'queued') {
    // Theme-aligned, fixed-size badge
    return (
      <TooltipProvider>
      <Tooltip>
      <TooltipTrigger asChild>
      <div className="inline-flex items-center h-8 pl-3 pr-2 gap-2 rounded-md border bg-muted/60 text-muted-foreground">
        {/* Status dot */}
        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
        <span className="text-xs font-medium truncate">
          {handoffStatus.status === 'pending' ? 'Handoff Requested' : 'Handoff Queued'}
        </span>
        {/* Action placeholder keeps width stable */}
        <div className="w-6 h-6 grid place-items-center">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  onClick={handleCancelHandoff}
                >
                  <XCircle className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p className="text-xs">Cancel handoff request</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-[220px] text-xs leading-snug">
        Waiting for a human agent to accept. You’ll be connected as soon as someone is available.
      </TooltipContent>
      </Tooltip>
      </TooltipProvider>
    );
  }

  if (handoffStatus.status === 'accepted') {
    // Show compact connected status
    return (
      <div className="inline-flex items-center h-8 pl-3 pr-2 gap-2 rounded-md border bg-muted/60 text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span className="text-xs font-medium truncate">Connected to Human Agent</span>
        <div className="w-6 h-6" />
      </div>
    );
  }

  if (handoffStatus.status === 'recently_cancelled') {
    // Show compact cancelled status with auto-reset
    return (
      <div className="inline-flex items-center h-8 pl-3 pr-2 gap-2 rounded-md border bg-muted/60 text-muted-foreground">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        <span className="text-xs font-medium truncate">Handoff Cancelled</span>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/80">
          <span>Reset in {countdown}s</span>
        </div>
        <div className="w-6 h-6 grid place-items-center ml-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground hover:bg-muted"
                  onClick={() => { setCountdown(0); clearHandoffStatus(); }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p className="text-xs">Reset handoff status</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex items-center gap-2">
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button 
              variant="outline" 
              size="sm" 
              className="h-8 px-3 text-xs font-medium border-border text-foreground hover:bg-accent hover:text-accent-foreground"
            >
              <Users className="h-3 w-3 mr-1.5" />
              Hand off to Human
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5" />
                Transfer to Human Agent
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Connect with a real person who can help with your request.
                This will transfer your conversation to a human support agent.
              </p>
              
              <div className="space-y-2">
                <label htmlFor="handoff-reason" className="text-sm font-medium">
                  Reason for handoff
                </label>
                <textarea
                  id="handoff-reason"
                  placeholder="Please describe why you need to speak with a human agent..."
                  value={handoffReason}
                  onChange={(e) => setHandoffReason(e.target.value)}
                  className="w-full min-h-[80px] p-3 border rounded-md resize-none"
                  disabled={requestHandoffMutation.isPending}
                />
              </div>

              <div className="flex gap-2">
                              <Button 
                variant="outline" 
                className="flex-1" 
                onClick={handleCancel}
                disabled={requestHandoffMutation.isPending}
              >
                Cancel
              </Button>
                <Button 
                  onClick={handleHandoff} 
                  className="flex-1"
                  disabled={requestHandoffMutation.isPending || !handoffReason.trim()}
                >
                  {requestHandoffMutation.isPending ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Requesting...
                    </>
                  ) : (
                    "Connect to Human Agent"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        
        <Tooltip>
          <TooltipTrigger asChild>
            <Button 
              variant="ghost" 
              size="sm" 
              className="h-7 w-7 p-0 text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors duration-200"
            >
              <Info className="h-3 w-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="top" className="bg-gray-900 text-white border-gray-700">
            <p className="text-xs">Transfer this conversation to a human support agent</p>
          </TooltipContent>
        </Tooltip>
      </div>
    </TooltipProvider>
  )
} 