import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Button } from "@/components/ui/button"
import { ChevronDown, ChevronRight, GitBranch, Workflow } from "lucide-react"
import { formatDistanceToNow } from "date-fns"
import { useState } from "react"
import type { Message } from "@/types/message"

interface WorkflowEventProps {
  message: Message;
}

export function WorkflowEvent({ message }: WorkflowEventProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { workflowData, timestamps } = message;
  
  if (!workflowData) {
    return null;
  }

  // Parse event type for display
  const getEventTypeDisplay = (type: string) => {
    return type
      .split('.')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Get appropriate icon based on event type
  const getEventIcon = (type: string) => {
    if (type.includes('handoff')) {
      return <GitBranch className="h-4 w-4 text-blue-600" />;
    }
    return <Workflow className="h-4 w-4 text-purple-600" />;
  };

  // Get color scheme based on event type
  const getEventColor = (type: string) => {
    if (type.includes('handoff')) {
      return 'bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800';
    }
    return 'bg-purple-50 border-purple-200 dark:bg-purple-900/20 dark:border-purple-800';
  };

  return (
    <div className="flex justify-center my-4">
      <Card className={`max-w-lg border ${getEventColor(workflowData.type)}`}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            {getEventIcon(workflowData.type)}
            <span>{getEventTypeDisplay(workflowData.type)}</span>
            <Badge variant="outline" className="text-xs ml-auto">
              Workflow Event
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-3">
          {/* Basic info */}
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Chat ID:</span>
              <span className="font-mono text-xs">{workflowData.chat_id}</span>
            </div>
            {workflowData.tenant_id && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Tenant:</span>
                <span className="font-mono text-xs">{workflowData.tenant_id}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sequence:</span>
              <span className="font-mono text-xs">#{workflowData.seq}</span>
            </div>
          </div>

          {/* Event details */}
          {workflowData.event && (
            <Collapsible open={isExpanded} onOpenChange={setIsExpanded}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="w-full justify-between p-2">
                  <span className="text-sm">Event Details</span>
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2">
                <div className="bg-muted p-3 rounded-md">
                  <pre className="text-xs text-muted-foreground overflow-x-auto whitespace-pre-wrap">
                    {typeof workflowData.event === 'string' 
                      ? workflowData.event 
                      : JSON.stringify(workflowData.event, null, 2)
                    }
                  </pre>
                </div>
              </CollapsibleContent>
            </Collapsible>
          )}

          {/* Timestamp */}
          <div className="text-xs text-muted-foreground text-center pt-2 border-t">
            {formatDistanceToNow(timestamps.sentAt, { addSuffix: true })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
