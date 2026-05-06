import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  ArrowRight,
  Sparkles,
  Globe,
  Smartphone,
  ShoppingCart,
  BarChart3,
  Users,
  Zap,
  ImageIcon,
  Paperclip,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface HomeContentProps {
  user: any;
  onProjectCreated: (projectId: string) => void;
}

const projectSuggestions = [
  {
    icon: Globe,
    title: "Landing Page",
    prompt: "Crea una landing page moderna para un producto SaaS con sección hero, features, pricing y testimonios",
  },
  {
    icon: Smartphone,
    title: "App Móvil",
    prompt: "Construye una app de gestión de tareas con categorías, fechas límite y seguimiento de progreso",
  },
  {
    icon: ShoppingCart,
    title: "E-commerce",
    prompt: "Crea una tienda online con listado de productos, carrito de compras y flujo de checkout",
  },
  {
    icon: BarChart3,
    title: "Dashboard",
    prompt: "Construye un dashboard de analytics con gráficos, métricas y tablas de datos",
  },
  {
    icon: Users,
    title: "App Social",
    prompt: "Crea una red social con perfiles, publicaciones y mensajería en tiempo real",
  },
  {
    icon: Zap,
    title: "API Integration",
    prompt: "Construye una app que integre APIs externas y muestre datos dinámicos",
  },
];

export function HomeContent({ user, onProjectCreated }: HomeContentProps) {
  const [prompt, setPrompt] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedFileNames, setAttachedFileNames] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files).forEach(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: 'Archivo muy grande', description: 'Máximo 10MB', variant: 'destructive' });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedImages(prev => [...prev, reader.result as string]);
        setAttachedFileNames(prev => [...prev, file.name]);
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removeAttachment = (index: number) => {
    setAttachedImages(prev => prev.filter((_, i) => i !== index));
    setAttachedFileNames(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateProject = async () => {
    if (!prompt.trim() && attachedImages.length === 0) return;

    setIsCreating(true);
    try {
      const projectName = prompt.slice(0, 50).trim() || "Nuevo Proyecto";
      
      const { data, error } = await supabase
        .from("projects")
        .insert({
          name: projectName,
          description: prompt,
          user_id: user?.id,
          template_type: "react",
        })
        .select()
        .single();

      if (error) throw error;

      // Create default starter file
      await supabase.from("project_files").insert({
        project_id: data.id,
        file_path: "src/App.tsx",
        content: `import React from 'react';\n\nfunction App() {\n  return (\n    <div className="min-h-screen bg-background flex items-center justify-center">\n      <div className="text-center">\n        <h1 className="text-4xl font-bold text-foreground mb-4">¡Bienvenido!</h1>\n        <p className="text-muted-foreground">Tu app está siendo construida con IA.</p>\n      </div>\n    </div>\n  );\n}\n\nexport default App;`,
        file_type: "typescript",
      });

      // Save initial prompt + images to chat history
      const chatContent = attachedImages.length > 0 
        ? JSON.stringify({ text: prompt, images: attachedImages })
        : prompt;

      await supabase.from("chat_history").insert({
        project_id: data.id,
        user_id: user?.id,
        role: "user",
        content: chatContent,
      });

      toast({
        title: "¡Proyecto creado!",
        description: "Redirigiendo al editor...",
      });

      onProjectCreated(data.id);
      navigate(`/project/${data.id}`);
    } catch (error) {
      console.error("Error creating project:", error);
      toast({
        title: "Error",
        description: "No se pudo crear el proyecto",
        variant: "destructive",
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleSuggestionClick = (suggestion: typeof projectSuggestions[0]) => {
    setPrompt(suggestion.prompt);
  };

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-3xl space-y-8">
        {/* Hero Section */}
        <div className="text-center space-y-4 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium">
            <Sparkles className="w-4 h-4" />
            Desarrollo Full-Stack con IA
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-foreground">
            ¿Qué quieres construir?
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">
            Describe tu app, sube un mockup o diseño, y la IA generará el código completo — frontend y backend.
          </p>
        </div>

        {/* Input Section */}
        <div className="relative animate-slide-up">
          <div className="relative rounded-2xl border border-border bg-card shadow-floating overflow-hidden">
            {/* Attached images */}
            {attachedImages.length > 0 && (
              <div className="flex gap-2 flex-wrap p-3 pb-0">
                {attachedImages.map((img, i) => (
                  <div key={i} className="relative group">
                    <img src={img} alt={attachedFileNames[i]} className="w-20 h-20 object-cover rounded-lg border border-border" />
                    <button
                      onClick={() => removeAttachment(i)}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                    <span className="absolute bottom-0 left-0 right-0 bg-background/80 text-[10px] text-center truncate px-0.5 rounded-b-lg">
                      {attachedFileNames[i]}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <Textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Describe tu app con detalle... o sube una imagen de referencia"
              className="min-h-[140px] resize-none border-0 bg-transparent p-4 text-base focus-visible:ring-0 focus-visible:ring-offset-0"
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  handleCreateProject();
                }
              }}
            />
            <div className="flex items-center justify-between p-4 border-t border-border bg-muted/30">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 px-3 text-xs gap-1.5"
                >
                  <ImageIcon className="w-4 h-4" />
                  Subir imagen
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.txt,.md,.json,.csv,.tsx,.ts,.js,.css,.html';
                    input.onchange = (e: any) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = () => {
                          setPrompt(prev => prev + `\n\n--- ${file.name} ---\n${reader.result}`);
                        };
                        reader.readAsText(file);
                      }
                    };
                    input.click();
                  }}
                  className="h-8 px-3 text-xs gap-1.5"
                >
                  <Paperclip className="w-4 h-4" />
                  Adjuntar archivo
                </Button>
              </div>
              <Button
                onClick={handleCreateProject}
                disabled={(!prompt.trim() && attachedImages.length === 0) || isCreating}
                className="bg-gradient-primary hover:opacity-90 gap-2"
              >
                {isCreating ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    Creando...
                  </>
                ) : (
                  <>
                    Empezar a construir
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Suggestions */}
        <div className="space-y-4 animate-fade-in" style={{ animationDelay: "0.2s" }}>
          <p className="text-sm text-muted-foreground text-center">
            O empieza con una plantilla
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {projectSuggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => handleSuggestionClick(suggestion)}
                className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card/50 hover:bg-muted/50 hover:border-primary/30 transition-all text-left group"
              >
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                  <suggestion.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="text-sm font-medium">{suggestion.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Features */}
        <div className="grid grid-cols-3 gap-6 pt-8 border-t border-border animate-fade-in" style={{ animationDelay: "0.3s" }}>
          <div className="text-center">
            <div className="text-2xl font-bold text-foreground">React</div>
            <div className="text-sm text-muted-foreground">Frontend</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-foreground">TypeScript</div>
            <div className="text-sm text-muted-foreground">Type-safe</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-foreground">Tailwind</div>
            <div className="text-sm text-muted-foreground">Styling</div>
          </div>
        </div>
      </div>
    </div>
  );
}
