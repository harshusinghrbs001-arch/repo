import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import Navbar from '@/components/Navbar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, MapPin, Users, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';
import { useToast } from '@/hooks/use-toast';

export default function EventDetail() {
  const { id } = useParams();
  const { user, userRole } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [event, setEvent] = useState<any>(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/auth');
      return;
    }
    fetchEvent();
    checkRegistration();
  }, [id, user]);

  const fetchEvent = async () => {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single();

    if (data) {
      setEvent(data);
    }
    setLoading(false);
  };

  const checkRegistration = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('event_registrations')
      .select('*')
      .eq('event_id', id)
      .eq('student_id', user.id)
      .single();

    setIsRegistered(!!data);
  };

  const handleRegister = async () => {
    if (!user) return;

    const { error } = await supabase
      .from('event_registrations')
      .insert({
        event_id: id,
        student_id: user.id,
      });

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Registration failed',
        description: error.message,
      });
    } else {
      toast({
        title: 'Successfully registered!',
        description: 'You have registered for this event.',
      });
      setIsRegistered(true);
    }
  };

  const handleUnregister = async () => {
    if (!user) return;

    const { error } = await supabase
      .from('event_registrations')
      .delete()
      .eq('event_id', id)
      .eq('student_id', user.id);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Unregistration failed',
        description: error.message,
      });
    } else {
      toast({
        title: 'Unregistered',
        description: 'You have unregistered from this event.',
      });
      setIsRegistered(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-hero">
        <Navbar />
        <div className="container mx-auto px-4 py-8 text-center">
          <p className="text-muted-foreground">Loading event details...</p>
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="min-h-screen bg-gradient-hero">
        <Navbar />
        <div className="container mx-auto px-4 py-8 text-center">
          <p className="text-muted-foreground">Event not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-hero">
      <Navbar />
      
      <div className="container mx-auto px-4 py-8">
        <Card className="shadow-elegant">
          {event.banner_url && (
            <div className="aspect-[21/9] w-full overflow-hidden rounded-t-lg">
              <img
                src={event.banner_url}
                alt={event.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}
          
          <CardContent className="p-8">
            <div className="space-y-6">
              <div>
                {event.category && (
                  <Badge variant="secondary" className="mb-2">
                    {event.category}
                  </Badge>
                )}
                <h1 className="text-4xl font-bold mb-2">{event.title}</h1>
                {event.is_featured && (
                  <Badge className="bg-accent text-accent-foreground">Featured Event</Badge>
                )}
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Calendar className="h-5 w-5" />
                  <span>{format(new Date(event.event_date), 'PPP')}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="h-5 w-5" />
                  <span>{event.location}</span>
                </div>
                {event.max_participants && (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="h-5 w-5" />
                    <span>Max {event.max_participants} participants</span>
                  </div>
                )}
              </div>

              <div className="prose max-w-none">
                <h2 className="text-2xl font-semibold mb-2">About this event</h2>
                <p className="text-muted-foreground">{event.description}</p>
              </div>

              {userRole === 'student' && (
                <div className="pt-4">
                  {isRegistered ? (
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="h-5 w-5" />
                        <span className="font-medium">You are registered for this event</span>
                      </div>
                      <Button variant="outline" onClick={handleUnregister}>
                        Unregister
                      </Button>
                    </div>
                  ) : (
                    <Button variant="hero" size="lg" onClick={handleRegister}>
                      Register for Event
                    </Button>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
