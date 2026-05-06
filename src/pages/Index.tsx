import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { MonacoEditor } from '@/components/MonacoEditor';
import { EditorTabs } from '@/components/EditorTabs';
import { EnhancedFileExplorer } from '@/components/EnhancedFileExplorer';
import EnhancedPreview from '@/components/EnhancedPreview';
import EnhancedAIChat from '@/components/EnhancedAIChat';
import { GitHubImporter } from '@/components/GitHubImporter';
import { Terminal } from '@/components/Terminal';
import { CommandPalette } from '@/components/CommandPalette';
import { GlobalSearch } from '@/components/GlobalSearch';
import { CollaborationPanel } from '@/components/CollaborationPanel';
import { DeploymentManager } from '@/components/DeploymentManager';
import { GitHubManager, GitCommitPanel, GitSyncNotification } from '@/components/github';
import { useGitHub } from '@/hooks/useGitHub';
import { Button } from '@/components/ui/button';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { 
  Code, 
  Eye, 
  FolderOpen, 
  Play, 
  Sparkles, 
  MessageSquare, 
  Save,
  Terminal as TerminalIcon,
  Search,
  Command,
  Rocket,
  Users,
  Menu,
  X,
  GitBranch
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useProject, ProjectFile } from '@/hooks/useProject';
import { useAuth } from '@/hooks/useAuth';
import { useCollaboration } from '@/hooks/useCollaboration';
import { useDebounce } from '@/hooks/useDebounce';
import { useThrottle } from '@/hooks/useThrottle';
import { StatusBar } from '@/components/StatusBar';
import { ProjectHistory } from '@/components/ProjectHistory';

const Index = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { id: projectId } = useParams();
  const { project, loading, saving, saveFile, createFile, deleteFile } = useProject(projectId);
  
  const [openFiles, setOpenFiles] = useState<ProjectFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [unsavedFiles, setUnsavedFiles] = useState<Set<string>>(new Set());
  const [fileContents, setFileContents] = useState<Map<string, string>>(new Map());
  
  // UI States - Similar to Lovable
  const [showLeftPanel, setShowLeftPanel] = useState(true);
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [leftPanelTab, setLeftPanelTab] = useState<'files' | 'search' | 'git'>('files');
  const [rightPanelTab, setRightPanelTab] = useState<'ai' | 'preview' | 'github'>('ai');
  const [showTerminal, setShowTerminal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [showDeployment, setShowDeployment] = useState(false);
  
  // Collaboration
  const collaboration = useCollaboration(projectId || null);
  const throttledUpdateCollaboration = useThrottle(collaboration.updateSession, 500);
  
  // GitHub sync
  const github = useGitHub(projectId || null);
  const [pulling, setPulling] = useState(false);

  const handlePullFromNotification = useCallback(async () => {
    setPulling(true);
    const result = await github.pullChanges();
    setPulling(false);
    return result;
  }, [github]);

  const openFile = useCallback((file: ProjectFile) => {
    if (!openFiles.find(f => f.id === file.id)) {
      setOpenFiles(prev => [...prev, file]);
      setFileContents(prev => new Map(prev.set(file.id, file.content)));
    }
    setActiveFileId(file.id);
    
    throttledUpdateCollaboration({
      active_file: file.file_path
    });
  }, [openFiles, throttledUpdateCollaboration]);

  const closeFile = useCallback((fileId: string) => {
    const isUnsaved = unsavedFiles.has(fileId);
    
    if (isUnsaved) {
      if (!confirm('¿Cerrar archivo sin guardar los cambios?')) {
        return;
      }
    }

    setOpenFiles(prev => prev.filter(f => f.id !== fileId));
    setFileContents(prev => {
      const newMap = new Map(prev);
      newMap.delete(fileId);
      return newMap;
    });
    setUnsavedFiles(prev => {
      const newSet = new Set(prev);
      newSet.delete(fileId);
      return newSet;
    });

    if (activeFileId === fileId) {
      const remainingFiles = openFiles.filter(f => f.id !== fileId);
      setActiveFileId(remainingFiles.length > 0 ? remainingFiles[0].id : null);
    }
  }, [activeFileId, openFiles, unsavedFiles]);

  const handleCodeChange = useCallback((newContent: string) => {
    if (!activeFileId) return;
    setFileContents(prev => new Map(prev.set(activeFileId, newContent)));
    setUnsavedFiles(prev => new Set(prev.add(activeFileId)));
  }, [activeFileId]);

  const debouncedFileContents = useDebounce(fileContents, 1000);

  const handleSave = useCallback(async () => {
    if (!activeFileId || !project) return;

    const file = openFiles.find(f => f.id === activeFileId);
    const content = fileContents.get(activeFileId);
    
    if (file && content !== undefined) {
      await saveFile(file.file_path, content, file.file_type);
      setUnsavedFiles(prev => {
        const newSet = new Set(prev);
        newSet.delete(activeFileId);
        return newSet;
      });
      
      toast({
        title: "Archivo guardado",
        description: `${file.file_path} se ha guardado correctamente`,
      });
    }
  }, [activeFileId, openFiles, fileContents, project, saveFile, toast]);

  const handleRun = useCallback(() => {
    toast({
      title: "¡Código ejecutado!",
      description: "La vista previa se ha actualizado",
    });
  }, [toast]);

  const handleFileGenerated = useCallback(async (fileName: string, content: string, fileType: ProjectFile['file_type']) => {
    if (!project) return;
    await createFile(fileName, fileType);
    setTimeout(async () => {
      await saveFile(fileName, content, fileType);
    }, 100);
  }, [project, createFile, saveFile]);

  const handleSaveAll = async () => {
    for (const fileId of unsavedFiles) {
      const file = openFiles.find(f => f.id === fileId);
      const content = fileContents.get(fileId);
      if (file && content !== undefined) {
        await saveFile(file.file_path, content, file.file_type);
      }
    }
    setUnsavedFiles(new Set());
  };

  const handleCreateFileFromPalette = async (fileName: string) => {
    const fileType = fileName.endsWith('.tsx') || fileName.endsWith('.jsx') ? 'tsx' :
                     fileName.endsWith('.ts') ? 'ts' :
                     fileName.endsWith('.css') ? 'css' :
                     fileName.endsWith('.html') ? 'html' :
                     fileName.endsWith('.json') ? 'json' :
                     fileName.endsWith('.md') ? 'md' : 'js';
    
    await createFile(fileName, fileType as any);
    setShowCommandPalette(false);
  };

  const handleOpenFileFromSearch = (filePath: string, line?: number) => {
    const projectFile = project?.files.find(f => f.file_path === filePath);
    if (projectFile) {
      openFile(projectFile);
      setShowGlobalSearch(false);
    }
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case 'k':
            e.preventDefault();
            setShowCommandPalette(true);
            break;
          case 'f':
            if (e.shiftKey) {
              e.preventDefault();
              setShowGlobalSearch(true);
            }
            break;
          case 's':
            e.preventDefault();
            if (e.shiftKey) {
              handleSaveAll();
            } else {
              handleSave();
            }
            break;
          case '`':
            e.preventDefault();
            setShowTerminal(!showTerminal);
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCommandPalette, showGlobalSearch, showTerminal, handleSave, handleSaveAll]);

  // Auto-save
  useEffect(() => {
    if (unsavedFiles.size > 0 && debouncedFileContents.size > 0) {
      const autoSave = async () => {
        for (const fileId of unsavedFiles) {
          const file = openFiles.find(f => f.id === fileId);
          const content = debouncedFileContents.get(fileId);
          if (file && content !== undefined) {
            await saveFile(file.file_path, content, file.file_type);
          }
        }
        setUnsavedFiles(new Set());
      };
      
      autoSave();
    }
  }, [debouncedFileContents, unsavedFiles, openFiles, saveFile]);

  // Memoized preview content
  const previewContent = useMemo(() => {
    const htmlFile = project?.files.find(f => f.file_type === 'html');
    const cssFile = project?.files.find(f => f.file_type === 'css');
    const jsFile = project?.files.find(f => f.file_type === 'js');

    return {
      html: htmlFile ? (fileContents.get(htmlFile.id) ?? htmlFile.content) : '',
      css: cssFile ? (fileContents.get(cssFile.id) ?? cssFile.content) : '',
      js: jsFile ? (fileContents.get(jsFile.id) ?? jsFile.content) : ''
    };
  }, [project?.files, fileContents]);

  const getLanguageFromFileType = (fileType: string): string => {
    switch (fileType) {
      case 'html': return 'html';
      case 'css': return 'css';
      case 'js': return 'javascript';
      case 'ts': return 'typescript';
      case 'tsx': return 'typescript';
      case 'json': return 'json';
      case 'md': return 'markdown';
      default: return 'plaintext';
    }
  };

  if (loading) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-5 h-5 text-white animate-pulse" />
          </div>
          <p className="text-muted-foreground">Cargando proyecto...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Debes iniciar sesión para acceder al editor</p>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Proyecto no encontrado</p>
        </div>
      </div>
    );
  }

  const activeFile = activeFileId ? openFiles.find(f => f.id === activeFileId) : null;
  const activeContent = activeFileId ? fileContents.get(activeFileId) : '';

  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Git Sync Notification */}
      <GitSyncNotification
        syncStatus={github.syncStatus}
        onPull={handlePullFromNotification}
        onRefresh={github.checkForRemoteChanges}
        onDismiss={github.dismissSyncNotification}
        pulling={pulling}
      />
      {/* Header estilo Lovable - Oculto en móvil */}
      <header className="h-12 bg-card border-b border-border md:flex items-center justify-between px-4 flex-shrink-0 hidden">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-primary flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-white" />
            </div>
            <span className="text-sm font-medium">{project.name}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSave}
            disabled={!activeFileId || saving}
            className="h-8 px-3 text-xs"
          >
            <Save className="w-3 h-3 mr-1" />
            {saving ? 'Guardando...' : 'Guardar'}
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowCommandPalette(true)}
            className="h-8 px-3 text-xs"
          >
            <Command className="w-3 h-3 mr-1" />
            Comandos
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowTerminal(!showTerminal)}
            className="h-8 px-3 text-xs"
          >
            <TerminalIcon className="w-3 h-3 mr-1" />
            Terminal
          </Button>

          <ProjectHistory
            projectId={projectId}
            files={project.files}
            onRestored={() => projectId && window.location.reload()}
          />

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDeployment(true)}
            className="h-8 px-3 text-xs"
          >
            <Rocket className="w-3 h-3 mr-1" />
            Publicar
          </Button>
        </div>
      </header>

      {/* Mobile Header */}
      <header className="h-14 bg-card border-b border-border md:hidden flex items-center justify-between px-4 flex-shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowLeftPanel(!showLeftPanel)}
            className="h-8 w-8 p-0 md:hidden"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-primary flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-white" />
            </div>
            <span className="text-sm font-medium truncate max-w-[120px]">{project.name}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSave}
            disabled={!activeFileId || saving}
            className="h-8 w-8 p-0"
          >
            <Save className="w-3 h-3" />
          </Button>
          <ProjectHistory
            projectId={projectId}
            files={project.files}
            onRestored={() => projectId && window.location.reload()}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowDeployment(true)}
            className="h-8 w-8 p-0"
          >
            <Rocket className="w-3 h-3" />
          </Button>
        </div>
      </header>

      {/* Desktop Layout */}
      <div className="flex-1 hidden md:flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal" className="h-full">
          {/* Left Panel - Files */}
          {showLeftPanel && (
            <>
              <ResizablePanel defaultSize={20} minSize={15} maxSize={30}>
                <div className="h-full bg-card border-r border-border flex flex-col">
                  {/* Panel Header */}
                  <div className="h-10 border-b border-border flex items-center justify-between px-3">
                    <div className="flex items-center gap-1">
                      <Button
                        variant={leftPanelTab === 'files' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setLeftPanelTab('files')}
                        className="h-7 px-2 text-xs"
                      >
                        <FolderOpen className="w-3 h-3 mr-1" />
                        Archivos
                      </Button>
                      <Button
                        variant={leftPanelTab === 'search' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setLeftPanelTab('search')}
                        className="h-7 px-2 text-xs"
                      >
                        <Search className="w-3 h-3 mr-1" />
                        Buscar
                      </Button>
                      <Button
                        variant={leftPanelTab === 'git' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setLeftPanelTab('git')}
                        className="h-7 px-2 text-xs"
                      >
                        <GitBranch className="w-3 h-3 mr-1" />
                        Git
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowLeftPanel(false)}
                      className="h-6 w-6 p-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                  
                  {/* Panel Content */}
                  <div className="flex-1 overflow-hidden">
                    {leftPanelTab === 'files' && (
                      <EnhancedFileExplorer 
                        files={project.files}
                        onFileSelect={openFile}
                        onFileCreate={createFile}
                        onFileDelete={deleteFile}
                        className="h-full border-0"
                      />
                    )}
                    {leftPanelTab === 'search' && (
                      <div className="p-4 text-center text-muted-foreground text-sm">
                        Función de búsqueda avanzada
                      </div>
                    )}
                    {leftPanelTab === 'git' && (
                      <GitCommitPanel
                        projectId={project.id}
                        files={project.files}
                        unsavedFiles={unsavedFiles}
                        fileContents={fileContents}
                      />
                    )}
                  </div>
                </div>
              </ResizablePanel>
              <ResizableHandle className="w-1 bg-border hover:bg-accent transition-colors" />
            </>
          )}

          {/* Center Panel - Editor */}
          <ResizablePanel defaultSize={showLeftPanel && showRightPanel ? 50 : showLeftPanel || showRightPanel ? 70 : 100} minSize={30}>
            <div className="h-full flex flex-col">
              {/* Tabs */}
              <div className="h-10 border-b border-border">
                <EditorTabs 
                  openFiles={openFiles}
                  activeFileId={activeFileId}
                  onFileSelect={setActiveFileId}
                  onFileClose={closeFile}
                  unsavedFiles={unsavedFiles}
                />
              </div>
              
              {/* Editor */}
              <div className="flex-1 overflow-hidden">
                {activeFile ? (
                  <MonacoEditor
                    value={activeContent || ''}
                    onChange={handleCodeChange}
                    language={getLanguageFromFileType(activeFile.file_type)}
                    path={activeFile.file_path}
                    className="h-full"
                  />
                ) : (
                  <div className="h-full flex items-center justify-center bg-card/50">
                    <div className="text-center max-w-md">
                      <div className="w-16 h-16 rounded-full bg-gradient-primary/10 flex items-center justify-center mx-auto mb-4">
                        <Code className="w-8 h-8 text-primary/60" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">¡Bienvenido al Editor!</h3>
                      <p className="text-sm text-muted-foreground mb-4">
                        Selecciona un archivo para comenzar a editar o genera código con IA
                      </p>
                      <div className="flex gap-2 justify-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowLeftPanel(true);
                            setLeftPanelTab('files');
                          }}
                        >
                          <FolderOpen className="w-4 h-4 mr-2" />
                          Ver archivos
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setShowRightPanel(true);
                            setRightPanelTab('ai');
                          }}
                        >
                          <Sparkles className="w-4 h-4 mr-2" />
                          Generar con IA
                        </Button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </ResizablePanel>

          {/* Right Panel - AI Chat / Preview */}
          {showRightPanel && (
            <>
              <ResizableHandle className="w-1 bg-border hover:bg-accent transition-colors" />
              <ResizablePanel defaultSize={30} minSize={25} maxSize={40}>
                <div className="h-full bg-card border-l border-border flex flex-col">
                  {/* Panel Header */}
                  <div className="h-10 border-b border-border flex items-center justify-between px-3">
                    <div className="flex items-center gap-1">
                      <Button
                        variant={rightPanelTab === 'ai' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setRightPanelTab('ai')}
                        className="h-7 px-2 text-xs"
                      >
                        <MessageSquare className="w-3 h-3 mr-1" />
                        Chat IA
                      </Button>
                      <Button
                        variant={rightPanelTab === 'preview' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setRightPanelTab('preview')}
                        className="h-7 px-2 text-xs"
                      >
                        <Eye className="w-3 h-3 mr-1" />
                        Preview
                      </Button>
                      <Button
                        variant={rightPanelTab === 'github' ? 'secondary' : 'ghost'}
                        size="sm"
                        onClick={() => setRightPanelTab('github')}
                        className="h-7 px-2 text-xs"
                      >
                        <GitBranch className="w-3 h-3 mr-1" />
                        GitHub
                      </Button>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowRightPanel(false)}
                      className="h-6 w-6 p-0"
                    >
                      <X className="w-3 h-3" />
                    </Button>
                  </div>
                  
                  {/* Panel Content */}
                  <div className="flex-1 overflow-hidden">
                    {rightPanelTab === 'ai' && (
                      <EnhancedAIChat 
                        onFileGenerated={handleFileGenerated}
                        currentProject={project ? {
                          id: project.id,
                          name: project.name,
                          files: project.files
                        } : null}
                        className="h-full border-0"
                      />
                    )}
                    {rightPanelTab === 'preview' && (
                      <div className="h-full">
                        <EnhancedPreview 
                          htmlCode={previewContent.html}
                          cssCode={previewContent.css}
                          jsCode={previewContent.js}
                        />
                      </div>
                    )}
                    {rightPanelTab === 'github' && (
                      <GitHubManager
                        projectId={project.id}
                        onRepoLinked={() => {
                          setLeftPanelTab('git');
                        }}
                      />
                    )}
                  </div>
                </div>
              </ResizablePanel>
            </>
          )}
        </ResizablePanelGroup>
      </div>

      {/* Mobile Layout */}
      <div className="flex-1 md:hidden flex flex-col overflow-hidden">
        {/* Mobile File Explorer (slide-in panel) */}
        {showLeftPanel && (
          <div className="absolute inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden">
            <div className="w-80 max-w-[90vw] h-full bg-card border-r border-border flex flex-col">
              <div className="h-14 border-b border-border flex items-center justify-between px-4">
                <h2 className="font-semibold">Archivos del Proyecto</h2>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowLeftPanel(false)}
                  className="h-8 w-8 p-0"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex-1 overflow-hidden">
                <EnhancedFileExplorer 
                  files={project.files}
                  onFileSelect={(file) => {
                    openFile(file);
                    setShowLeftPanel(false);
                  }}
                  onFileCreate={createFile}
                  onFileDelete={deleteFile}
                  className="h-full border-0"
                />
              </div>
            </div>
          </div>
        )}

        {/* Main content area for mobile */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Bottom Tab Bar for Mobile */}
          <div className="order-2 bg-card border-t border-border flex-shrink-0">
            <div className="flex h-16">
              <button
                onClick={() => setRightPanelTab('ai')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  rightPanelTab === 'ai'
                    ? 'text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <MessageSquare className="w-5 h-5" />
                <span className="text-xs font-medium">Chat</span>
              </button>
              <button
                onClick={() => setRightPanelTab('preview')}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  rightPanelTab === 'preview'
                    ? 'text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <Eye className="w-5 h-5" />
                <span className="text-xs font-medium">Preview</span>
              </button>
              <button
                onClick={() => setShowTerminal(!showTerminal)}
                className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${
                  showTerminal
                    ? 'text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                }`}
              >
                <TerminalIcon className="w-5 h-5" />
                <span className="text-xs font-medium">Terminal</span>
              </button>
              <button
                onClick={() => setShowCommandPalette(true)}
                className="flex-1 flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              >
                <Command className="w-5 h-5" />
                <span className="text-xs font-medium">Cmd</span>
              </button>
            </div>
          </div>

          {/* Content area */}
          <div className="order-1 flex-1 overflow-hidden">
            {rightPanelTab === 'ai' && (
              <div className="h-full">
                <EnhancedAIChat 
                  onFileGenerated={handleFileGenerated}
                  currentProject={project ? {
                    id: project.id,
                    name: project.name,
                    files: project.files
                  } : null}
                  className="h-full border-0"
                />
              </div>
            )}
            {rightPanelTab === 'preview' && (
              <div className="h-full">
                <EnhancedPreview 
                  htmlCode={previewContent.html}
                  cssCode={previewContent.css}
                  jsCode={previewContent.js}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Panel Toggle Buttons (when panels are hidden) */}
      {!showLeftPanel && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowLeftPanel(true)}
          className="fixed left-2 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0"
        >
          <Menu className="w-4 h-4" />
        </Button>
      )}
      
      {!showRightPanel && (
        <Button
          variant="secondary"
          size="sm"
          onClick={() => setShowRightPanel(true)}
          className="fixed right-2 top-1/2 -translate-y-1/2 z-10 h-8 w-8 p-0"
        >
          <MessageSquare className="w-4 h-4" />
        </Button>
      )}

      {/* Status Bar */}
      <StatusBar 
        activeFile={activeFile}
        activeContent={activeContent || ''}
        unsavedFiles={unsavedFiles}
        saving={saving}
        totalFiles={project.files.length}
        isConnected={collaboration.isConnected}
        className="h-6"
      />

      {/* Terminal */}
      {showTerminal && (
        <div className="h-64 border-t border-border bg-card">
          <div className="h-8 border-b border-border flex items-center justify-between px-3">
            <span className="text-sm font-medium">Terminal</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowTerminal(false)}
              className="h-6 w-6 p-0"
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
          <div className="h-56">
            <Terminal />
          </div>
        </div>
      )}

      {/* Modals */}
      {showCommandPalette && (
        <CommandPalette
          open={showCommandPalette}
          onOpenChange={setShowCommandPalette}
          files={project.files.map(f => ({ path: f.file_path, name: f.file_path.split('/').pop() || f.file_path }))}
          onOpenFile={(path) => {
            const file = project.files.find(f => f.file_path === path);
            if (file) openFile(file);
          }}
          onCreateFile={handleCreateFileFromPalette}
        />
      )}

      {showGlobalSearch && (
        <GlobalSearch
          open={showGlobalSearch}
          onOpenChange={setShowGlobalSearch}
          files={project.files}
          onOpenFile={handleOpenFileFromSearch}
        />
      )}

      {showDeployment && (
        <DeploymentManager
          open={showDeployment}
          onOpenChange={setShowDeployment}
          projectId={project.id}
          projectName={project.name}
        />
      )}
    </div>
  );
};

export default Index;
