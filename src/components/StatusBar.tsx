import React from 'react';
import { Badge } from '@/components/ui/badge';
import { ProjectFile } from '@/hooks/useProject';
import { Wifi, WifiOff, Save, Clock } from 'lucide-react';

interface StatusBarProps {
  activeFile: ProjectFile | null;
  activeContent: string;
  unsavedFiles: Set<string>;
  saving: boolean;
  totalFiles: number;
  isConnected?: boolean;
  className?: string;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  activeFile,
  activeContent,
  unsavedFiles,
  saving,
  totalFiles,
  isConnected = true,
  className = ''
}) => {
  const lineCount = activeContent ? activeContent.split('\n').length : 0;
  const charCount = activeContent ? activeContent.length : 0;

  return (
    <footer className={`bg-editor-sidebar border-t border-border px-6 py-2 ${className}`}>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center gap-4">
          {/* Status Indicator */}
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${
              saving ? 'bg-warning animate-pulse' : 
              unsavedFiles.size > 0 ? 'bg-warning' : 'bg-success'
            }`} />
            {saving ? (
              <span className="flex items-center gap-1">
                <Save className="w-3 h-3" />
                Guardando...
              </span>
            ) : unsavedFiles.size > 0 ? (
              <span className="flex items-center gap-1 text-warning">
                <Clock className="w-3 h-3" />
                {unsavedFiles.size} archivo{unsavedFiles.size > 1 ? 's' : ''} sin guardar
              </span>
            ) : (
              'Listo para codificar'
            )}
          </div>

          {/* File Information */}
          {activeFile && (
            <div className="flex items-center gap-3">
              <span>📁 {activeFile.file_path}</span>
              <span>📝 {lineCount} líneas</span>
              <span>🔤 {charCount} caracteres</span>
            </div>
          )}

          {/* Connection Status */}
          <div className="flex items-center gap-1">
            {isConnected ? (
              <Wifi className="w-3 h-3 text-success" />
            ) : (
              <WifiOff className="w-3 h-3 text-destructive" />
            )}
            <span className={isConnected ? 'text-success' : 'text-destructive'}>
              {isConnected ? 'Conectado' : 'Sin conexión'}
            </span>
          </div>
        </div>

        {/* Right Side Information */}
        <div className="flex items-center gap-4">
          <Badge variant="secondary" className="text-xs">
            {totalFiles} archivos
          </Badge>
          {activeFile && (
            <Badge variant="outline" className="text-xs">
              {activeFile.file_type.toUpperCase()}
            </Badge>
          )}
          <span>UTF-8</span>
          <span>LF</span>
        </div>
      </div>
    </footer>
  );
};