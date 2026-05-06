-- Fix the infinite recursion in user_roles policy by dropping and recreating
DROP POLICY IF EXISTS "Users can view user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can manage their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Project owners can manage roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view roles for projects they have access to" ON public.user_roles;

-- Create a security definer function to check roles without recursion
CREATE OR REPLACE FUNCTION public.get_user_project_access(_user_id uuid, _project_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.projects p 
    WHERE p.id = _project_id 
    AND p.user_id = _user_id
  );
$$;

-- Recreate user_roles policies without recursion
CREATE POLICY "Users can view project roles" 
ON public.user_roles 
FOR SELECT 
USING (
  project_id IN (
    SELECT p.id FROM public.projects p 
    WHERE p.user_id = auth.uid() OR p.is_public = true
  )
);

CREATE POLICY "Project owners can manage roles" 
ON public.user_roles 
FOR ALL 
USING (
  project_id IN (
    SELECT p.id FROM public.projects p 
    WHERE p.user_id = auth.uid()
  )
);