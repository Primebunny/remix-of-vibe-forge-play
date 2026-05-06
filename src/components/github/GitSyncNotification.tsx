import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { 
  ArrowDownToLine, 
  X, 
  RefreshCw, 
  Loader2, 
  AlertCircle,
  CheckCircle2 
} from 'lucide-react';
import { SyncStatus } from '@/hooks/useGitHub';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface GitSyncNotificationProps {
  syncStatus: SyncStatus;
  onPull: () => Promise<Record<string, string> | null>;
  onRefresh: () => void;
  onDismiss: () => void;
  pulling?: boolean;
}

export const GitSyncNotification: React.FC<GitSyncNotificationProps> = ({
  syncStatus,
  onPull,
  onRefresh,
  onDismiss,
  pulling = false
}) => {
  const [pullSuccess, setPullSuccess] = useState(false);

  if (!syncStatus.hasRemoteChanges) return null;

  const handlePull = async () => {
    const result = await onPull();
    if (result) {
      setPullSuccess(true);
      setTimeout(() => {
        setPullSuccess(false);
        onDismiss();
      }, 2000);
    }
  };

  return (
    <div className="bg-accent/50 border-b border-accent px-4 py-2 flex items-center justify-between gap-3 animate-in slide-in-from-top-2 duration-300">
      <div className="flex items-center gap-2 min-w-0">
        {pullSuccess ? (
          <CheckCircle2 className="w-4 h-4 text-primary flex-shrink-0" />
        ) : (
          <AlertCircle className="w-4 h-4 text-primary flex-shrink-0" />
        )}
        <span className="text-sm truncate">
          {pullSuccess ? (
            'Cambios sincronizados correctamente'
          ) : (
            <>
              <span className="font-medium">{syncStatus.behindBy}</span>
              {' '}commit{syncStatus.behindBy !== 1 ? 's' : ''} nuevo{syncStatus.behindBy !== 1 ? 's' : ''} en el repositorio remoto
            </>
          )}
        </span>
        {syncStatus.lastChecked && !pullSuccess && (
          <span className="text-xs text-muted-foreground hidden sm:inline">
            · hace {formatDistanceToNow(syncStatus.lastChecked, { locale: es })}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        {!pullSuccess && (
          <>
            <Button
              variant="ghost"
              size="sm"
              onClick={onRefresh}
              disabled={syncStatus.checking || pulling}
              className="h-7 w-7 p-0"
              title="Verificar de nuevo"
            >
              <RefreshCw className={`w-3 h-3 ${syncStatus.checking ? 'animate-spin' : ''}`} />
            </Button>
            <Button
              size="sm"
              onClick={handlePull}
              disabled={pulling}
              className="h-7 px-3 text-xs gap-1"
            >
              {pulling ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <ArrowDownToLine className="w-3 h-3" />
              )}
              Pull
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={onDismiss}
          className="h-7 w-7 p-0"
        >
          <X className="w-3 h-3" />
        </Button>
      </div>
    </div>
  );
};
