import { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { History, Save, RotateCcw, Trash2, GitCommit } from 'lucide-react';
import { useProjectVersions, ProjectVersion } from '@/hooks/useProjectVersions';
import type { ProjectFile } from '@/hooks/useProject';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';

interface ProjectHistoryProps {
  projectId?: string;
  files: ProjectFile[];
  onRestored?: () => void;
}

export const ProjectHistory = ({ projectId, files, onRestored }: ProjectHistoryProps) => {
  const { versions, loading, creating, createVersion, restoreVersion, deleteVersion } =
    useProjectVersions(projectId);
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');

  const handleSave = async () => {
    const res = await createVersion(files, message || undefined, label || undefined);
    if (res) {
      setLabel('');
      setMessage('');
    }
  };

  const handleRestore = async (v: ProjectVersion) => {
    const ok = await restoreVersion(v);
    if (ok && onRestored) onRestored();
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2">
          <History className="w-4 h-4" />
          <span className="hidden md:inline">Historial</span>
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="p-4 border-b">
          <SheetTitle className="flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Historial de versiones
          </SheetTitle>
          <SheetDescription>
            Guarda instantáneas del proyecto y restaura versiones anteriores.
          </SheetDescription>
        </SheetHeader>

        <div className="p-4 border-b space-y-2 bg-muted/30">
          <Input
            placeholder="Etiqueta (opcional, ej: v1.0-beta)"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />
          <Textarea
            placeholder="Describe los cambios de esta versión..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
          />
          <Button
            onClick={handleSave}
            disabled={creating || files.length === 0}
            className="w-full gap-2"
          >
            <Save className="w-4 h-4" />
            {creating ? 'Guardando...' : 'Guardar versión actual'}
          </Button>
        </div>

        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {loading && <p className="text-sm text-muted-foreground">Cargando...</p>}
            {!loading && versions.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <GitCommit className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">Aún no hay versiones guardadas</p>
              </div>
            )}
            {versions.map((v) => (
              <div
                key={v.id}
                className="border border-border rounded-lg p-3 space-y-2 hover:border-primary/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="default">v{v.version_number}</Badge>
                      {v.label && <Badge variant="secondary">{v.label}</Badge>}
                    </div>
                    {v.message && (
                      <p className="text-sm mt-1 break-words">{v.message}</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(v.created_at).toLocaleString()} · {v.files_snapshot.length} archivos
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button size="sm" variant="outline" className="flex-1 gap-1">
                        <RotateCcw className="w-3 h-3" />
                        Restaurar
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Restaurar v{v.version_number}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Esto reemplazará todos los archivos actuales del proyecto con
                          los de esta versión. Considera guardar la versión actual primero.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={() => handleRestore(v)}>
                          Restaurar
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => deleteVersion(v.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};
