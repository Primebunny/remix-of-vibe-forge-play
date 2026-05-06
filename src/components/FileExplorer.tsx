import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  FileText, 
  Folder, 
  FolderOpen, 
  Plus, 
  MoreHorizontal,
  Code,
  Image,
  Settings
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  extension?: string;
  children?: FileItem[];
  content?: string;
}

interface FileExplorerProps {
  onFileSelect: (file: FileItem) => void;
  className?: string;
}

const FileExplorer: React.FC<FileExplorerProps> = ({ onFileSelect, className }) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root', 'src']));
  const [selectedFile, setSelectedFile] = useState<string>('index.html');

  // Estructura de archivos inicial
  const [fileStructure] = useState<FileItem[]>([
    {
      id: 'root',
      name: 'Mi Proyecto',
      type: 'folder',
      children: [
        {
          id: 'index.html',
          name: 'index.html',
          type: 'file',
          extension: 'html',
          content: `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mi App</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <h1>¡Hola Mundo!</h1>
        <p>Esta es mi primera aplicación</p>
        <button onclick="cambiarColor()">Cambiar Color</button>
    </div>
    <script src="script.js"></script>
</body>
</html>`
        },
        {
          id: 'styles.css',
          name: 'styles.css',
          type: 'file',
          extension: 'css',
          content: `body {
    font-family: Arial, sans-serif;
    margin: 0;
    padding: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
}

.container {
    max-width: 600px;
    margin: 0 auto;
    text-align: center;
    padding: 2rem;
}

button {
    background: rgba(255,255,255,0.2);
    border: none;
    color: white;
    padding: 10px 20px;
    border-radius: 5px;
    cursor: pointer;
    transition: all 0.3s ease;
}

button:hover {
    background: rgba(255,255,255,0.3);
}`
        },
        {
          id: 'script.js',
          name: 'script.js',
          type: 'file',
          extension: 'js',
          content: `function cambiarColor() {
    const colores = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
    ];
    
    const colorAleatorio = colores[Math.floor(Math.random() * colores.length)];
    document.body.style.background = colorAleatorio;
}

console.log('Aplicación cargada correctamente!');`
        },
        {
          id: 'src',
          name: 'src',
          type: 'folder',
          children: [
            {
              id: 'components',
              name: 'components',
              type: 'folder',
              children: []
            },
            {
              id: 'assets',
              name: 'assets',
              type: 'folder',
              children: []
            }
          ]
        }
      ]
    }
  ]);

  const toggleFolder = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  const handleFileClick = (file: FileItem) => {
    if (file.type === 'file') {
      setSelectedFile(file.id);
      onFileSelect(file);
    } else {
      toggleFolder(file.id);
    }
  };

  const getFileIcon = (file: FileItem) => {
    if (file.type === 'folder') {
      return expandedFolders.has(file.id) ? 
        <FolderOpen className="w-4 h-4 text-warning" /> : 
        <Folder className="w-4 h-4 text-warning" />;
    }

    switch (file.extension) {
      case 'html':
        return <FileText className="w-4 h-4 text-orange-400" />;
      case 'css':
        return <Code className="w-4 h-4 text-blue-400" />;
      case 'js':
        return <Code className="w-4 h-4 text-yellow-400" />;
      case 'png':
      case 'jpg':
      case 'svg':
        return <Image className="w-4 h-4 text-green-400" />;
      default:
        return <FileText className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const renderFileTree = (files: FileItem[], depth = 0) => {
    return files.map((file) => (
      <div key={file.id}>
        <div
          className={`flex items-center gap-2 p-2 rounded cursor-pointer hover:bg-muted/50 transition-colors ${
            selectedFile === file.id ? 'bg-primary/20 text-primary' : ''
          }`}
          style={{ paddingLeft: `${depth * 16 + 8}px` }}
          onClick={() => handleFileClick(file)}
        >
          {getFileIcon(file)}
          <span className="text-sm flex-1">{file.name}</span>
          
          {file.type === 'folder' && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100">
                  <MoreHorizontal className="w-3 h-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem>
                  <Plus className="w-4 h-4 mr-2" />
                  Nuevo Archivo
                </DropdownMenuItem>
                <DropdownMenuItem>
                  <Folder className="w-4 h-4 mr-2" />
                  Nueva Carpeta
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
        
        {file.type === 'folder' && 
         file.children && 
         expandedFolders.has(file.id) && 
         renderFileTree(file.children, depth + 1)}
      </div>
    ));
  };

  return (
    <Card className={`h-full bg-editor-sidebar border-border ${className}`}>
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground">Explorador</h3>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <Plus className="w-3 h-3" />
            </Button>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
              <Settings className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>
      
      <div className="p-2 overflow-auto flex-1">
        <div className="space-y-1 group">
          {renderFileTree(fileStructure)}
        </div>
      </div>
    </Card>
  );
};

export default FileExplorer;