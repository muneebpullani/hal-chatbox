import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function HomePage() {
  const sampleTenants = [
    { id: 'tenant1', name: 'Acme Corp' },
    { id: 'tenant2', name: 'TechStart Inc' },
    { id: 'default', name: 'Default Tenant' },
  ];

  return (
    <div className="min-h-screen bg-background p-8">
      <div className="max-w-4xl min-w-[375px] mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold mb-4">Hal Chatbox</h1>
          <p className="text-muted-foreground text-lg">
            Multi-tenant chat application with Firebase integration
          </p>
        </div>

        <Card className="mb-8">
          <CardHeader>
            <CardTitle>Available Routes</CardTitle>
            <CardDescription>
              Click on any tenant to access their chatbox
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {sampleTenants.map((tenant) => (
                <Link key={tenant.id} to={`/${tenant.id}/chatbox`}>
                  <Button variant="outline" className="w-full h-20 flex flex-col">
                    <span className="font-semibold">{tenant.name}</span>
                    <span className="text-sm text-muted-foreground">/{tenant.id}/chatbox</span>
                  </Button>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Features</CardTitle>
            <CardDescription>
              What's included in this chatbox
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Multi-tenant routing with tenant isolation
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Firebase Cloud Messaging for real-time notifications
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Background and foreground message handling
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Sent timestamp extraction from FCM payloads
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                Dark/light theme support
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
} 