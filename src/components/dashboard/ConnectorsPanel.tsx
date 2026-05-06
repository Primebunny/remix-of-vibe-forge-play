import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Plus, Trash2, TestTube, Eye, EyeOff, Plug, RefreshCw } from 'lucide-react';
import { useConnectors, CONNECTOR_TEMPLATES, ConnectorType, ConnectorTemplate } from '@/hooks/useConnectors';

interface ConnectorsPanelProps {
  projectId?: string;
}

export function ConnectorsPanel({ projectId }: ConnectorsPanelProps) {
  const { connectors, loading, addConnector, removeConnector, toggleConnector, testConnector } = useConnectors(projectId);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<ConnectorTemplate | null>(null);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [showSecrets, setShowSecrets] = useState<Record<string, boolean>>({});
  const [testing, setTesting] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const availableTemplates = CONNECTOR_TEMPLATES.filter(
    t => !connectors.some(c => c.connector_type === t.type)
  );

  const handleSelectTemplate = (template: ConnectorTemplate) => {
    setSelectedTemplate(template);
    setFormValues({});
    setShowSecrets({});
  };

  const handleAdd = async () => {
    if (!selectedTemplate || !projectId) return;
    setAdding(true);
    const result = await addConnector(
      selectedTemplate.type as ConnectorType,
      selectedTemplate.name,
      formValues
    );
    setAdding(false);
    if (result) {
      setShowAddDialog(false);
      setSelectedTemplate(null);
      setFormValues({});
    }
  };

  const handleTest = async (id: string) => {
    setTesting(id);
    await testConnector(id);
    setTesting(null);
  };

  if (!projectId) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <Plug className="w-12 h-12 text-muted-foreground mb-4" />
        <p className="text-muted-foreground">Selecciona un proyecto para gestionar conectores</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Conectores</h3>
          <p className="text-sm text-muted-foreground">
            Conecta servicios externos a tu proyecto
          </p>
        </div>
        <Button onClick={() => setShowAddDialog(true)} size="sm" className="gap-2">
          <Plus className="w-4 h-4" />
          Añadir
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map(i => (
            <div key={i} className="h-20 rounded-lg bg-muted/50 animate-pulse" />
          ))}
        </div>
      ) : connectors.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-8">
            <Plug className="w-10 h-10 text-muted-foreground mb-3" />
            <p className="text-sm text-muted-foreground mb-3">No hay conectores configurados</p>
            <Button variant="outline" size="sm" onClick={() => setShowAddDialog(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Añadir conector
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {connectors.map(connector => {
            const template = CONNECTOR_TEMPLATES.find(t => t.type === connector.connector_type);
            return (
              <Card key={connector.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${template?.color || 'from-gray-500 to-gray-700'} flex items-center justify-center text-lg`}>
                        {template?.icon || '🔌'}
                      </div>
                      <div>
                        <div className="font-medium flex items-center gap-2">
                          {connector.display_name}
                          <Badge variant={connector.status === 'connected' ? 'default' : 'destructive'} className="text-xs">
                            {connector.status === 'connected' ? 'Conectado' : 'Error'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{template?.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={connector.is_active}
                        onCheckedChange={(v) => toggleConnector(connector.id, v)}
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleTest(connector.id)}
                        disabled={testing === connector.id}
                        className="h-8 w-8"
                      >
                        {testing === connector.id ? (
                          <RefreshCw className="w-4 h-4 animate-spin" />
                        ) : (
                          <TestTube className="w-4 h-4" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeConnector(connector.id)}
                        className="h-8 w-8 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Connector Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-lg max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>
              {selectedTemplate ? `Configurar ${selectedTemplate.name}` : 'Añadir Conector'}
            </DialogTitle>
            <DialogDescription>
              {selectedTemplate
                ? 'Ingresa las credenciales para conectar el servicio'
                : 'Selecciona un servicio para conectar a tu proyecto'}
            </DialogDescription>
          </DialogHeader>

          {!selectedTemplate ? (
            <ScrollArea className="max-h-[50vh]">
              <div className="grid grid-cols-2 gap-3 p-1">
                {availableTemplates.map(template => (
                  <button
                    key={template.type}
                    onClick={() => handleSelectTemplate(template)}
                    className="flex flex-col items-center gap-2 p-4 rounded-lg border border-border hover:border-primary hover:bg-accent/50 transition-all text-center"
                  >
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${template.color} flex items-center justify-center text-2xl`}>
                      {template.icon}
                    </div>
                    <div>
                      <div className="font-medium text-sm">{template.name}</div>
                      <div className="text-xs text-muted-foreground line-clamp-2">{template.description}</div>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${selectedTemplate.color} flex items-center justify-center text-lg`}>
                  {selectedTemplate.icon}
                </div>
                <div>
                  <div className="font-medium">{selectedTemplate.name}</div>
                  <div className="text-xs text-muted-foreground">{selectedTemplate.description}</div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                {selectedTemplate.fields.map(field => (
                  <div key={field.key} className="space-y-1.5">
                    <Label className="text-sm">{field.label}</Label>
                    <div className="relative">
                      <Input
                        type={field.secret && !showSecrets[field.key] ? 'password' : 'text'}
                        placeholder={field.placeholder}
                        value={formValues[field.key] || ''}
                        onChange={e => setFormValues(prev => ({ ...prev, [field.key]: e.target.value }))}
                      />
                      {field.secret && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7"
                          onClick={() => setShowSecrets(prev => ({ ...prev, [field.key]: !prev[field.key] }))}
                        >
                          {showSecrets[field.key] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setSelectedTemplate(null)}>
                  Atrás
                </Button>
                <Button className="flex-1" onClick={handleAdd} disabled={adding}>
                  {adding ? 'Conectando...' : 'Conectar'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}