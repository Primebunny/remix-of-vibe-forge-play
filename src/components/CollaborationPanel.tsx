import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Users, Wifi, WifiOff } from 'lucide-react';

interface UserSession {
  id: string;
  user_id: string;
  user_name: string | null;
  user_avatar: string | null;
  cursor_position: any;
  active_file: string | null;
  last_seen: string;
  is_active: boolean;
}

interface CollaborationPanelProps {
  activeSessions: UserSession[];
  isConnected: boolean;
  className?: string;
}

export const CollaborationPanel: React.FC<CollaborationPanelProps> = ({
  activeSessions,
  isConnected,
  className = ''
}) => {
  const getInitials = (name: string | null) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  const getTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMs = now.getTime() - time.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'ahora';
    if (diffMins < 60) return `${diffMins}m`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
    return `${Math.floor(diffMins / 1440)}d`;
  };

  return (
    <Card className={`p-4 ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4" />
          <span className="font-medium">Colaboradores</span>
          <Badge variant="secondary" className="ml-1">
            {activeSessions.length}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          {isConnected ? (
            <Wifi className="h-4 w-4 text-green-500" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-500" />
          )}
          <span className="text-xs text-muted-foreground">
            {isConnected ? 'Conectado' : 'Desconectado'}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        {activeSessions.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No hay otros colaboradores activos</p>
          </div>
        ) : (
          activeSessions.map((session) => (
            <TooltipProvider key={session.id}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={session.user_avatar || undefined} />
                      <AvatarFallback className="text-xs">
                        {getInitials(session.user_name)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium truncate">
                          {session.user_name || 'Usuario'}
                        </span>
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                      </div>
                      
                      {session.active_file && (
                        <div className="text-xs text-muted-foreground truncate">
                          📝 {session.active_file}
                        </div>
                      )}
                    </div>
                    
                    <div className="text-xs text-muted-foreground">
                      {getTimeAgo(session.last_seen)}
                    </div>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <div className="space-y-1">
                    <p className="font-medium">{session.user_name || 'Usuario'}</p>
                    {session.active_file && (
                      <p className="text-xs">Editando: {session.active_file}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      Última actividad: {getTimeAgo(session.last_seen)}
                    </p>
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ))
        )}
      </div>

      {activeSessions.length > 0 && (
        <div className="mt-4 pt-3 border-t border-border">
          <div className="text-xs text-muted-foreground text-center">
            Colaboración en tiempo real activa
          </div>
        </div>
      )}
    </Card>
  );
};