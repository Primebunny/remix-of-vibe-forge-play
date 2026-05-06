import React, { useState } from 'react';
import { 
  FolderOpen, 
  FolderClosed, 
  FileText, 
  Plus, 
  Settings,
  Trash2,
  Edit3,
  Search
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { 
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { ProjectFile } from '@/hooks/useProject';

interface FileNode {
  name: string;
  path: string;
  type: 'file' | 'folder';
  file?: ProjectFile;
  children?: FileNode[];
}

interface EnhancedFileExplorerProps {
  files: ProjectFile[];
  onFileSelect: (file: ProjectFile) => void;
  onFileCreate: (path: string, type: ProjectFile['file_type']) => void;
  onFileDelete: (fileId: string) => void;
  className?: string;
}

export const EnhancedFileExplorer: React.FC<EnhancedFileExplorerProps> = ({
  files,
  onFileSelect,
  onFileCreate,
  onFileDelete,
  className
}) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['']));
  const [searchQuery, setSearchQuery] = useState('');
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [newFileType, setNewFileType] = useState<ProjectFile['file_type']>('js');

  // Build file tree from flat file list
  const buildFileTree = (files: ProjectFile[]): FileNode[] => {
    const tree: FileNode[] = [];
    const folderMap = new Map<string, FileNode>();

    // Filter files based on search query
    const filteredFiles = files.filter(file => 
      file.file_path.toLowerCase().includes(searchQuery.toLowerCase())
    );

    filteredFiles.forEach(file => {
      const pathParts = file.file_path.split('/');
      let currentPath = '';

      // Create folder nodes
      for (let i = 0; i < pathParts.length - 1; i++) {
        const folderName = pathParts[i];
        const parentPath = currentPath;
        currentPath = currentPath ? `${currentPath}/${folderName}` : folderName;

        if (!folderMap.has(currentPath)) {
          const folderNode: FileNode = {
            name: folderName,
            path: currentPath,
            type: 'folder',
            children: []
          };

          folderMap.set(currentPath, folderNode);

          if (parentPath) {
            const parent = folderMap.get(parentPath);
            parent?.children?.push(folderNode);
          } else {
            tree.push(folderNode);
          }
        }
      }

      // Create file node
      const fileName = pathParts[pathParts.length - 1];
      const parentPath = pathParts.slice(0, -1).join('/');
      
      const fileNode: FileNode = {
        name: fileName,
        path: file.file_path,
        type: 'file',
        file
      };

      if (parentPath) {
        const parent = folderMap.get(parentPath);
        parent?.children?.push(fileNode);
      } else {
        tree.push(fileNode);
      }
    });

    return tree;
  };

  const toggleFolder = (folderPath: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderPath)) {
      newExpanded.delete(folderPath);
    } else {
      newExpanded.add(folderPath);
    }
    setExpandedFolders(newExpanded);
  };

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

  const handleCreateFile = () => {
    if (newFileName.trim()) {
      const fullPath = newFileName.startsWith('/') ? newFileName.slice(1) : newFileName;
      onFileCreate(fullPath, newFileType);
      setNewFileName('');
      setShowCreateDialog(false);
    }
  };

  const renderFileTree = (nodes: FileNode[], depth = 0): React.ReactNode => {
    return nodes.map((node) => (
      <div key={node.path}>
        <div 
          className={cn(
            "flex items-center gap-2 px-2 py-1.5 cursor-pointer hover:bg-accent/50 rounded-md group transition-colors",
            "text-sm"
          )}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => {
            if (node.type === 'folder') {
              toggleFolder(node.path);
            } else if (node.file) {
              onFileSelect(node.file);
            }
          }}
        >
          {node.type === 'folder' ? (
            expandedFolders.has(node.path) ? (
              <FolderOpen className="w-4 h-4 text-accent-foreground" />
            ) : (
              <FolderClosed className="w-4 h-4 text-accent-foreground" />
            )
          ) : (
            <span className="text-base">{getFileIcon(node.file?.file_type || 'js')}</span>
          )}
          
          <span className="flex-1 truncate">{node.name}</span>
          
          {node.type === 'file' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-6 h-6 p-0 opacity-0 group-hover:opacity-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Settings className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => node.file && onFileSelect(node.file)}>
                  <Edit3 className="w-4 h-4 mr-2" />
                  Abrir
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  className="text-destructive"
                  onClick={() => node.file && onFileDelete(node.file.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        
        {node.type === 'folder' && 
         expandedFolders.has(node.path) && 
         node.children && 
         renderFileTree(node.children, depth + 1)}
      </div>
    ));
  };

  const fileTree = buildFileTree(files);

  return (
    <div className={cn("h-full bg-transparent", className)}>
      {/* Modern Header */}
      <div className="p-4 border-b border-border/50 bg-muted/20 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-primary/10 flex items-center justify-center">
              <FolderOpen className="w-3 h-3 text-primary" />
            </div>
            <h3 className="text-sm font-semibold">Explorador</h3>
          </div>
          <div className="flex items-center gap-1">
            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="w-8 h-8 p-0">
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Crear Nuevo Archivo</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="fileName">Nombre del archivo</Label>
                    <Input
                      id="fileName"
                      value={newFileName}
                      onChange={(e) => setNewFileName(e.target.value)}
                      placeholder="src/components/MyComponent.tsx"
                      onKeyDown={(e) => e.key === 'Enter' && handleCreateFile()}
                    />
                  </div>
                  <div>
                    <Label htmlFor="fileType">Tipo de archivo</Label>
                    <Select value={newFileType} onValueChange={(value: ProjectFile['file_type']) => setNewFileType(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="js">JavaScript (.js)</SelectItem>
                        <SelectItem value="ts">TypeScript (.ts)</SelectItem>
                        <SelectItem value="tsx">React Component (.tsx)</SelectItem>
                        <SelectItem value="html">HTML (.html)</SelectItem>
                        <SelectItem value="css">CSS (.css)</SelectItem>
                        <SelectItem value="json">JSON (.json)</SelectItem>
                        <SelectItem value="md">Markdown (.md)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleCreateFile} className="w-full">
                    Crear Archivo
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-3 h-3" />
          <Input
            placeholder="Buscar archivos..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 h-7 text-sm bg-card/50 border-border/50 focus:bg-card"
          />
        </div>
      </div>

      {/* File Tree */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {fileTree.length > 0 ? (
            renderFileTree(fileTree)
          ) : (
            <div className="text-center text-muted-foreground text-sm py-8">
              {searchQuery ? 'No se encontraron archivos' : 'No hay archivos en este proyecto'}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};