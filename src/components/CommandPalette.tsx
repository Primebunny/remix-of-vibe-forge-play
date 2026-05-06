import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  File, 
  Folder, 
  Code, 
  Settings, 
  Terminal, 
  Eye,
  Save,
  Download,
  Upload,
  GitBranch,
  Play,
  Square,
  RefreshCw
} from 'lucide-react';

interface Command {
  id: string;
  title: string;
  description: string;
  category: 'file' | 'editor' | 'view' | 'git' | 'terminal' | 'general';
  shortcut?: string;
  icon: React.ReactNode;
  action: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateFile?: (fileName: string) => void;
  onSaveAll?: () => void;
  onToggleTerminal?: () => void;
  onTogglePreview?: () => void;
  files?: Array<{ path: string; name: string }>;
  onOpenFile?: (path: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onOpenChange,
  onCreateFile,
  onSaveAll,
  onToggleTerminal,
  onTogglePreview,
  files = [],
  onOpenFile
}) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  const commands: Command[] = [
    // File commands
    {
      id: 'create-file',
      title: 'Create New File',
      description: 'Create a new file in the project',
      category: 'file',
      shortcut: 'Ctrl+N',
      icon: <File className="h-4 w-4" />,
      action: () => {
        const fileName = prompt('Enter file name:');
        if (fileName && onCreateFile) {
          onCreateFile(fileName);
        }
      }
    },
    {
      id: 'save-all',
      title: 'Save All Files',
      description: 'Save all modified files',
      category: 'file',
      shortcut: 'Ctrl+Shift+S',
      icon: <Save className="h-4 w-4" />,
      action: () => onSaveAll?.()
    },
    // View commands
    {
      id: 'toggle-terminal',
      title: 'Toggle Terminal',
      description: 'Show or hide the integrated terminal',
      category: 'view',
      shortcut: 'Ctrl+`',
      icon: <Terminal className="h-4 w-4" />,
      action: () => onToggleTerminal?.()
    },
    {
      id: 'toggle-preview',
      title: 'Toggle Preview',
      description: 'Show or hide the live preview',
      category: 'view',
      shortcut: 'Ctrl+Shift+P',
      icon: <Eye className="h-4 w-4" />,
      action: () => onTogglePreview?.()
    },
    // Editor commands
    {
      id: 'format-document',
      title: 'Format Document',
      description: 'Format the current document',
      category: 'editor',
      shortcut: 'Shift+Alt+F',
      icon: <Code className="h-4 w-4" />,
      action: () => {
        // This would trigger Monaco's format command
        console.log('Format document');
      }
    },
    // Git commands
    {
      id: 'git-status',
      title: 'Git Status',
      description: 'Show git repository status',
      category: 'git',
      icon: <GitBranch className="h-4 w-4" />,
      action: () => {
        console.log('Git status');
      }
    },
    // General commands
    {
      id: 'settings',
      title: 'Open Settings',
      description: 'Open editor settings',
      category: 'general',
      shortcut: 'Ctrl+,',
      icon: <Settings className="h-4 w-4" />,
      action: () => {
        console.log('Open settings');
      }
    },
    {
      id: 'refresh',
      title: 'Refresh Preview',
      description: 'Refresh the live preview',
      category: 'view',
      shortcut: 'Ctrl+R',
      icon: <RefreshCw className="h-4 w-4" />,
      action: () => {
        window.location.reload();
      }
    }
  ];

  // Add file commands for quick file opening
  const fileCommands: Command[] = files.map(file => ({
    id: `open-${file.path}`,
    title: `Open ${file.name}`,
    description: `Open file: ${file.path}`,
    category: 'file' as const,
    icon: <File className="h-4 w-4" />,
    action: () => onOpenFile?.(file.path)
  }));

  const allCommands = [...commands, ...fileCommands];

  const filteredCommands = allCommands.filter(command =>
    command.title.toLowerCase().includes(query.toLowerCase()) ||
    command.description.toLowerCase().includes(query.toLowerCase())
  );

  const groupedCommands = filteredCommands.reduce((acc, command) => {
    if (!acc[command.category]) {
      acc[command.category] = [];
    }
    acc[command.category].push(command);
    return acc;
  }, {} as Record<string, Command[]>);

  const categoryLabels = {
    file: 'File',
    editor: 'Editor',
    view: 'View',
    git: 'Git',
    terminal: 'Terminal',
    general: 'General'
  };

  const categoryOrder = ['file', 'editor', 'view', 'git', 'terminal', 'general'];

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [open]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, filteredCommands.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredCommands[selectedIndex]) {
        filteredCommands[selectedIndex].action();
        onOpenChange(false);
      }
    } else if (e.key === 'Escape') {
      onOpenChange(false);
    }
  };

  let commandIndex = 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0" onKeyDown={handleKeyDown}>
        <div className="border-b border-border p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Type a command or search..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-10 border-none focus:ring-0 focus:ring-offset-0"
              autoFocus
            />
          </div>
        </div>

        <ScrollArea className="max-h-96">
          <div className="p-2">
            {categoryOrder.map(category => {
              if (!groupedCommands[category] || groupedCommands[category].length === 0) {
                return null;
              }

              return (
                <div key={category} className="mb-4">
                  <div className="px-3 py-2">
                    <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                      {categoryLabels[category]}
                    </h3>
                  </div>
                  <div className="space-y-1">
                    {groupedCommands[category].map((command) => {
                      const isSelected = commandIndex === selectedIndex;
                      const currentIndex = commandIndex++;
                      
                      return (
                        <div
                          key={command.id}
                          className={`
                            flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer transition-colors
                            ${isSelected ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/50'}
                          `}
                          onClick={() => {
                            command.action();
                            onOpenChange(false);
                          }}
                          onMouseEnter={() => setSelectedIndex(currentIndex)}
                        >
                          <div className="text-muted-foreground">
                            {command.icon}
                          </div>
                          <div className="flex-1">
                            <div className="font-medium">{command.title}</div>
                            <div className="text-sm text-muted-foreground">
                              {command.description}
                            </div>
                          </div>
                          {command.shortcut && (
                            <Badge variant="secondary" className="text-xs">
                              {command.shortcut}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {filteredCommands.length === 0 && (
              <div className="text-center py-6 text-muted-foreground">
                No commands found for "{query}"
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};