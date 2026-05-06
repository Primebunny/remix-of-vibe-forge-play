import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  Home,
  Search,
  FolderOpen,
  Clock,
  Star,
  Plus,
  Settings,
  LogOut,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface Project {
  id: string;
  name: string;
  updated_at: string;
  is_starred?: boolean;
}

interface AppSidebarProps {
  user: any;
  profile: any;
  projects: Project[];
  onSignOut: () => void;
  onCreateProject: () => void;
  onOpenSettings: () => void;
}

const mainNavItems = [
  { title: "Home", icon: Home, path: "/" },
  { title: "Search", icon: Search, path: "/search" },
];

export function AppSidebar({
  user,
  profile,
  projects,
  onSignOut,
  onCreateProject,
  onOpenSettings,
}: AppSidebarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { state } = useSidebar();
  const isCollapsed = state === "collapsed";

  const recentProjects = projects.slice(0, 5);
  const starredProjects = projects.filter((p) => p.is_starred);

  return (
    <Sidebar className="border-r border-border bg-editor-sidebar">
      <SidebarHeader className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-primary flex items-center justify-center">
            <Sparkles className="w-4 h-4 text-primary-foreground" />
          </div>
          {!isCollapsed && (
            <span className="font-semibold text-foreground">CodeVibes</span>
          )}
        </div>
      </SidebarHeader>

      <SidebarContent className="px-2">
        {/* Main Navigation */}
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {mainNavItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    onClick={() => navigate(item.path)}
                    isActive={location.pathname === item.path}
                    className={cn(
                      "w-full transition-all duration-200",
                      location.pathname === item.path
                        ? "bg-primary/10 text-primary"
                        : "hover:bg-muted"
                    )}
                  >
                    <item.icon className="w-4 h-4" />
                    {!isCollapsed && <span>{item.title}</span>}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Create Button */}
        <SidebarGroup className="mt-4">
          <SidebarGroupContent>
            <Button
              onClick={onCreateProject}
              className="w-full bg-gradient-primary hover:opacity-90 text-primary-foreground gap-2"
            >
              <Plus className="w-4 h-4" />
              {!isCollapsed && "New Project"}
            </Button>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Projects Section */}
        <SidebarGroup className="mt-6">
          <SidebarGroupLabel className="flex items-center gap-2 text-muted-foreground">
            <FolderOpen className="w-4 h-4" />
            {!isCollapsed && "Projects"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {projects.slice(0, 8).map((project) => (
                <SidebarMenuItem key={project.id}>
                  <SidebarMenuButton
                    onClick={() => navigate(`/project/${project.id}`)}
                    className="w-full hover:bg-muted transition-colors"
                  >
                    <div className="w-2 h-2 rounded-full bg-primary/50" />
                    {!isCollapsed && (
                      <span className="truncate">{project.name}</span>
                    )}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {/* Recent Section */}
        {recentProjects.length > 0 && (
          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" />
              {!isCollapsed && "Recent"}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {recentProjects.map((project) => (
                  <SidebarMenuItem key={project.id}>
                    <SidebarMenuButton
                      onClick={() => navigate(`/project/${project.id}`)}
                      className="w-full hover:bg-muted transition-colors text-sm"
                    >
                      {!isCollapsed && (
                        <span className="truncate text-muted-foreground">
                          {project.name}
                        </span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {/* Starred Section */}
        {starredProjects.length > 0 && (
          <SidebarGroup className="mt-4">
            <SidebarGroupLabel className="flex items-center gap-2 text-muted-foreground">
              <Star className="w-4 h-4" />
              {!isCollapsed && "Starred"}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {starredProjects.map((project) => (
                  <SidebarMenuItem key={project.id}>
                    <SidebarMenuButton
                      onClick={() => navigate(`/project/${project.id}`)}
                      className="w-full hover:bg-muted transition-colors"
                    >
                      <Star className="w-3 h-3 fill-warning text-warning" />
                      {!isCollapsed && (
                        <span className="truncate">{project.name}</span>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-3 border-t border-border">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 px-2 hover:bg-muted"
            >
              <Avatar className="w-8 h-8">
                <AvatarImage src={profile?.avatar_url} />
                <AvatarFallback className="bg-primary/20 text-primary text-sm">
                  {profile?.display_name?.charAt(0) || user?.email?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              {!isCollapsed && (
                <>
                  <div className="flex-1 text-left">
                    <p className="text-sm font-medium truncate">
                      {profile?.display_name || "User"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user?.email}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onClick={onOpenSettings}>
              <Settings className="w-4 h-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={onSignOut} className="text-destructive">
              <LogOut className="w-4 h-4 mr-2" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
