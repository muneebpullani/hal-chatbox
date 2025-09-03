import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { Bell, Settings2 } from "lucide-react"

interface NotificationPromptProps {
  onDismiss: () => void
  onEnable: () => void
  onSkip: () => void
}

export function NotificationPrompt({ onDismiss, onEnable, onSkip }: NotificationPromptProps) {
  const isPermissionDenied = Notification.permission === 'denied';

  const openBrowserSettings = () => {
    // This will show the browser's settings page where users can enable notifications
    if (navigator.permissions) {
      navigator.permissions.query({ name: 'notifications' }).then((result) => {
        if (result.state === 'denied') {
          // Different browsers handle this differently, but this generally helps users find the setting
          window.open('about:settings', '_blank');
        }
      });
    }
  };

  return (
    <Card className="mx-3 my-2 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border-dashed">
      <div className="flex items-center justify-between mb-2">
        <Badge variant="outline" className="text-xs">Notifications</Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="h-4 w-4 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      <div className="flex items-start gap-3 mb-3">
        {isPermissionDenied ? (
          <Settings2 className="h-5 w-5 mt-1 text-orange-500" />
        ) : (
          <Bell className="h-5 w-5 mt-1 text-blue-500" />
        )}
        <div>
          <h3 className="font-semibold text-sm mb-1">
            {isPermissionDenied ? 'Notifications are Blocked' : 'Enable Notifications'}
          </h3>
          <p className="text-xs text-muted-foreground">
            {isPermissionDenied ? (
              'Notifications are currently blocked. Please enable them in your browser settings to receive updates about new messages.'
            ) : (
              'Get notified when you receive new messages or important updates. You can change this setting anytime.'
            )}
          </p>
        </div>
      </div>
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={onSkip}
        >
          {isPermissionDenied ? 'Dismiss' : 'Maybe Later'}
        </Button>
        <Button 
          size="sm" 
          className="text-xs"
          onClick={isPermissionDenied ? openBrowserSettings : onEnable}
        >
          {isPermissionDenied ? 'Open Browser Settings' : 'Enable Notifications'}
        </Button>
      </div>
    </Card>
  )
}
