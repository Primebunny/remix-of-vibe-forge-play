-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'owner', 'editor', 'viewer');

-- Create user roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'viewer',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, project_id)
);

-- Enable RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_project_role(_user_id UUID, _project_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND project_id = _project_id
      AND role = _role
  )
$$;

-- Function to get user role for a project
CREATE OR REPLACE FUNCTION public.get_user_project_role(_user_id UUID, _project_id UUID)
RETURNS app_role
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
    AND project_id = _project_id
  LIMIT 1
$$;

-- Create policies for user_roles
CREATE POLICY "Users can view roles for projects they have access to"
ON public.user_roles
FOR SELECT
USING (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid() OR id IN (
      SELECT project_id FROM public.user_roles WHERE user_id = auth.uid()
    )
  )
);

CREATE POLICY "Project owners can manage roles"
ON public.user_roles
FOR ALL
USING (
  project_id IN (
    SELECT id FROM public.projects WHERE user_id = auth.uid()
  ) OR
  public.has_project_role(auth.uid(), project_id, 'admin') OR
  public.has_project_role(auth.uid(), project_id, 'owner')
);

-- Create table for real-time collaboration
CREATE TABLE public.project_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  user_name TEXT,
  user_avatar TEXT,
  cursor_position JSONB,
  active_file TEXT,
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS for sessions
ALTER TABLE public.project_sessions ENABLE ROW LEVEL SECURITY;

-- Enable realtime for collaboration
ALTER TABLE public.project_sessions REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.project_sessions;

-- Create policies for sessions
CREATE POLICY "Users can manage their own sessions"
ON public.project_sessions
FOR ALL
USING (user_id = auth.uid());

CREATE POLICY "Users can view sessions for accessible projects"
ON public.project_sessions
FOR SELECT
USING (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid() OR id IN (
      SELECT project_id FROM public.user_roles WHERE user_id = auth.uid()
    )
  )
);

-- Create table for real-time file changes
CREATE TABLE public.file_changes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  file_id UUID REFERENCES public.project_files(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  change_type TEXT NOT NULL, -- 'edit', 'create', 'delete'
  change_data JSONB,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS and realtime for file changes
ALTER TABLE public.file_changes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.file_changes REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.file_changes;

-- Policies for file changes
CREATE POLICY "Users can insert file changes for accessible projects"
ON public.file_changes
FOR INSERT
WITH CHECK (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid() OR id IN (
      SELECT project_id FROM public.user_roles 
      WHERE user_id = auth.uid() AND role IN ('owner', 'admin', 'editor')
    )
  )
);

CREATE POLICY "Users can view file changes for accessible projects"
ON public.file_changes
FOR SELECT
USING (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid() OR id IN (
      SELECT project_id FROM public.user_roles WHERE user_id = auth.uid()
    )
  )
);

-- Create deployment configurations table
CREATE TABLE public.deployment_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'vercel', -- 'vercel', 'netlify', 'github-pages'
  config JSONB NOT NULL DEFAULT '{}',
  auto_deploy BOOLEAN DEFAULT true,
  branch TEXT DEFAULT 'main',
  build_command TEXT DEFAULT 'npm run build',
  output_directory TEXT DEFAULT 'dist',
  environment_variables JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS for deployment configs
ALTER TABLE public.deployment_configs ENABLE ROW LEVEL SECURITY;

-- Policies for deployment configs
CREATE POLICY "Project owners can manage deployment configs"
ON public.deployment_configs
FOR ALL
USING (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid()
  ) OR
  public.has_project_role(auth.uid(), project_id, 'admin') OR
  public.has_project_role(auth.uid(), project_id, 'owner')
);

-- Create deployments table to track deployment history
CREATE TABLE public.deployments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE NOT NULL,
  deployment_config_id UUID REFERENCES public.deployment_configs(id) ON DELETE CASCADE NOT NULL,
  commit_hash TEXT,
  status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'building', 'success', 'failed'
  deploy_url TEXT,
  build_logs TEXT,
  error_message TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS for deployments
ALTER TABLE public.deployments ENABLE ROW LEVEL SECURITY;

-- Policies for deployments
CREATE POLICY "Users can view deployments for accessible projects"
ON public.deployments
FOR SELECT
USING (
  project_id IN (
    SELECT id FROM public.projects 
    WHERE user_id = auth.uid() OR id IN (
      SELECT project_id FROM public.user_roles WHERE user_id = auth.uid()
    )
  )
);

-- Create trigger to auto-assign owner role when creating project
CREATE OR REPLACE FUNCTION public.assign_project_owner()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, project_id, role)
  VALUES (NEW.user_id, NEW.id, 'owner');
  RETURN NEW;
END;
$$;

CREATE TRIGGER assign_project_owner_trigger
  AFTER INSERT ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.assign_project_owner();

-- Update triggers for updated_at columns
CREATE TRIGGER update_user_roles_updated_at
  BEFORE UPDATE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_deployment_configs_updated_at
  BEFORE UPDATE ON public.deployment_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();