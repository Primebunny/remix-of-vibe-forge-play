import React, { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  GitCommit,
  Upload,
  Download,
  FileText,
  FilePlus,
  FileEdit,
  FileX,
  Check,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { useGitHub, FileChange } from '@/hooks/useGitHub';
import { ProjectFile } from '@/hooks/useProject';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';

interface GitCommitPanelProps {
  projectId: string;
  files: ProjectFile[];
  unsavedFiles: Set<string>;
  fileContents: Map<string, string>;
}

export const GitCommitPanel: React.FC<GitCommitPanelProps> = ({
  projectId,
  files,
  unsavedFiles,
  fileContents
}) => {
  const github = useGitHub(projectId);
  const [commitMessage, setCommitMessage] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<Set<string>>(new Set());
  const [stagedOpen, setStagedOpen] = useState(true);
  const [changesOpen, setChangesOpen] = useState(true);

  // Calculate file changes based on current content vs saved content
  const fileChanges = useMemo(() => {
    const changes: Array<{
      file: ProjectFile;
      status: 'modified' | 'added';
      newContent: string;
    }> = [];

    files.forEach(file => {
      const currentContent = fileContents.get(file.id);
      if (currentContent !== undefined && currentContent !== file.content) {
        changes.push({
          file,
          status: unsavedFiles.has(file.id) ? 'modified' : 'modified',
          newContent: currentContent
        });
      }
    });

    return changes;
  }, [files, fileContents, unsavedFiles]);

  const stagedFiles = useMemo(() => 
    fileChanges.filter(c => selectedFiles.has(c.file.id)),
    [fileChanges, selectedFiles]
  );

  const unstagedFiles = useMemo(() =>
    fileChanges.filter(c => !selectedFiles.has(c.file.id)),
    [fileChanges, selectedFiles]
  );

  const toggleFileSelection = (fileId: string) => {
    setSelectedFiles(prev => {
      const newSet = new Set(prev);
      if (newSet.has(fileId)) {
        newSet.delete(fileId);
      } else {
        newSet.add(fileId);
      }
      return newSet;
    });
  };

  const stageAll = () => {
    setSelectedFiles(new Set(fileChanges.map(c => c.file.id)));
  };

  const unstageAll = () => {
    setSelectedFiles(new Set());
  };

  const handleCommit = async () => {
    if (!commitMessage.trim() || stagedFiles.length === 0) return;

    const changes: FileChange[] = stagedFiles.map(sf => ({
      path: sf.file.file_path,
      content: sf.newContent,
      status: sf.status
    }));

    github.stageChanges(changes);
    const success = await github.commitAndPush(commitMessage);

    if (success) {
      setCommitMessage('');
      setSelectedFiles(new Set());
    }
  };

  const handlePull = async () => {
    await github.pullChanges();
  };

  const getStatusIcon = (status: 'modified' | 'added' | 'deleted') => {
    switch (status) {
      case 'added':
        return <FilePlus className="w-4 h-4 text-success" />;
      case 'modified':
        return <FileEdit className="w-4 h-4 text-warning" />;
      case 'deleted':
        return <FileX className="w-4 h-4 text-destructive" />;
      default:
        return <FileText className="w-4 h-4" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'added':
        return <Badge variant="outline" className="text-success border-success text-xs">A</Badge>;
      case 'modified':
        return <Badge variant="outline" className="text-warning border-warning text-xs">M</Badge>;
      case 'deleted':
        return <Badge variant="outline" className="text-destructive border-destructive text-xs">D</Badge>;
      default:
        return null;
    }
  };

  if (!github.linkedRepo) {
    return (
      <div className="p-4 text-center">
        <AlertCircle className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          Vincula un repositorio de GitHub para hacer commits
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-border">
        <div className="flex items-center justify-between mb-2">
          <h3 className="font-medium text-sm flex items-center gap-2">
            <GitCommit className="w-4 h-4" />
            Control de Versiones
          </h3>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handlePull}
              disabled={github.loading}
              className="h-7 px-2"
              title="Pull cambios"
            >
              <Download className={`w-3 h-3 ${github.loading ? 'animate-pulse' : ''}`} />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => github.fetchCommits(github.linkedRepo!.repo, github.linkedRepo!.branch)}
              disabled={github.loading}
              className="h-7 px-2"
              title="Refrescar"
            >
              <RefreshCw className={`w-3 h-3 ${github.loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {github.linkedRepo.repo} / {github.linkedRepo.branch}
        </p>
      </div>

      {/* Changes */}
      <ScrollArea className="flex-1">
        <div className="p-2">
          {/* Staged Changes */}
          <Collapsible open={stagedOpen} onOpenChange={setStagedOpen}>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-md">
              <div className="flex items-center gap-2">
                {stagedOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                <span className="text-sm font-medium">Cambios preparados</span>
                {stagedFiles.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {stagedFiles.length}
                  </Badge>
                )}
              </div>
              {stagedFiles.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    unstageAll();
                  }}
                  className="h-6 text-xs"
                >
                  Quitar todos
                </Button>
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-1 pl-6">
                {stagedFiles.map(({ file, status }) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 p-2 hover:bg-muted/30 rounded-md group"
                  >
                    <Checkbox
                      checked={true}
                      onCheckedChange={() => toggleFileSelection(file.id)}
                    />
                    {getStatusIcon(status)}
                    <span className="text-sm flex-1 truncate">{file.file_path}</span>
                    {getStatusBadge(status)}
                  </div>
                ))}
                {stagedFiles.length === 0 && (
                  <p className="text-xs text-muted-foreground py-2 pl-2">
                    No hay cambios preparados
                  </p>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>

          <Separator className="my-2" />

          {/* Unstaged Changes */}
          <Collapsible open={changesOpen} onOpenChange={setChangesOpen}>
            <CollapsibleTrigger className="flex items-center justify-between w-full p-2 hover:bg-muted/50 rounded-md">
              <div className="flex items-center gap-2">
                {changesOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
                <span className="text-sm font-medium">Cambios</span>
                {unstagedFiles.length > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {unstagedFiles.length}
                  </Badge>
                )}
              </div>
              {unstagedFiles.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    stageAll();
                  }}
                  className="h-6 text-xs"
                >
                  Preparar todos
                </Button>
              )}
            </CollapsibleTrigger>
            <CollapsibleContent>
              <div className="space-y-1 pl-6">
                {unstagedFiles.map(({ file, status }) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 p-2 hover:bg-muted/30 rounded-md group"
                  >
                    <Checkbox
                      checked={false}
                      onCheckedChange={() => toggleFileSelection(file.id)}
                    />
                    {getStatusIcon(status)}
                    <span className="text-sm flex-1 truncate">{file.file_path}</span>
                    {getStatusBadge(status)}
                  </div>
                ))}
                {unstagedFiles.length === 0 && fileChanges.length === 0 && (
                  <p className="text-xs text-muted-foreground py-2 pl-2">
                    No hay cambios pendientes
                  </p>
                )}
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>
      </ScrollArea>

      {/* Commit Form */}
      <div className="p-3 border-t border-border space-y-3">
        <Textarea
          placeholder="Mensaje del commit..."
          value={commitMessage}
          onChange={(e) => setCommitMessage(e.target.value)}
          className="min-h-[60px] text-sm resize-none"
        />
        <Button
          onClick={handleCommit}
          disabled={!commitMessage.trim() || stagedFiles.length === 0 || github.loading}
          className="w-full gap-2"
        >
          {github.loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
          Commit & Push ({stagedFiles.length} {stagedFiles.length === 1 ? 'archivo' : 'archivos'})
        </Button>
      </div>
    </div>
  );
};
