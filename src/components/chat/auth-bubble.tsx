import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { X, Mail, Lock, User, Loader2, CheckCircle } from "lucide-react"

interface AuthBubbleProps {
  onClose: () => void
  onSignUp: (email: string, password: string) => Promise<void>
  onSignInWithEmailLink: (email: string) => Promise<void>
  onContinueAsGuest: () => void
  isLoading?: boolean
}

export function AuthBubble({ 
  onClose, 
  onSignUp, 
  onSignInWithEmailLink, 
  onContinueAsGuest,
  isLoading = false 
}: AuthBubbleProps) {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [emailLinkEmail, setEmailLinkEmail] = useState("")
  const [activeTab, setActiveTab] = useState("password")
  const [error, setError] = useState<string | null>(null)
  const [isSuccess, setIsSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState("")
  
  // Clear error when switching tabs
  const handleTabChange = (value: string) => {
    setActiveTab(value)
    setError(null)
  }

  const handlePasswordSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    
    // Client-side validation
    if (!email) {
      setError("Email is required")
      return
    }
    
    if (!password) {
      setError("Password is required")
      return
    }
    
    if (password.length < 6) {
      setError("Password must be at least 6 characters")
      return
    }
    
    if (!email.includes('@')) {
      setError("Please enter a valid email address")
      return
    }
    
    try {
      await onSignUp(email, password)
      setIsSuccess(true)
      setSuccessMessage("Account Created Successfully!")
      // Close the bubble after a short delay
      setTimeout(() => {
        onClose()
      }, 2000)
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Sign up failed'
      setError(errorMessage)
    }
  }

  const handleEmailLinkSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    
    if (!emailLinkEmail) {
      setError("Email is required")
      return
    }
    
    if (!emailLinkEmail.includes('@')) {
      setError("Please enter a valid email address")
      return
    }
    
    try {
      await onSignInWithEmailLink(emailLinkEmail)
      setIsSuccess(true)
      setSuccessMessage("Email Link Sent!")
      // Close the bubble after a short delay
      setTimeout(() => {
        onClose()
      }, 3000) // Longer delay for email link since user needs to check email
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send email link'
      setError(errorMessage)
    }
  }

  return (
    <div className="flex justify-center px-2">
      {/* Auth Bubble - Centered */}
      <div className="flex flex-col max-w-[400px] w-full data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-bottom-4 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:slide-out-to-bottom-4" data-state="open">

        {/* Auth Card */}
        <Card className="w-full bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-950/50 dark:to-gray-950/50 border-slate-200 dark:border-slate-800 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div className="flex items-center gap-2">
              <CardTitle className="text-sm font-semibold">Sign Up for HAL Chatbox</CardTitle>
              <Badge variant="outline" className="text-xs">Secure</Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0 hover:bg-slate-100 dark:hover:bg-slate-900/50"
            >
              <X className="h-3 w-3" />
            </Button>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Success State */}
            {isSuccess ? (
              <div className="text-center space-y-3">
                <div className="flex justify-center">
                  <CheckCircle className="h-12 w-12 text-green-500" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-green-700 dark:text-green-300">
                    {successMessage}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">
                    {activeTab === "password" 
                      ? "Welcome to HAL Chatbox. You're now signed in."
                      : "Check your email for the sign-in link."
                    }
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="password" className="text-xs">
                  <Lock className="h-3 w-3 mr-1" />
                  Sign Up
                </TabsTrigger>
                <TabsTrigger value="email-link" className="text-xs">
                  <Mail className="h-3 w-3 mr-1" />
                  Email Link
                </TabsTrigger>
              </TabsList>

              {/* Password Tab */}
              <TabsContent value="password" className="space-y-3">
                <form onSubmit={handlePasswordSignUp} className="space-y-3">
                  <div className="space-y-2">
                    <Input
                      type="email"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="text-sm"
                      disabled={isLoading}
                    />
                    <Input
                      type="password"
                      placeholder="Password (min 6 characters)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="text-sm"
                      disabled={isLoading}
                    />
                  </div>
                  
                  {error && (
                    <div className="text-xs text-red-500 bg-red-50 dark:bg-red-950/50 p-2 rounded border border-red-200 dark:border-red-800">
                      {error}
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      size="sm" 
                      className="flex-1 text-xs"
                      disabled={isLoading || !email || !password}
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : (
                        <Lock className="h-3 w-3 mr-1" />
                      )}
                      Sign Up
                    </Button>
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm" 
                      onClick={onContinueAsGuest}
                      className="text-xs"
                      disabled={isLoading}
                    >
                      Continue as Guest
                    </Button>
                  </div>
                </form>
              </TabsContent>

              {/* Email Link Tab */}
              <TabsContent value="email-link" className="space-y-3">
                <form onSubmit={handleEmailLinkSignIn} className="space-y-3">
                  <div className="space-y-2">
                    <Input
                      type="email"
                      placeholder="Email address"
                      value={emailLinkEmail}
                      onChange={(e) => setEmailLinkEmail(e.target.value)}
                      className="text-sm"
                      disabled={isLoading}
                    />
                  </div>
                  
                  {error && (
                    <div className="text-xs text-red-500 bg-red-50 dark:bg-red-950/50 p-2 rounded border border-red-200 dark:border-red-800">
                      {error}
                    </div>
                  )}
                  
                  <div className="text-xs text-muted-foreground mb-3">
                    We'll send you a secure link to sign in without a password.
                  </div>
                  
                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      size="sm" 
                      className="flex-1 text-xs"
                      disabled={isLoading || !emailLinkEmail}
                    >
                      {isLoading ? (
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                      ) : (
                        <Mail className="h-3 w-3 mr-1" />
                      )}
                      Send Link
                    </Button>
                    <Button 
                      type="button"
                      variant="outline" 
                      size="sm" 
                      onClick={onContinueAsGuest}
                      className="text-xs"
                      disabled={isLoading}
                    >
                      Continue as Guest
                    </Button>
                  </div>
                </form>
              </TabsContent>
            </Tabs>

                {/* Footer */}
                <div className="text-xs text-muted-foreground text-center pt-2 border-t">
                  Sign up to save your conversations and get personalized support
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
} 