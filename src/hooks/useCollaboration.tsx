import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

interface UserSession {
  id: string;
  user_id: string;
  active_file: string | null;
  cursor_position: any;
  is_active: boolean;
  last_activity: string;
}

interface CollaborationState {
  activeSessions: UserSession[];
  isConnected: boolean;
}

export function useCollaboration(projectId: string | null) {
  const { user } = useAuth();
  const [state, setState] = useState<CollaborationState>({
    activeSessions: [],
    isConnected: false
  });

  // Create or update user session
  const updateSession = useCallback(async (updates: {
    cursor_position?: any;
    active_file?: string;
  }) => {
    if (!projectId || !user) return;

    try {
      // Check if session exists
      const { data: existingSession } = await supabase
        .from('collaboration_sessions')
        .select('id')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .single();

      if (existingSession) {
        // Update existing session
        const { error } = await supabase
          .from('collaboration_sessions')
          .update({
            ...updates,
            is_active: true,
            last_activity: new Date().toISOString()
          })
          .eq('id', existingSession.id);

        if (error) {
          console.error('Error updating session:', error);
        }
      } else {
        // Create new session
        const { error } = await supabase
          .from('collaboration_sessions')
          .insert({
            project_id: projectId,
            user_id: user.id,
            ...updates,
            is_active: true,
            last_activity: new Date().toISOString()
          });

        if (error) {
          console.error('Error creating session:', error);
        }
      }
    } catch (err) {
      console.error('Session update failed:', err);
    }
  }, [projectId, user]);

  // Set user as inactive when leaving
  const setInactive = useCallback(async () => {
    if (!projectId || !user) return;

    try {
      await supabase
        .from('collaboration_sessions')
        .update({ is_active: false })
        .eq('project_id', projectId)
        .eq('user_id', user.id);
    } catch (err) {
      console.error('Failed to set inactive:', err);
    }
  }, [projectId, user]);

  // Subscribe to real-time session updates
  useEffect(() => {
    if (!projectId) return;

    const channel = supabase
      .channel(`collaboration:${projectId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'collaboration_sessions',
          filter: `project_id=eq.${projectId}`
        },
        async () => {
          // Refetch all active sessions
          const { data: sessions } = await supabase
            .from('collaboration_sessions')
            .select('*')
            .eq('project_id', projectId)
            .eq('is_active', true)
            .neq('user_id', user?.id || '');

          if (sessions) {
            setState(prev => ({
              ...prev,
              activeSessions: sessions.map(s => ({
                id: s.id,
                user_id: s.user_id,
                active_file: s.active_file,
                cursor_position: s.cursor_position,
                is_active: s.is_active || false,
                last_activity: s.last_activity
              }))
            }));
          }
        }
      )
      .subscribe((status) => {
        setState(prev => ({
          ...prev,
          isConnected: status === 'SUBSCRIBED'
        }));
      });

    // Initial session setup
    if (user) {
      updateSession({});
    }

    // Cleanup on unmount
    return () => {
      setInactive();
      supabase.removeChannel(channel);
    };
  }, [projectId, user, updateSession, setInactive]);

  // Heartbeat to keep session alive
  useEffect(() => {
    if (!projectId || !user) return;

    const interval = setInterval(() => {
      updateSession({});
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [projectId, user, updateSession]);

  // Handle page visibility change
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setInactive();
      } else if (user && projectId) {
        updateSession({});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [user, projectId, updateSession, setInactive]);

  return {
    ...state,
    updateSession,
    setInactive
  };
}