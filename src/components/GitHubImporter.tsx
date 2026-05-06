import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from '@/hooks/use-toast';
import { GitBranch, Download, Loader2 } from 'lucide-react';

interface GitHubImporterProps {
  onProjectLoaded: (html: string, css: string, js: string) => void;
}

interface GitHubFile {
  name: string;
  path: string;
  type: string;
  content?: string;
}

export const GitHubImporter: React.FC<GitHubImporterProps> = ({ onProjectLoaded }) => {
  const [repoUrl, setRepoUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showDialog, setShowDialog] = useState(false);

  const parseGitHubUrl = (url: string) => {
    const regex = /github\.com\/([^\/]+)\/([^\/]+)/;
    const match = url.match(regex);
    if (!match) throw new Error('URL de GitHub inválida');
    
    return {
      owner: match[1],
      repo: match[2].replace('.git', '')
    };
  };

  const fetchFileContent = async (owner: string, repo: string, path: string): Promise<string> => {
    const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`);
    if (!response.ok) throw new Error(`Error al obtener ${path}`);
    
    const data = await response.json();
    if (data.content) {
      return atob(data.content);
    }
    return '';
  };

  const detectProjectFiles = async (owner: string, repo: string): Promise<{ html: string; css: string; js: string }> => {
    try {
      // Intentar obtener archivos comunes
      const files = {
        html: '',
        css: '',
        js: ''
      };

      // Buscar index.html o similar
      const htmlCandidates = ['index.html', 'src/index.html', 'public/index.html', 'dist/index.html'];
      for (const candidate of htmlCandidates) {
        try {
          files.html = await fetchFileContent(owner, repo, candidate);
          break;
        } catch (e) {
          // Continuar con el siguiente candidato
        }
      }

      // Buscar CSS
      const cssCandidates = ['style.css', 'styles.css', 'src/style.css', 'src/styles.css', 'css/style.css'];
      for (const candidate of cssCandidates) {
        try {
          files.css = await fetchFileContent(owner, repo, candidate);
          break;
        } catch (e) {
          // Continuar con el siguiente candidato
        }
      }

      // Buscar JavaScript
      const jsCandidates = ['script.js', 'main.js', 'app.js', 'src/script.js', 'src/main.js', 'src/app.js', 'js/script.js'];
      for (const candidate of jsCandidates) {
        try {
          files.js = await fetchFileContent(owner, repo, candidate);
          break;
        } catch (e) {
          // Continuar con el siguiente candidato
        }
      }

      // Si no encontramos HTML, crear uno básico
      if (!files.html) {
        files.html = `<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Proyecto de GitHub</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div class="container">
        <h1>Proyecto importado desde GitHub</h1>
        <p>Proyecto cargado desde: <a href="https://github.com/${owner}/${repo}" target="_blank">${owner}/${repo}</a></p>
    </div>
    <script src="script.js"></script>
</body>
</html>`;
      }

      return files;
    } catch (error) {
      throw new Error('Error al detectar archivos del proyecto');
    }
  };

  const handleImport = async () => {
    if (!repoUrl.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingresa una URL de GitHub válida",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const { owner, repo } = parseGitHubUrl(repoUrl);
      const files = await detectProjectFiles(owner, repo);
      
      onProjectLoaded(files.html, files.css, files.js);
      
      toast({
        title: "Proyecto importado",
        description: `Proyecto ${repo} cargado exitosamente desde GitHub`
      });
      
      setShowDialog(false);
      setRepoUrl('');
    } catch (error) {
      toast({
        title: "Error al importar",
        description: error instanceof Error ? error.message : "Error desconocido",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={showDialog} onOpenChange={setShowDialog}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <GitBranch className="h-4 w-4" />
          Importar desde GitHub
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Importar Proyecto desde GitHub</DialogTitle>
          <DialogDescription>
            Ingresa la URL del repositorio de GitHub para importar el proyecto.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="repo-url">URL del Repositorio</Label>
            <Input
              id="repo-url"
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="https://github.com/usuario/repositorio"
              disabled={isLoading}
            />
            <p className="text-xs text-muted-foreground mt-1">
              Ejemplo: https://github.com/usuario/mi-proyecto
            </p>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={handleImport}
              disabled={isLoading || !repoUrl.trim()}
              className="flex-1"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Importando...
                </>
              ) : (
                <>
                  <Download className="h-4 w-4 mr-2" />
                  Importar Proyecto
                </>
              )}
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowDialog(false)}
              disabled={isLoading}
            >
              Cancelar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};