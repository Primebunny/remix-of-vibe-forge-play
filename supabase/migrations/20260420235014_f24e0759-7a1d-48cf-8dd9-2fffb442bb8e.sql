
-- Create connector type enum
CREATE TYPE public.connector_type AS ENUM (
  'supabase', 'firebase', 'vercel', 'netlify', 'planetscale', 
  'github', 'stripe', 'openai', 'anthropic', 'custom_api'
);

-- Create user_connectors table
CREATE TABLE public.user_connectors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL,
  user_id UUID NOT NULL,
  connector_type public.connector_type NOT NULL,
  display_name TEXT NOT NULL,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT true,
  status TEXT NOT NULL DEFAULT 'connected',
  last_tested_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(project_id, connector_type)
);

-- Enable RLS
ALTER TABLE public.user_connectors ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their own connectors"
  ON public.user_connectors FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own connectors"
  ON public.user_connectors FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own connectors"
  ON public.user_connectors FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own connectors"
  ON public.user_connectors FOR DELETE
  USING (auth.uid() = user_id);

-- Timestamp trigger
CREATE TRIGGER update_user_connectors_updated_at
  BEFORE UPDATE ON public.user_connectors
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
