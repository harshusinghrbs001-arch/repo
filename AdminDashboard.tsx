import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { CheckCircle, XCircle, Shield } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const { user, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [pendingEvents, setPendingEvents] = useState<any[]>([]);
  const [pendingOrganizers, setPendingOrganizers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || userRole !== 'admin') {
      navigate('/');
      return;
    }
    fetchPendingItems();
  }, [user, userRole]);

  const fetchPendingItems = async () => {
    const { data: events } = await supabase
      .from('events')
      .select('*, profiles(full_name)')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    const { data: organizers } = await supabase
      .from('user_roles')
      .select('*, profiles(full_name, email)')
      .eq('role', 'organizer')
      .eq('is_verified', false);

    if (events) setPendingEvents(events);
    if (organizers) setPendingOrganizers(organizers);
    setLoading(false);
  };

  const handleEventApproval = async (eventId: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase
      .from('events')
      .update({ status })
      .eq('id', eventId);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Failed to update event',
        description: error.message,
      });
    } else {
      toast({
        title: `Event ${status}`,
        description: `The event has been ${status}.`,
      });
      fetchPendingItems();
    }
  };

  const handleOrganizerVerification = async (userId: string, verified: boolean) => {
    const { error } = await supabase
      .from('user_roles')
      .update({ is_verified: verified })
      .eq('user_id', userId)
      .eq('role', 'organizer');

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Failed to update organizer',
        description: error.message,
      });
    } else {
      toast({
        title: verified ? 'Organizer verified' : 'Organizer rejected',
        description: verified 
          ? 'The organizer can now create events.' 
          : 'The organizer has been rejected.',
      });
      fetchPendingItems();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center gap-2 mb-8">
          <Shield className="h-8 w-8 text-primary" />
          <h1 className="text-4xl font-bold">Admin Dashboard</h1>
        </div>

        <Tabs defaultValue="events">
          <TabsList>
            <TabsTrigger value="events">
              Pending Events ({pendingEvents.length})
            </TabsTrigger>
            <TabsTrigger value="organizers">
              Pending Organizers ({pendingOrganizers.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="events" className="mt-6">
            {loading ? (
              <p className="text-muted-foreground">Loading pending events...</p>
            ) : pendingEvents.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">No pending events to review</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingEvents.map(event => (
                  <Card key={event.id}>
                    <CardHeader>
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle>{event.title}</CardTitle>
                          <p className="text-sm text-muted-foreground mt-1">
                            By {event.profiles?.full_name}
                          </p>
                        </div>
                        <Badge variant="secondary">Pending</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <p className="text-sm">{event.description}</p>
                      <div className="flex flex-wrap gap-2 text-sm text-muted-foreground">
                        <span>📅 {format(new Date(event.event_date), 'PPP')}</span>
                        <span>📍 {event.location}</span>
                        {event.category && <span>🏷️ {event.category}</span>}
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleEventApproval(event.id, 'approved')}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Approve
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleEventApproval(event.id, 'rejected')}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="organizers" className="mt-6">
            {loading ? (
              <p className="text-muted-foreground">Loading pending organizers...</p>
            ) : pendingOrganizers.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground">No pending organizers to review</p>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {pendingOrganizers.map(organizer => (
                  <Card key={organizer.id}>
                    <CardHeader>
                      <CardTitle>{organizer.profiles?.full_name}</CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {organizer.profiles?.email}
                      </p>
                    </CardHeader>
                    <CardContent>
                      <div className="flex gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleOrganizerVerification(organizer.user_id, true)}
                        >
                          <CheckCircle className="mr-2 h-4 w-4" />
                          Verify
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleOrganizerVerification(organizer.user_id, false)}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Reject
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
