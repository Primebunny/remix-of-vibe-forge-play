import React from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ProjectFile } from '@/hooks/useProject';

interface EditorTabsProps {
  openFiles: ProjectFile[];
  activeFileId: string | null;
  onFileSelect: (fileId: string) => void;
  onFileClose: (fileId: string) => void;
  unsavedFiles: Set<string>;
}

export const EditorTabs: React.FC<EditorTabsProps> = ({
  openFiles,
  activeFileId,
  onFileSelect,
  onFileClose,
  unsavedFiles
}) => {
  const getFileIcon = (fileType: string) => {
    switch (fileType) {
      case 'html': return '🌐';
      case 'css': return '🎨';
      case 'js': return '⚡';
      case 'ts': return '🔷';
      case 'tsx': return '⚛️';
      case 'json': return '📄';
      case 'md': return '📝';
      default: return '📄';
    }
  };

  const getFileName = (filePath: string) => {
    return filePath.split('/').pop() || filePath;
  };

  if (openFiles.length === 0) {
    return null;
  }

  return (
    <div className="bg-editor-sidebar border-b border-border">
      <ScrollArea className="w-full">
        <div className="flex items-center">
          {openFiles.map((file) => (
            <div
              key={file.id}
              className={cn(
                "flex items-center gap-2 px-3 py-2 border-r border-border cursor-pointer group min-w-0 max-w-48",
                "hover:bg-accent/50 transition-colors",
                activeFileId === file.id && "bg-background border-b-2 border-primary"
              )}
              onClick={() => onFileSelect(file.id)}
            >
              <span className="text-sm flex-shrink-0">
                {getFileIcon(file.file_type)}
              </span>
              <span 
                className="text-sm truncate min-w-0 flex-1"
                title={file.file_path}
              >
                {getFileName(file.file_path)}
              </span>
              {unsavedFiles.has(file.id) && (
                <div className="w-2 h-2 rounded-full bg-warning flex-shrink-0" />
              )}
              <Button
                variant="ghost"
                size="sm"
                className="w-4 h-4 p-0 opacity-0 group-hover:opacity-100 hover:bg-destructive/20 flex-shrink-0"
                onClick={(e) => {
                  e.stopPropagation();
                  onFileClose(file.id);
                }}
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
};