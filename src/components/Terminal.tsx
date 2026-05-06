import React, { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Terminal as TerminalIcon, X, Minimize2, Maximize2, Play, Square } from 'lucide-react';

interface TerminalEntry {
  id: string;
  type: 'command' | 'output' | 'error';
  content: string;
  timestamp: Date;
}

interface TerminalProps {
  onClose?: () => void;
  isMinimized?: boolean;
  onMinimize?: () => void;
}

export const Terminal: React.FC<TerminalProps> = ({ 
  onClose, 
  isMinimized = false, 
  onMinimize 
}) => {
  const [entries, setEntries] = useState<TerminalEntry[]>([
    {
      id: '1',
      type: 'output',
      content: 'Welcome to Vibe Forge Terminal v1.0.0',
      timestamp: new Date()
    },
    {
      id: '2',
      type: 'output',
      content: 'Type "help" for available commands',
      timestamp: new Date()
    }
  ]);
  const [currentCommand, setCurrentCommand] = useState('');
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [isRunning, setIsRunning] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const addEntry = (type: TerminalEntry['type'], content: string) => {
    const newEntry: TerminalEntry = {
      id: Date.now().toString(),
      type,
      content,
      timestamp: new Date()
    };
    setEntries(prev => [...prev, newEntry]);
  };

  const executeCommand = async (command: string) => {
    if (!command.trim()) return;

    addEntry('command', `$ ${command}`);
    setIsRunning(true);

    // Add to history
    setCommandHistory(prev => [...prev, command]);
    setHistoryIndex(-1);

    // Simulate command execution
    await new Promise(resolve => setTimeout(resolve, 500));

    const cmd = command.toLowerCase().trim();
    
    switch (cmd) {
      case 'help':
        addEntry('output', 'Available commands:');
        addEntry('output', '  help       - Show this help message');
        addEntry('output', '  clear      - Clear terminal');
        addEntry('output', '  ls         - List files');
        addEntry('output', '  pwd        - Show current directory');
        addEntry('output', '  npm start  - Start development server');
        addEntry('output', '  npm build  - Build project');
        addEntry('output', '  git status - Show git status');
        break;
      
      case 'clear':
        setEntries([]);
        break;
      
      case 'ls':
        addEntry('output', 'src/');
        addEntry('output', 'public/');
        addEntry('output', 'package.json');
        addEntry('output', 'README.md');
        addEntry('output', 'tailwind.config.ts');
        addEntry('output', 'vite.config.ts');
        break;
      
      case 'pwd':
        addEntry('output', '/workspace/vibe-forge-play');
        break;
      
      case 'npm start':
        addEntry('output', '> vibe-forge-play@0.0.0 dev');
        addEntry('output', '> vite');
        addEntry('output', '');
        addEntry('output', '  VITE v5.0.0  ready in 428 ms');
        addEntry('output', '');
        addEntry('output', '  ➜  Local:   http://localhost:5173/');
        addEntry('output', '  ➜  Network: use --host to expose');
        break;
      
      case 'npm build':
        addEntry('output', '> vite build');
        addEntry('output', 'Building for production...');
        addEntry('output', '✓ built in 2.43s');
        addEntry('output', 'dist/ folder created successfully');
        break;
      
      case 'git status':
        addEntry('output', 'On branch main');
        addEntry('output', 'Your branch is up to date with \'origin/main\'.');
        addEntry('output', '');
        addEntry('output', 'Changes not staged for commit:');
        addEntry('output', '  modified:   src/pages/Index.tsx');
        addEntry('output', '  modified:   src/components/EnhancedAIChat.tsx');
        break;
      
      default:
        addEntry('error', `Command not found: ${command}`);
        addEntry('output', 'Type "help" for available commands');
    }

    setIsRunning(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      executeCommand(currentCommand);
      setCurrentCommand('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (commandHistory.length > 0) {
        const newIndex = historyIndex === -1 ? commandHistory.length - 1 : Math.max(0, historyIndex - 1);
        setHistoryIndex(newIndex);
        setCurrentCommand(commandHistory[newIndex]);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex >= 0) {
        const newIndex = historyIndex + 1;
        if (newIndex >= commandHistory.length) {
          setHistoryIndex(-1);
          setCurrentCommand('');
        } else {
          setHistoryIndex(newIndex);
          setCurrentCommand(commandHistory[newIndex]);
        }
      }
    }
  };

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [entries]);

  useEffect(() => {
    if (!isMinimized && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isMinimized]);

  if (isMinimized) {
    return (
      <Card className="fixed bottom-4 left-4 w-64 bg-background/95 backdrop-blur border-border">
        <div className="flex items-center justify-between p-3">
          <div className="flex items-center gap-2">
            <TerminalIcon className="h-4 w-4" />
            <span className="text-sm font-medium">Terminal</span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={onMinimize}
              className="h-6 w-6 p-0"
            >
              <Maximize2 className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-6 w-6 p-0"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card className="fixed bottom-4 left-4 w-96 h-80 bg-background/95 backdrop-blur border-border flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-border">
        <div className="flex items-center gap-2">
          <TerminalIcon className="h-4 w-4" />
          <span className="text-sm font-medium">Terminal</span>
          {isRunning && (
            <div className="flex items-center gap-1">
              <Square className="h-3 w-3 text-orange-500" />
              <span className="text-xs text-muted-foreground">Running</span>
            </div>
          )}
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMinimize}
            className="h-6 w-6 p-0"
          >
            <Minimize2 className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-6 w-6 p-0"
          >
            <X className="h-3 w-3" />
          </Button>
        </div>
      </div>

      {/* Terminal Content */}
      <div className="flex-1 flex flex-col">
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-3">
          <div className="space-y-1 font-mono text-sm">
            {entries.map((entry) => (
              <div key={entry.id} className={`
                ${entry.type === 'command' ? 'text-primary font-medium' : ''}
                ${entry.type === 'error' ? 'text-destructive' : ''}
                ${entry.type === 'output' ? 'text-foreground' : ''}
              `}>
                {entry.content}
              </div>
            ))}
          </div>
        </ScrollArea>

        {/* Input */}
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2 font-mono text-sm">
            <span className="text-primary">$</span>
            <input
              ref={inputRef}
              type="text"
              value={currentCommand}
              onChange={(e) => setCurrentCommand(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a command..."
              className="flex-1 bg-transparent border-none outline-none"
              disabled={isRunning}
            />
            {isRunning && (
              <div className="animate-spin h-3 w-3 border border-primary border-t-transparent rounded-full" />
            )}
          </div>
        </div>
      </div>
    </Card>
  );
};