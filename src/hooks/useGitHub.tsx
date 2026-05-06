import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  default_branch: string;
  private: boolean;
  updated_at: string;
}

export interface GitHubBranch {
  name: string;
  commit: {
    sha: string;
    url: string;
  };
  protected: boolean;
}

export interface GitHubCommit {
  sha: string;
  message: string;
  author: {
    name: string;
    email: string;
    date: string;
  };
  html_url: string;
}

export interface FileChange {
  path: string;
  content: string;
  status: 'added' | 'modified' | 'deleted';
}

export interface GitHubConnection {
  isConnected: boolean;
  username: string | null;
  accessToken: string | null;
}

export interface SyncStatus {
  hasRemoteChanges: boolean;
  behindBy: number;
  lastChecked: Date | null;
  remoteHeadSha: string | null;
  localHeadSha: string | null;
  checking: boolean;
}

export const useGitHub = (projectId: string | null) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [connection, setConnection] = useState<GitHubConnection>({
    isConnected: false,
    username: null,
    accessToken: null
  });
  const [repos, setRepos] = useState<GitHubRepo[]>([]);
  const [branches, setBranches] = useState<GitHubBranch[]>([]);
  const [commits, setCommits] = useState<GitHubCommit[]>([]);
  const [linkedRepo, setLinkedRepo] = useState<{ repo: string; branch: string } | null>(null);
  const [stagedChanges, setStagedChanges] = useState<FileChange[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>({
    hasRemoteChanges: false,
    behindBy: 0,
    lastChecked: null,
    remoteHeadSha: null,
    localHeadSha: null,
    checking: false
  });

  // Check GitHub connection status
  const checkConnection = useCallback(async () => {
    if (!user) return;
    
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('github_access_token, github_username')
        .eq('user_id', user.id)
        .single();

      if (profile?.github_access_token) {
        setConnection({
          isConnected: true,
          username: profile.github_username,
          accessToken: profile.github_access_token
        });
      }
    } catch (error) {
      console.error('Error checking GitHub connection:', error);
    }
  }, [user]);

  // Get linked repo for project
  const getLinkedRepo = useCallback(async () => {
    if (!projectId) return;

    try {
      const { data: project } = await supabase
        .from('projects')
        .select('github_repo, github_branch')
        .eq('id', projectId)
        .single();

      if (project?.github_repo) {
        setLinkedRepo({
          repo: project.github_repo,
          branch: project.github_branch || 'main'
        });
      }
    } catch (error) {
      console.error('Error getting linked repo:', error);
    }
  }, [projectId]);

  // Connect to GitHub via OAuth
  const connectGitHub = async () => {
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/`,
          scopes: 'repo read:user'
        }
      });

      if (error) throw error;
    } catch (error) {
      console.error('Error connecting to GitHub:', error);
      toast({
        title: 'Error',
        description: 'No se pudo conectar con GitHub',
        variant: 'destructive'
      });
    }
  };

  // Disconnect from GitHub
  const disconnectGitHub = async () => {
    if (!user) return;

    try {
      await supabase
        .from('profiles')
        .update({ 
          github_access_token: null, 
          github_username: null 
        })
        .eq('user_id', user.id);

      setConnection({
        isConnected: false,
        username: null,
        accessToken: null
      });

      toast({
        title: 'Desconectado',
        description: 'Tu cuenta de GitHub ha sido desconectada'
      });
    } catch (error) {
      console.error('Error disconnecting GitHub:', error);
    }
  };

  // Fetch user's repositories
  const fetchRepos = useCallback(async () => {
    if (!connection.accessToken) return;

    setLoading(true);
    try {
      const response = await fetch('https://api.github.com/user/repos?sort=updated&per_page=50', {
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
          Accept: 'application/vnd.github.v3+json'
        }
      });

      if (!response.ok) throw new Error('Failed to fetch repos');

      const data = await response.json();
      setRepos(data);
    } catch (error) {
      console.error('Error fetching repos:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los repositorios',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }, [connection.accessToken]);

  // Fetch branches for a repository
  const fetchBranches = useCallback(async (repoFullName: string) => {
    if (!connection.accessToken) return;

    try {
      const response = await fetch(`https://api.github.com/repos/${repoFullName}/branches`, {
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
          Accept: 'application/vnd.github.v3+json'
        }
      });

      if (!response.ok) throw new Error('Failed to fetch branches');

      const data = await response.json();
      setBranches(data);
      return data;
    } catch (error) {
      console.error('Error fetching branches:', error);
      return [];
    }
  }, [connection.accessToken]);

  // Fetch commits for a repository
  const fetchCommits = useCallback(async (repoFullName: string, branch?: string) => {
    if (!connection.accessToken) return;

    try {
      const url = `https://api.github.com/repos/${repoFullName}/commits${branch ? `?sha=${branch}` : ''}`;
      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
          Accept: 'application/vnd.github.v3+json'
        }
      });

      if (!response.ok) throw new Error('Failed to fetch commits');

      const data = await response.json();
      const formattedCommits = data.slice(0, 20).map((c: any) => ({
        sha: c.sha,
        message: c.commit.message,
        author: {
          name: c.commit.author.name,
          email: c.commit.author.email,
          date: c.commit.author.date
        },
        html_url: c.html_url
      }));
      
      setCommits(formattedCommits);
      return formattedCommits;
    } catch (error) {
      console.error('Error fetching commits:', error);
      return [];
    }
  }, [connection.accessToken]);

  // Link repository to project
  const linkRepository = async (repoFullName: string, branch: string = 'main') => {
    if (!projectId) return;

    try {
      const { error } = await supabase
        .from('projects')
        .update({ 
          github_repo: repoFullName, 
          github_branch: branch 
        })
        .eq('id', projectId);

      if (error) throw error;

      setLinkedRepo({ repo: repoFullName, branch });
      
      toast({
        title: 'Repositorio vinculado',
        description: `${repoFullName} ha sido vinculado al proyecto`
      });
    } catch (error) {
      console.error('Error linking repository:', error);
      toast({
        title: 'Error',
        description: 'No se pudo vincular el repositorio',
        variant: 'destructive'
      });
    }
  };

  // Unlink repository from project
  const unlinkRepository = async () => {
    if (!projectId) return;

    try {
      const { error } = await supabase
        .from('projects')
        .update({ 
          github_repo: null, 
          github_branch: null 
        })
        .eq('id', projectId);

      if (error) throw error;

      setLinkedRepo(null);
      
      toast({
        title: 'Repositorio desvinculado',
        description: 'El repositorio ha sido desvinculado del proyecto'
      });
    } catch (error) {
      console.error('Error unlinking repository:', error);
    }
  };

  // Create a new repository
  const createRepository = async (name: string, description: string, isPrivate: boolean = false) => {
    if (!connection.accessToken) return null;

    setLoading(true);
    try {
      const response = await fetch('https://api.github.com/user/repos', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${connection.accessToken}`,
          Accept: 'application/vnd.github.v3+json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          name,
          description,
          private: isPrivate,
          auto_init: true
        })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Failed to create repository');
      }

      const repo = await response.json();
      
      toast({
        title: 'Repositorio creado',
        description: `${repo.full_name} ha sido creado exitosamente`
      });

      await fetchRepos();
      return repo;
    } catch (error: any) {
      console.error('Error creating repository:', error);
      toast({
        title: 'Error',
        description: error.message || 'No se pudo crear el repositorio',
        variant: 'destructive'
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Stage file changes
  const stageChanges = (changes: FileChange[]) => {
    setStagedChanges(changes);
  };

  // Commit and push changes to GitHub
  const commitAndPush = async (message: string) => {
    if (!connection.accessToken || !linkedRepo || stagedChanges.length === 0) {
      toast({
        title: 'Error',
        description: 'No hay cambios para enviar o no hay repositorio vinculado',
        variant: 'destructive'
      });
      return false;
    }

    setLoading(true);
    try {
      const { repo, branch } = linkedRepo;

      // Get the current commit SHA for the branch
      const refResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/refs/heads/${branch}`,
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json'
          }
        }
      );

      if (!refResponse.ok) throw new Error('Failed to get branch reference');
      
      const refData = await refResponse.json();
      const currentCommitSha = refData.object.sha;

      // Get the current tree
      const commitResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/commits/${currentCommitSha}`,
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json'
          }
        }
      );

      if (!commitResponse.ok) throw new Error('Failed to get commit');
      
      const commitData = await commitResponse.json();
      const baseTreeSha = commitData.tree.sha;

      // Create blobs for each file
      const treeItems = await Promise.all(
        stagedChanges
          .filter(change => change.status !== 'deleted')
          .map(async (change) => {
            const blobResponse = await fetch(
              `https://api.github.com/repos/${repo}/git/blobs`,
              {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${connection.accessToken}`,
                  Accept: 'application/vnd.github.v3+json',
                  'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                  content: change.content,
                  encoding: 'utf-8'
                })
              }
            );

            if (!blobResponse.ok) throw new Error(`Failed to create blob for ${change.path}`);
            
            const blobData = await blobResponse.json();
            return {
              path: change.path,
              mode: '100644',
              type: 'blob',
              sha: blobData.sha
            };
          })
      );

      // Add deleted files
      stagedChanges
        .filter(change => change.status === 'deleted')
        .forEach(change => {
          treeItems.push({
            path: change.path,
            mode: '100644',
            type: 'blob',
            sha: null as any
          });
        });

      // Create new tree
      const treeResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/trees`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            base_tree: baseTreeSha,
            tree: treeItems
          })
        }
      );

      if (!treeResponse.ok) throw new Error('Failed to create tree');
      
      const treeData = await treeResponse.json();

      // Create commit
      const newCommitResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/commits`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message,
            tree: treeData.sha,
            parents: [currentCommitSha]
          })
        }
      );

      if (!newCommitResponse.ok) throw new Error('Failed to create commit');
      
      const newCommitData = await newCommitResponse.json();

      // Update branch reference
      const updateRefResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/refs/heads/${branch}`,
        {
          method: 'PATCH',
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json',
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            sha: newCommitData.sha
          })
        }
      );

      if (!updateRefResponse.ok) throw new Error('Failed to update branch reference');

      setStagedChanges([]);
      
      toast({
        title: 'Push exitoso',
        description: `Commit "${message}" enviado a ${repo}/${branch}`
      });

      // Refresh commits
      await fetchCommits(repo, branch);

      return true;
    } catch (error: any) {
      console.error('Error committing and pushing:', error);
      toast({
        title: 'Error',
        description: error.message || 'No se pudo enviar los cambios',
        variant: 'destructive'
      });
      return false;
    } finally {
      setLoading(false);
    }
  };

  // Pull latest changes from GitHub
  const pullChanges = async () => {
    if (!connection.accessToken || !linkedRepo) return null;

    setLoading(true);
    try {
      const { repo, branch } = linkedRepo;

      // Get the tree for the branch
      const response = await fetch(
        `https://api.github.com/repos/${repo}/git/trees/${branch}?recursive=1`,
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json'
          }
        }
      );

      if (!response.ok) throw new Error('Failed to get tree');

      const treeData = await response.json();
      
      // Fetch content for each file
      const files: Record<string, string> = {};
      
      for (const item of treeData.tree) {
        if (item.type === 'blob') {
          const blobResponse = await fetch(item.url, {
            headers: {
              Authorization: `Bearer ${connection.accessToken}`,
              Accept: 'application/vnd.github.v3+json'
            }
          });

          if (blobResponse.ok) {
            const blobData = await blobResponse.json();
            if (blobData.encoding === 'base64') {
              files[item.path] = atob(blobData.content);
            }
          }
        }
      }

      toast({
        title: 'Pull completado',
        description: `Se han descargado ${Object.keys(files).length} archivos`
      });

      return files;
    } catch (error) {
      console.error('Error pulling changes:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron descargar los cambios',
        variant: 'destructive'
      });
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Check for remote changes by comparing HEAD SHAs
  const checkForRemoteChanges = useCallback(async () => {
    if (!connection.accessToken || !linkedRepo) return;

    setSyncStatus(prev => ({ ...prev, checking: true }));
    try {
      const { repo, branch } = linkedRepo;

      // Get remote HEAD SHA
      const refResponse = await fetch(
        `https://api.github.com/repos/${repo}/git/refs/heads/${branch}`,
        {
          headers: {
            Authorization: `Bearer ${connection.accessToken}`,
            Accept: 'application/vnd.github.v3+json'
          }
        }
      );
      if (!refResponse.ok) throw new Error('Failed to get remote ref');
      const refData = await refResponse.json();
      const remoteHeadSha = refData.object.sha;

      // Compare with our known local head (first commit in our list)
      const localHeadSha = commits.length > 0 ? commits[0].sha : null;

      if (localHeadSha && remoteHeadSha !== localHeadSha) {
        // Count commits we're behind
        const compareResponse = await fetch(
          `https://api.github.com/repos/${repo}/compare/${localHeadSha}...${remoteHeadSha}`,
          {
            headers: {
              Authorization: `Bearer ${connection.accessToken}`,
              Accept: 'application/vnd.github.v3+json'
            }
          }
        );

        let behindBy = 1;
        if (compareResponse.ok) {
          const compareData = await compareResponse.json();
          behindBy = compareData.ahead_by || 1;
        }

        setSyncStatus({
          hasRemoteChanges: true,
          behindBy,
          lastChecked: new Date(),
          remoteHeadSha,
          localHeadSha,
          checking: false
        });
      } else {
        setSyncStatus({
          hasRemoteChanges: false,
          behindBy: 0,
          lastChecked: new Date(),
          remoteHeadSha,
          localHeadSha,
          checking: false
        });
      }
    } catch (error) {
      console.error('Error checking remote changes:', error);
      setSyncStatus(prev => ({ ...prev, checking: false, lastChecked: new Date() }));
    }
  }, [connection.accessToken, linkedRepo, commits]);

  // Dismiss remote change notification
  const dismissSyncNotification = useCallback(() => {
    setSyncStatus(prev => ({ ...prev, hasRemoteChanges: false, behindBy: 0 }));
  }, []);

  // Initialize
  useEffect(() => {
    checkConnection();
    getLinkedRepo();
  }, [checkConnection, getLinkedRepo]);

  // Fetch repos when connected
  useEffect(() => {
    if (connection.isConnected) {
      fetchRepos();
    }
  }, [connection.isConnected, fetchRepos]);

  // Fetch commits when repo is linked
  useEffect(() => {
    if (linkedRepo) {
      fetchCommits(linkedRepo.repo, linkedRepo.branch);
    }
  }, [linkedRepo, fetchCommits]);

  // Poll for remote changes every 30 seconds
  useEffect(() => {
    if (!linkedRepo || !connection.isConnected) return;

    // Initial check after commits load
    const initialTimeout = setTimeout(() => {
      checkForRemoteChanges();
    }, 5000);

    const interval = setInterval(() => {
      checkForRemoteChanges();
    }, 30000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [linkedRepo, connection.isConnected, checkForRemoteChanges]);

  return {
    // State
    loading,
    connection,
    repos,
    branches,
    commits,
    linkedRepo,
    stagedChanges,
    syncStatus,
    
    // Actions
    connectGitHub,
    disconnectGitHub,
    fetchRepos,
    fetchBranches,
    fetchCommits,
    linkRepository,
    unlinkRepository,
    createRepository,
    stageChanges,
    commitAndPush,
    pullChanges,
    checkForRemoteChanges,
    dismissSyncNotification
  };
};
