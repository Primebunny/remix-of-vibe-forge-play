import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export interface ProjectFile {
  id: string;
  file_path: string;
  content: string;
  file_type: 'html' | 'css' | 'js' | 'tsx' | 'ts' | 'json' | 'md';
  updated_at: string;
}

interface DatabaseFile {
  id: string;
  file_path: string;
  content: string;
  file_type: string;
  updated_at: string;
  created_at: string;
  project_id: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  template_type: string;
  is_public: boolean;
  files: ProjectFile[];
}

export const useProject = (projectId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Load project from Supabase
  const loadProject = async (id: string) => {
    if (!user) return;
    
    setLoading(true);
    try {
      // Load project details
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', id)
        .single();

      if (projectError) throw projectError;

      // Load project files
      const { data: filesData, error: filesError } = await supabase
        .from('project_files')
        .select('*')
        .eq('project_id', id)
        .order('file_path');

      if (filesError) throw filesError;

      setProject({
        ...projectData,
        files: (filesData || []).map((file: DatabaseFile): ProjectFile => ({
          id: file.id,
          file_path: file.file_path,
          content: file.content,
          file_type: file.file_type as ProjectFile['file_type'],
          updated_at: file.updated_at
        }))
      });
    } catch (error) {
      console.error('Error loading project:', error);
      toast({
        title: "Error",
        description: "Failed to load project",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Save file content
  const saveFile = async (filePath: string, content: string, fileType: ProjectFile['file_type'] = 'js') => {
    if (!project || !user) return;

    setSaving(true);
    try {
      const existingFile = project.files.find(f => f.file_path === filePath);
      
      if (existingFile) {
        // Update existing file
        const { error } = await supabase
          .from('project_files')
          .update({ content, updated_at: new Date().toISOString() })
          .eq('id', existingFile.id);

        if (error) throw error;

        // Update local state
        setProject(prev => prev ? {
          ...prev,
          files: prev.files.map(f => 
            f.id === existingFile.id 
              ? { ...f, content, updated_at: new Date().toISOString() }
              : f
          )
        } : null);
      } else {
        // Create new file
        const { data, error } = await supabase
          .from('project_files')
          .insert({
            project_id: project.id,
            file_path: filePath,
            content,
            file_type: fileType
          })
          .select()
          .single();

        if (error) throw error;

        // Update local state
        setProject(prev => prev ? {
          ...prev,
          files: [...prev.files, {
            id: data.id,
            file_path: data.file_path,
            content: data.content,
            file_type: data.file_type as ProjectFile['file_type'],
            updated_at: data.updated_at
          }]
        } : null);
      }
    } catch (error) {
      console.error('Error saving file:', error);
      toast({
        title: "Error",
        description: "Failed to save file",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  // Create new file
  const createFile = async (filePath: string, fileType: ProjectFile['file_type'] = 'js') => {
    const defaultContent = getDefaultContent(fileType);
    await saveFile(filePath, defaultContent, fileType);
  };

  // Delete file
  const deleteFile = async (fileId: string) => {
    if (!project || !user) return;

    try {
      const { error } = await supabase
        .from('project_files')
        .delete()
        .eq('id', fileId);

      if (error) throw error;

      setProject(prev => prev ? {
        ...prev,
        files: prev.files.filter(f => f.id !== fileId)
      } : null);

      toast({
        title: "Success",
        description: "File deleted successfully"
      });
    } catch (error) {
      console.error('Error deleting file:', error);
      toast({
        title: "Error",
        description: "Failed to delete file",
        variant: "destructive"
      });
    }
  };

  // Get default content for file types
  const getDefaultContent = (fileType: ProjectFile['file_type']): string => {
    switch (fileType) {
      case 'html':
        return `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Nuevo Proyecto</title>
    <link rel="stylesheet" href="styles.css">
</head>
<body>
    <div class="container">
        <h1>¡Hola Mundo!</h1>
        <p>Bienvenido a tu nuevo proyecto</p>
    </div>
    <script src="script.js"></script>
</body>
</html>`;
      case 'css':
        return `body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    margin: 0;
    padding: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    min-height: 100vh;
}

.container {
    max-width: 800px;
    margin: 0 auto;
    text-align: center;
    padding: 50px 20px;
}

h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

p {
    font-size: 1.2rem;
    opacity: 0.9;
}`;
      case 'js':
        return `// Tu código JavaScript aquí
console.log('¡Proyecto iniciado!');

// Ejemplo de función
function saludar(nombre) {
    return \`¡Hola, \${nombre}!\`;
}

// Agregar interactividad
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM cargado');
    
    // Tu código aquí
});`;
      case 'tsx':
        return `import React from 'react';

interface Props {
  title?: string;
}

export const Component: React.FC<Props> = ({ title = "Hello World" }) => {
  return (
    <div className="container">
      <h1>{title}</h1>
      <p>Welcome to your new React component!</p>
    </div>
  );
};

export default Component;`;
      case 'ts':
        return `// TypeScript file
export interface User {
  id: string;
  name: string;
  email: string;
}

export class ProjectService {
  static async fetchUser(id: string): Promise<User | null> {
    try {
      // Your implementation here
      return null;
    } catch (error) {
      console.error('Error fetching user:', error);
      return null;
    }
  }
}`;
      case 'json':
        return `{
  "name": "my-project",
  "version": "1.0.0",
  "description": "A new project",
  "main": "index.js",
  "scripts": {
    "start": "node index.js"
  }
}`;
      case 'md':
        return `# My Project

## Description
This is a new project created with Code Vibes.

## Getting Started
1. Edit your files
2. See live preview
3. Deploy your project

## Features
- Live preview
- Auto-save
- Version control`;
      default:
        return '';
    }
  };

  useEffect(() => {
    if (projectId && user) {
      loadProject(projectId);
    }
  }, [projectId, user]);

  return {
    project,
    loading,
    saving,
    loadProject,
    saveFile,
    createFile,
    deleteFile
  };
};