import React from 'react';
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { User, LogIn, LogOut, Settings, UserPlus } from "lucide-react"
import { useAuth } from "@/contexts/AuthContext"
import { useUser } from "@/contexts/UserContext";

interface AuthButtonProps {
  onShowAuthPrompt?: () => void;
}

export function AuthButton({ onShowAuthPrompt }: AuthButtonProps) {
  const { user: firebaseUser, signOut, isLoading } = useAuth()
  const { user } = useUser();
  
  // Check if user is authenticated with email/password (not just anonymous)
  const isAuthenticated = !!firebaseUser && !firebaseUser.isAnonymous;
  const isAnonymous = !!firebaseUser && firebaseUser.isAnonymous;

  if (isAuthenticated) {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full">
            <Avatar className="h-8 w-8">
              <AvatarImage src={firebaseUser.photoURL || undefined} />
              <AvatarFallback className="text-sm font-medium">
                {(firebaseUser.displayName || firebaseUser.email || 'U').charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">{firebaseUser.displayName || 'User'}</p>
              <p className="text-xs leading-none text-muted-foreground">{firebaseUser.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <Settings className="mr-2 h-4 w-4" />
            <span>Settings</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => signOut()}>
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    )
  }

  return (
    <div className="flex flex-col items-end gap-1 text-right">
      <Button size="sm" onClick={onShowAuthPrompt}>
        <UserPlus className="h-4 w-4 mr-2" />
        Sign Up
      </Button>
      <button className="text-xs text-muted-foreground hover:text-foreground underline">
        Already registered? Sign in
      </button>
      {isAnonymous && (
        <Badge variant="secondary" className="text-xs">
          Guest User
        </Badge>
      )}
    </div>
  )
} 