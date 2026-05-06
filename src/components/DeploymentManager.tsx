import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { 
  Rocket, 
  Settings, 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Clock,
  AlertCircle
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

interface DeploymentConfig {
  provider: string;
  auto_deploy: boolean;
  branch: string;
  build_command: string;
  output_directory: string;
  environment_variables: Record<string, string>;
}

interface Deployment {
  id: string;
  status: string;
  deployed_url: string | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

interface DeploymentManagerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  projectName: string;
}

export const DeploymentManager: React.FC<DeploymentManagerProps> = ({
  open,
  onOpenChange,
  projectId,
  projectName
}) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [config, setConfig] = useState<DeploymentConfig | null>(null);
  const [deployments, setDeployments] = useState<Deployment[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [provider, setProvider] = useState('vercel');
  const [autoDeploy, setAutoDeploy] = useState(true);
  const [branch, setBranch] = useState('main');
  const [buildCommand, setBuildCommand] = useState('npm run build');
  const [outputDirectory, setOutputDirectory] = useState('dist');
  const [envVars, setEnvVars] = useState<Record<string, string>>({});
  const [newEnvKey, setNewEnvKey] = useState('');
  const [newEnvValue, setNewEnvValue] = useState('');

  // Load deployment config and history
  useEffect(() => {
    if (open && projectId) {
      loadDeploymentData();
    }
  }, [open, projectId]);

  const loadDeploymentData = async () => {
    setLoading(true);
    try {
      // Load project to get deployment config from metadata
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .single();

      if (projectData) {
        // Use project fields for config
        if (projectData.github_branch) {
          setBranch(projectData.github_branch);
        }
      }

      // Load deployment history
      const { data: deploymentsData, error: deploymentsError } = await supabase
        .from('deployments')
        .select('*')
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (deploymentsData) {
        setDeployments(deploymentsData.map(d => ({
          id: d.id,
          status: d.status || 'pending',
          deployed_url: d.deployed_url,
          error_message: d.error_message,
          created_at: d.created_at,
          completed_at: d.completed_at
        })));
      }
    } catch (error) {
      console.error('Error loading deployment data:', error);
    } finally {
      setLoading(false);
    }
  };

  const saveConfig = async () => {
    setSaving(true);
    try {
      // Update project with deployment config
      const { error } = await supabase
        .from('projects')
        .update({
          github_branch: branch,
          status: 'draft'
        })
        .eq('id', projectId);

      if (error) {
        throw error;
      }

      setConfig({
        provider,
        auto_deploy: autoDeploy,
        branch,
        build_command: buildCommand,
        output_directory: outputDirectory,
        environment_variables: envVars
      });

      toast({
        title: "Configuración guardada",
        description: "La configuración de deployment se ha guardado correctamente"
      });

    } catch (error) {
      console.error('Error saving config:', error);
      toast({
        title: "Error",
        description: "No se pudo guardar la configuración de deployment",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const triggerDeployment = async () => {
    if (!user) return;
    
    try {
      // 1. Create deployment record
      const { data: dep, error } = await supabase
        .from('deployments')
        .insert({
          project_id: projectId,
          user_id: user.id,
          status: 'building'
        })
        .select()
        .single();

      if (error || !dep) throw error || new Error('No se pudo crear el deployment');

      toast({
        title: "Compilando proyecto...",
        description: "Generando bundle estático"
      });
      await loadDeploymentData();

      // 2. Invoke edge function that builds + uploads
      const { data, error: fnErr } = await supabase.functions.invoke('deploy-project', {
        body: { project_id: projectId, deployment_id: dep.id }
      });

      if (fnErr) throw fnErr;
      if (data?.error) throw new Error(data.error);

      toast({
        title: "✅ Deployment completado",
        description: "Tu app está publicada"
      });

      await loadDeploymentData();

      // 3. Open in new tab
      if (data?.deployed_url) {
        window.open(data.deployed_url, '_blank');
      }
    } catch (error) {
      console.error('Error triggering deployment:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "No se pudo completar el deployment",
        variant: "destructive"
      });
      await loadDeploymentData();
    }
  };

  const addEnvVar = () => {
    if (newEnvKey && newEnvValue) {
      setEnvVars(prev => ({
        ...prev,
        [newEnvKey]: newEnvValue
      }));
      setNewEnvKey('');
      setNewEnvValue('');
    }
  };

  const removeEnvVar = (key: string) => {
    setEnvVars(prev => {
      const newVars = { ...prev };
      delete newVars[key];
      return newVars;
    });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'deployed':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'pending':
      case 'building':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'deployed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'pending':
      case 'building':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="h-5 w-5" />
            Deployment - {projectName}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="config" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="config">Configuración</TabsTrigger>
            <TabsTrigger value="history">Historial</TabsTrigger>
          </TabsList>

          <TabsContent value="config" className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              {/* Provider Selection */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Proveedor</label>
                <Select value={provider} onValueChange={setProvider}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="vercel">Vercel</SelectItem>
                    <SelectItem value="netlify">Netlify</SelectItem>
                    <SelectItem value="github-pages">GitHub Pages</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Branch */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Rama</label>
                <Input 
                  value={branch} 
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                />
              </div>

              {/* Build Command */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Comando de Build</label>
                <Input 
                  value={buildCommand} 
                  onChange={(e) => setBuildCommand(e.target.value)}
                  placeholder="npm run build"
                />
              </div>

              {/* Output Directory */}
              <div className="space-y-2">
                <label className="text-sm font-medium">Directorio de Salida</label>
                <Input 
                  value={outputDirectory} 
                  onChange={(e) => setOutputDirectory(e.target.value)}
                  placeholder="dist"
                />
              </div>
            </div>

            {/* Auto Deploy Toggle */}
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="auto-deploy"
                checked={autoDeploy}
                onChange={(e) => setAutoDeploy(e.target.checked)}
                className="rounded border-border"
              />
              <label htmlFor="auto-deploy" className="text-sm font-medium">
                Deploy automático en cada cambio
              </label>
            </div>

            <Separator />

            {/* Environment Variables */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium">Variables de Entorno</h3>
              
              {/* Add new env var */}
              <div className="flex gap-2">
                <Input
                  placeholder="VARIABLE_NAME"
                  value={newEnvKey}
                  onChange={(e) => setNewEnvKey(e.target.value)}
                />
                <Input
                  placeholder="valor"
                  type="password"
                  value={newEnvValue}
                  onChange={(e) => setNewEnvValue(e.target.value)}
                />
                <Button onClick={addEnvVar} variant="outline">
                  Añadir
                </Button>
              </div>

              {/* Existing env vars */}
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {Object.entries(envVars).map(([key]) => (
                  <div key={key} className="flex items-center gap-2 p-2 border rounded">
                    <span className="font-mono text-sm">{key}</span>
                    <span className="text-muted-foreground">=</span>
                    <span className="text-sm">••••••••</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeEnvVar(key)}
                      className="ml-auto text-red-500 hover:text-red-700"
                    >
                      ×
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="flex justify-between">
              <Button onClick={saveConfig} disabled={saving}>
                <Settings className="h-4 w-4 mr-2" />
                {saving ? 'Guardando...' : 'Guardar Configuración'}
              </Button>
              
              <Button onClick={triggerDeployment}>
                <Rocket className="h-4 w-4 mr-2" />
                Deploy Ahora
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="h-8 w-8 mx-auto mb-4 animate-spin" />
                    <p>Cargando...</p>
                  </div>
                ) : deployments.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Rocket className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No hay deployments aún</p>
                  </div>
                ) : (
                  deployments.map((deployment) => (
                    <Card key={deployment.id} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(deployment.status)}
                          <Badge className={getStatusColor(deployment.status)}>
                            {deployment.status}
                          </Badge>
                          <span className="text-sm text-muted-foreground">
                            {new Date(deployment.created_at).toLocaleString()}
                          </span>
                        </div>
                        
                        {deployment.deployed_url && (
                          <Button variant="outline" size="sm" asChild>
                            <a href={deployment.deployed_url} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4 mr-1" />
                              Ver Deploy
                            </a>
                          </Button>
                        )}
                      </div>

                      {deployment.error_message && (
                        <div className="mt-2 p-2 bg-red-50 dark:bg-red-900/20 rounded text-sm text-red-600 dark:text-red-400">
                          {deployment.error_message}
                        </div>
                      )}
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};