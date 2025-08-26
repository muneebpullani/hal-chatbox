import './App.css'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from '@/components/theme-provider'
import { AuthProvider } from '@/contexts/AuthContext'
import { FCMProvider } from '@/contexts/FCMContext'
import { QueryProvider } from '@/contexts/QueryProvider'
import { ChatboxPage } from '@/components/chatbox-page'
import { HomePage } from '@/components/home-page'
import { Toaster } from '@/components/ui/sonner'

function App() {
  return (
    <ThemeProvider defaultTheme='dark' storageKey='vite-ui-theme'>
      <QueryProvider>
        <AuthProvider>
          <FCMProvider>
            <Router>
              <Routes>
                {/* Home page */}
                <Route path="/" element={<HomePage />} />
                
                {/* Chatbox route with tenant ID */}
                <Route path="/:tenantId/chatbox" element={<ChatboxPage />} />
                
                {/* 404 route */}
                <Route path="*" element={
                  <div className="h-screen flex items-center justify-center">
                    <div className="text-center">
                      <h1 className="text-2xl font-bold text-red-600 mb-2">Page Not Found</h1>
                      <p className="text-muted-foreground">The requested page does not exist</p>
                    </div>
                  </div>
                } />
              </Routes>
            </Router>
            <Toaster />
          </FCMProvider>
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  )
}

export default App
