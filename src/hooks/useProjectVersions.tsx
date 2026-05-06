import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import type { ProjectFile } from '@/hooks/useProject';

export interface ProjectVersion {
  id: string;
  project_id: string;
  user_id: string;
  version_number: number;
  label: string | null;
  message: string | null;
  files_snapshot: Array<{
    file_path: string;
    file_type: string;
    content: string;
  }>;
  created_at: string;
}

export const useProjectVersions = (projectId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [versions, setVersions] = useState<ProjectVersion[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);

  const fetchVersions = useCallback(async () => {
    if (!projectId || !user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('project_versions')
        .select('*')
        .eq('project_id', projectId)
        .order('version_number', { ascending: false });
      if (error) throw error;
      setVersions((data || []) as unknown as ProjectVersion[]);
    } catch (err) {
      console.error('Error loading versions', err);
    } finally {
      setLoading(false);
    }
  }, [projectId, user]);

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  const createVersion = async (
    files: ProjectFile[],
    message?: string,
    label?: string
  ) => {
    if (!projectId || !user) return null;
    setCreating(true);
    try {
      const nextNumber = versions.length > 0 ? versions[0].version_number + 1 : 1;
      const snapshot = files.map(f => ({
        file_path: f.file_path,
        file_type: f.file_type,
        content: f.content,
      }));
      const { data, error } = await supabase
        .from('project_versions')
        .insert({
          project_id: projectId,
          user_id: user.id,
          version_number: nextNumber,
          label: label || null,
          message: message || null,
          files_snapshot: snapshot as never,
        })
        .select()
        .single();
      if (error) throw error;
      toast({ title: 'Versión guardada', description: `v${nextNumber} creada correctamente` });
      await fetchVersions();
      return data;
    } catch (err) {
      console.error('Error creating version', err);
      toast({ title: 'Error', description: 'No se pudo guardar la versión', variant: 'destructive' });
      return null;
    } finally {
      setCreating(false);
    }
  };

  const restoreVersion = async (version: ProjectVersion): Promise<boolean> => {
    if (!projectId || !user) return false;
    try {
      // Eliminar archivos actuales
      const { error: delErr } = await supabase
        .from('project_files')
        .delete()
        .eq('project_id', projectId);
      if (delErr) throw delErr;

      // Insertar snapshot
      const rows = version.files_snapshot.map(f => ({
        project_id: projectId,
        file_path: f.file_path,
        file_type: f.file_type,
        content: f.content,
      }));
      if (rows.length > 0) {
        const { error: insErr } = await supabase.from('project_files').insert(rows);
        if (insErr) throw insErr;
      }
      toast({
        title: 'Versión restaurada',
        description: `Proyecto restaurado a v${version.version_number}`,
      });
      return true;
    } catch (err) {
      console.error('Error restoring version', err);
      toast({ title: 'Error', description: 'No se pudo restaurar la versión', variant: 'destructive' });
      return false;
    }
  };

  const deleteVersion = async (id: string) => {
    try {
      const { error } = await supabase.from('project_versions').delete().eq('id', id);
      if (error) throw error;
      await fetchVersions();
    } catch (err) {
      console.error('Error deleting version', err);
    }
  };

  return { versions, loading, creating, fetchVersions, createVersion, restoreVersion, deleteVersion };
};
