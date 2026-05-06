import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  GitBranch,
  Github,
  Plus,
  Link2,
  Unlink,
  RefreshCw,
  Lock,
  Globe,
  ExternalLink,
  Loader2,
  Check
} from 'lucide-react';
import { useGitHub, GitHubRepo } from '@/hooks/useGitHub';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface GitHubManagerProps {
  projectId: string;
  onRepoLinked?: (repo: string, branch: string) => void;
}

export const GitHubManager: React.FC<GitHubManagerProps> = ({
  projectId,
  onRepoLinked
}) => {
  const github = useGitHub(projectId);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newRepoName, setNewRepoName] = useState('');
  const [newRepoDescription, setNewRepoDescription] = useState('');
  const [newRepoPrivate, setNewRepoPrivate] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('main');
  const [creatingRepo, setCreatingRepo] = useState(false);

  const handleCreateRepo = async () => {
    if (!newRepoName.trim()) return;

    setCreatingRepo(true);
    const repo = await github.createRepository(
      newRepoName.trim(),
      newRepoDescription,
      newRepoPrivate
    );

    if (repo) {
      await github.linkRepository(repo.full_name, 'main');
      onRepoLinked?.(repo.full_name, 'main');
      setShowCreateDialog(false);
      setNewRepoName('');
      setNewRepoDescription('');
      setNewRepoPrivate(false);
    }
    setCreatingRepo(false);
  };

  const handleLinkRepo = async (repo: GitHubRepo) => {
    await github.fetchBranches(repo.full_name);
    await github.linkRepository(repo.full_name, repo.default_branch);
    onRepoLinked?.(repo.full_name, repo.default_branch);
  };

  if (!github.connection.isConnected) {
    return (
      <div className="p-6 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-muted flex items-center justify-center">
          <Github className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="font-semibold mb-2">Conecta tu cuenta de GitHub</h3>
        <p className="text-sm text-muted-foreground mb-4">
          Sincroniza tu proyecto con GitHub para control de versiones y colaboración
        </p>
        <Button onClick={github.connectGitHub} className="gap-2">
          <Github className="w-4 h-4" />
          Conectar GitHub
        </Button>
      </div>
    );
  }

  if (github.linkedRepo) {
    return (
      <div className="p-4 space-y-4">
        {/* Connected Repo Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center">
              <Check className="w-4 h-4 text-success" />
            </div>
            <div>
              <p className="text-sm font-medium">Repositorio conectado</p>
              <p className="text-xs text-muted-foreground">{github.connection.username}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={github.unlinkRepository}
            className="text-destructive hover:text-destructive"
          >
            <Unlink className="w-4 h-4 mr-1" />
            Desvincular
          </Button>
        </div>

        <Separator />

        {/* Repo Info */}
        <div className="bg-muted/50 rounded-lg p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Github className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium text-sm">{github.linkedRepo.repo}</span>
            </div>
            <a
              href={`https://github.com/${github.linkedRepo.repo}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-muted-foreground" />
            <Select
              value={selectedBranch || github.linkedRepo.branch}
              onValueChange={async (value) => {
                setSelectedBranch(value);
                await github.linkRepository(github.linkedRepo!.repo, value);
              }}
            >
              <SelectTrigger className="h-8 w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {github.branches.length > 0 ? (
                  github.branches.map((branch) => (
                    <SelectItem key={branch.name} value={branch.name}>
                      {branch.name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value={github.linkedRepo.branch}>
                    {github.linkedRepo.branch}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Recent Commits */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium">Commits recientes</h4>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => github.fetchCommits(github.linkedRepo!.repo, github.linkedRepo!.branch)}
              disabled={github.loading}
              className="h-7 px-2"
            >
              <RefreshCw className={`w-3 h-3 ${github.loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
          <ScrollArea className="h-[200px]">
            <div className="space-y-1">
              {github.commits.map((commit) => (
                <a
                  key={commit.sha}
                  href={commit.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-2 rounded-md hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-start gap-2">
                    <code className="text-xs bg-muted px-1 py-0.5 rounded text-muted-foreground">
                      {commit.sha.slice(0, 7)}
                    </code>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm truncate">{commit.message.split('\n')[0]}</p>
                      <p className="text-xs text-muted-foreground">
                        {commit.author.name} • {formatDistanceToNow(new Date(commit.author.date), { 
                          addSuffix: true, 
                          locale: es 
                        })}
                      </p>
                    </div>
                  </div>
                </a>
              ))}
              {github.commits.length === 0 && !github.loading && (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No hay commits disponibles
                </p>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    );
  }

  // Repository selection view
  return (
    <div className="p-4 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Github className="w-5 h-5" />
          <div>
            <p className="font-medium text-sm">@{github.connection.username}</p>
            <p className="text-xs text-muted-foreground">Selecciona un repositorio</p>
          </div>
        </div>
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={github.fetchRepos}
            disabled={github.loading}
            className="h-8 w-8 p-0"
          >
            <RefreshCw className={`w-4 h-4 ${github.loading ? 'animate-spin' : ''}`} />
          </Button>
          <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 gap-1">
                <Plus className="w-3 h-3" />
                Nuevo
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Crear nuevo repositorio</DialogTitle>
                <DialogDescription>
                  Crea un nuevo repositorio en GitHub y vincúlalo a este proyecto
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="repo-name">Nombre del repositorio</Label>
                  <Input
                    id="repo-name"
                    value={newRepoName}
                    onChange={(e) => setNewRepoName(e.target.value)}
                    placeholder="mi-proyecto"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="repo-desc">Descripción (opcional)</Label>
                  <Input
                    id="repo-desc"
                    value={newRepoDescription}
                    onChange={(e) => setNewRepoDescription(e.target.value)}
                    placeholder="Descripción del proyecto"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="repo-private" className="flex items-center gap-2">
                    {newRepoPrivate ? <Lock className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                    Repositorio privado
                  </Label>
                  <Switch
                    id="repo-private"
                    checked={newRepoPrivate}
                    onCheckedChange={setNewRepoPrivate}
                  />
                </div>
                <Button 
                  onClick={handleCreateRepo} 
                  disabled={!newRepoName.trim() || creatingRepo}
                  className="w-full gap-2"
                >
                  {creatingRepo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  Crear y vincular
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Separator />

      {/* Repositories List */}
      <ScrollArea className="h-[300px]">
        <div className="space-y-1">
          {github.repos.map((repo) => (
            <div
              key={repo.id}
              className="p-3 rounded-lg hover:bg-muted/50 transition-colors border border-transparent hover:border-border cursor-pointer"
              onClick={() => handleLinkRepo(repo)}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {repo.private ? (
                    <Lock className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <Globe className="w-4 h-4 text-muted-foreground" />
                  )}
                  <span className="font-medium text-sm">{repo.name}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleLinkRepo(repo);
                  }}
                >
                  <Link2 className="w-3 h-3 mr-1" />
                  Vincular
                </Button>
              </div>
              {repo.description && (
                <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                  {repo.description}
                </p>
              )}
              <div className="flex items-center gap-2 mt-2">
                <Badge variant="secondary" className="text-xs">
                  <GitBranch className="w-3 h-3 mr-1" />
                  {repo.default_branch}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  Actualizado {formatDistanceToNow(new Date(repo.updated_at), { 
                    addSuffix: true, 
                    locale: es 
                  })}
                </span>
              </div>
            </div>
          ))}
          {github.repos.length === 0 && !github.loading && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">No tienes repositorios</p>
              <Button
                variant="link"
                size="sm"
                onClick={() => setShowCreateDialog(true)}
                className="mt-2"
              >
                Crear tu primer repositorio
              </Button>
            </div>
          )}
          {github.loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Disconnect option */}
      <Separator />
      <Button
        variant="ghost"
        size="sm"
        onClick={github.disconnectGitHub}
        className="w-full text-muted-foreground hover:text-destructive"
      >
        Desconectar de GitHub
      </Button>
    </div>
  );
};
