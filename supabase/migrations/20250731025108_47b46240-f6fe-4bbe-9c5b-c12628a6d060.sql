-- Fix the infinite recursion in user_roles policy
-- First, drop the problematic policies
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can update their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can insert their own roles" ON public.user_roles;

-- Create simpler, non-recursive policies for user_roles
CREATE POLICY "Users can view user roles" 
ON public.user_roles 
FOR SELECT 
USING (true);

CREATE POLICY "Users can manage their own roles" 
ON public.user_roles 
FOR ALL 
USING (user_id = auth.uid());

-- Also fix project_sessions policies to avoid recursion
DROP POLICY IF EXISTS "Users can view project sessions" ON public.project_sessions;
DROP POLICY IF EXISTS "Users can update project sessions" ON public.project_sessions;
DROP POLICY IF EXISTS "Users can insert project sessions" ON public.project_sessions;

CREATE POLICY "Users can view all project sessions" 
ON public.project_sessions 
FOR SELECT 
USING (true);

CREATE POLICY "Users can manage their own sessions" 
ON public.project_sessions 
FOR ALL 
USING (user_id = auth.uid());

-- Make the ai-generate-code function public (not requiring JWT)
-- This is safe because it uses its own API key validation