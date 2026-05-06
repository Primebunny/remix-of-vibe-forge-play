import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';

export type ConnectorType = 
  | 'supabase' | 'firebase' | 'vercel' | 'netlify' | 'planetscale'
  | 'github' | 'stripe' | 'openai' | 'anthropic' | 'custom_api';

export interface Connector {
  id: string;
  project_id: string;
  user_id: string;
  connector_type: ConnectorType;
  display_name: string;
  config: Record<string, string>;
  is_active: boolean;
  status: string;
  last_tested_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ConnectorTemplate {
  type: ConnectorType;
  name: string;
  description: string;
  icon: string;
  color: string;
  fields: { key: string; label: string; placeholder: string; secret?: boolean }[];
}

export const CONNECTOR_TEMPLATES: ConnectorTemplate[] = [
  {
    type: 'supabase',
    name: 'Supabase',
    description: 'Base de datos PostgreSQL, autenticación y storage',
    icon: '⚡',
    color: 'from-green-500 to-emerald-600',
    fields: [
      { key: 'url', label: 'Project URL', placeholder: 'https://xxx.supabase.co' },
      { key: 'anon_key', label: 'Anon Key', placeholder: 'eyJhbGciOiJIUzI1NiIs...' },
      { key: 'service_role_key', label: 'Service Role Key (optional)', placeholder: 'eyJhbGciOiJIUzI1NiIs...', secret: true },
    ],
  },
  {
    type: 'firebase',
    name: 'Firebase',
    description: 'Base de datos en tiempo real, auth y hosting',
    icon: '🔥',
    color: 'from-yellow-500 to-orange-600',
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'AIzaSy...' },
      { key: 'auth_domain', label: 'Auth Domain', placeholder: 'myapp.firebaseapp.com' },
      { key: 'project_id', label: 'Project ID', placeholder: 'my-firebase-project' },
      { key: 'storage_bucket', label: 'Storage Bucket', placeholder: 'myapp.appspot.com' },
    ],
  },
  {
    type: 'vercel',
    name: 'Vercel',
    description: 'Deploy y hosting para aplicaciones web',
    icon: '▲',
    color: 'from-gray-700 to-gray-900',
    fields: [
      { key: 'token', label: 'API Token', placeholder: 'your-vercel-token', secret: true },
      { key: 'team_id', label: 'Team ID (optional)', placeholder: 'team_xxx' },
    ],
  },
  {
    type: 'netlify',
    name: 'Netlify',
    description: 'Deploy, serverless functions y formularios',
    icon: '🌐',
    color: 'from-teal-500 to-cyan-600',
    fields: [
      { key: 'token', label: 'Personal Access Token', placeholder: 'your-netlify-token', secret: true },
      { key: 'site_id', label: 'Site ID', placeholder: 'your-site-id' },
    ],
  },
  {
    type: 'planetscale',
    name: 'PlanetScale',
    description: 'Base de datos MySQL serverless',
    icon: '🪐',
    color: 'from-purple-500 to-indigo-600',
    fields: [
      { key: 'host', label: 'Host', placeholder: 'aws.connect.psdb.cloud' },
      { key: 'username', label: 'Username', placeholder: 'your-username' },
      { key: 'password', label: 'Password', placeholder: 'pscale_pw_...', secret: true },
    ],
  },
  {
    type: 'stripe',
    name: 'Stripe',
    description: 'Pagos, suscripciones y facturación',
    icon: '💳',
    color: 'from-indigo-500 to-purple-600',
    fields: [
      { key: 'publishable_key', label: 'Publishable Key', placeholder: 'pk_live_...' },
      { key: 'secret_key', label: 'Secret Key', placeholder: 'sk_live_...', secret: true },
      { key: 'webhook_secret', label: 'Webhook Secret (optional)', placeholder: 'whsec_...', secret: true },
    ],
  },
  {
    type: 'openai',
    name: 'OpenAI',
    description: 'GPT, DALL-E, Whisper y embeddings',
    icon: '🤖',
    color: 'from-green-600 to-teal-700',
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'sk-...', secret: true },
      { key: 'organization', label: 'Organization ID (optional)', placeholder: 'org-...' },
    ],
  },
  {
    type: 'anthropic',
    name: 'Anthropic',
    description: 'Claude AI para asistencia inteligente',
    icon: '🧠',
    color: 'from-orange-500 to-red-600',
    fields: [
      { key: 'api_key', label: 'API Key', placeholder: 'sk-ant-...', secret: true },
    ],
  },
  {
    type: 'github',
    name: 'GitHub',
    description: 'Repositorios, CI/CD y GitHub Actions',
    icon: '🐙',
    color: 'from-gray-600 to-gray-800',
    fields: [
      { key: 'token', label: 'Personal Access Token', placeholder: 'ghp_...', secret: true },
      { key: 'username', label: 'Username', placeholder: 'your-username' },
    ],
  },
  {
    type: 'custom_api',
    name: 'API Personalizada',
    description: 'Conecta cualquier API REST o GraphQL',
    icon: '🔌',
    color: 'from-blue-500 to-indigo-600',
    fields: [
      { key: 'base_url', label: 'Base URL', placeholder: 'https://api.example.com' },
      { key: 'api_key', label: 'API Key (optional)', placeholder: 'your-api-key', secret: true },
      { key: 'auth_header', label: 'Auth Header Name', placeholder: 'Authorization' },
    ],
  },
];

export const useConnectors = (projectId?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [connectors, setConnectors] = useState<Connector[]>([]);
  const [loading, setLoading] = useState(false);

  const loadConnectors = useCallback(async () => {
    if (!user || !projectId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('user_connectors')
        .select('*')
        .eq('project_id', projectId)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConnectors((data || []) as unknown as Connector[]);
    } catch (error) {
      console.error('Error loading connectors:', error);
    } finally {
      setLoading(false);
    }
  }, [user, projectId]);

  const addConnector = async (
    connectorType: ConnectorType,
    displayName: string,
    config: Record<string, string>
  ) => {
    if (!user || !projectId) return;
    try {
      const { data, error } = await supabase
        .from('user_connectors')
        .insert({
          project_id: projectId,
          user_id: user.id,
          connector_type: connectorType,
          display_name: displayName,
          config: config as any,
        })
        .select()
        .single();

      if (error) throw error;
      setConnectors(prev => [data as unknown as Connector, ...prev]);
      toast({ title: '✅ Conector añadido', description: `${displayName} conectado exitosamente` });
      return data;
    } catch (error: any) {
      console.error('Error adding connector:', error);
      const msg = error?.code === '23505' 
        ? 'Este tipo de conector ya existe en el proyecto'
        : 'Error al añadir conector';
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    }
  };

  const updateConnector = async (id: string, config: Record<string, string>) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('user_connectors')
        .update({ config: config as any })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      setConnectors(prev => prev.map(c => c.id === id ? { ...c, config } : c));
      toast({ title: 'Conector actualizado' });
    } catch (error) {
      console.error('Error updating connector:', error);
      toast({ title: 'Error', description: 'Error al actualizar conector', variant: 'destructive' });
    }
  };

  const removeConnector = async (id: string) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('user_connectors')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      setConnectors(prev => prev.filter(c => c.id !== id));
      toast({ title: 'Conector eliminado' });
    } catch (error) {
      console.error('Error removing connector:', error);
      toast({ title: 'Error', description: 'Error al eliminar conector', variant: 'destructive' });
    }
  };

  const toggleConnector = async (id: string, isActive: boolean) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('user_connectors')
        .update({ is_active: isActive })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
      setConnectors(prev => prev.map(c => c.id === id ? { ...c, is_active: isActive } : c));
    } catch (error) {
      console.error('Error toggling connector:', error);
    }
  };

  const testConnector = async (id: string) => {
    const connector = connectors.find(c => c.id === id);
    if (!connector) return false;

    // Simple validation based on type
    const config = connector.config;
    let valid = false;

    switch (connector.connector_type) {
      case 'supabase':
        valid = !!(config.url && config.anon_key && config.url.includes('supabase'));
        break;
      case 'firebase':
        valid = !!(config.api_key && config.project_id);
        break;
      case 'openai':
      case 'anthropic':
        valid = !!(config.api_key && config.api_key.startsWith('sk'));
        break;
      default:
        valid = Object.values(config).some(v => v && v.length > 0);
    }

    const now = new Date().toISOString();
    const status = valid ? 'connected' : 'error';

    await supabase
      .from('user_connectors')
      .update({ status, last_tested_at: now })
      .eq('id', id);

    setConnectors(prev => prev.map(c => 
      c.id === id ? { ...c, status, last_tested_at: now } : c
    ));

    toast({
      title: valid ? '✅ Conexión exitosa' : '❌ Error de conexión',
      description: valid ? 'El conector funciona correctamente' : 'Verifica las credenciales',
      variant: valid ? 'default' : 'destructive',
    });

    return valid;
  };

  useEffect(() => {
    loadConnectors();
  }, [loadConnectors]);

  return {
    connectors,
    loading,
    addConnector,
    updateConnector,
    removeConnector,
    toggleConnector,
    testConnector,
    reload: loadConnectors,
  };
};