import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"

interface AuthPromptProps {
  onDismiss: () => void
  onSignUp: () => void
  onContinueAsGuest: () => void
}

export function AuthPrompt({ onDismiss, onSignUp, onContinueAsGuest }: AuthPromptProps) {
  return (
    <Card className="mx-3 my-2 p-3 bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950 dark:to-purple-950 border-dashed">
      <div className="flex items-center justify-between mb-2">
        <Badge variant="outline" className="text-xs">Guest User</Badge>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="h-4 w-4 p-0"
        >
          <X className="h-3 w-3" />
        </Button>
      </div>
      <h3 className="font-semibold text-sm mb-1">Save Your Conversation</h3>
      <p className="text-xs text-muted-foreground mb-3">
        Sign up to save this conversation and continue where you left off later.
      </p>
      <div className="flex gap-2">
        <Button 
          variant="outline" 
          size="sm" 
          className="text-xs"
          onClick={onContinueAsGuest}
        >
          Continue as Guest
        </Button>
        <Button 
          size="sm" 
          className="text-xs"
          onClick={onSignUp}
        >
          Sign Up Free
        </Button>
      </div>
    </Card>
  )
} 