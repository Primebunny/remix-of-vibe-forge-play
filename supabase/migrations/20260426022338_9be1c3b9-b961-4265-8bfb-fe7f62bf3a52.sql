-- Tabla de versiones / historial de proyectos
CREATE TABLE public.project_versions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  version_number INTEGER NOT NULL,
  label TEXT,
  message TEXT,
  files_snapshot JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX idx_project_versions_project ON public.project_versions(project_id, version_number DESC);

ALTER TABLE public.project_versions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view versions of their own projects"
ON public.project_versions FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view versions of public projects"
ON public.project_versions FOR SELECT
USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_versions.project_id AND p.is_public = true));

CREATE POLICY "Users can create versions for their own projects"
ON public.project_versions FOR INSERT
WITH CHECK (auth.uid() = user_id AND EXISTS (
  SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.user_id = auth.uid()
));

CREATE POLICY "Users can delete their own versions"
ON public.project_versions FOR DELETE
USING (auth.uid() = user_id);