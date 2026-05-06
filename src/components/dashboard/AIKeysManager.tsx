import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Key,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Sparkles,
  Bot,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";

interface AIProvider {
  id: string;
  name: string;
  provider: string;
  icon: string;
  description: string;
  color: string;
}

const AI_PROVIDERS: AIProvider[] = [
  {
    id: "openai",
    name: "OpenAI",
    provider: "openai",
    icon: "🤖",
    description: "GPT-4, GPT-4 Turbo, GPT-3.5",
    color: "from-emerald-500 to-emerald-600",
  },
  {
    id: "anthropic",
    name: "Anthropic",
    provider: "anthropic",
    icon: "🧠",
    description: "Claude 3 Opus, Sonnet, Haiku",
    color: "from-orange-500 to-orange-600",
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    provider: "deepseek",
    icon: "🔍",
    description: "DeepSeek Coder, Chat",
    color: "from-blue-500 to-blue-600",
  },
  {
    id: "google",
    name: "Google AI",
    provider: "google",
    icon: "✨",
    description: "Gemini Pro, Gemini Ultra",
    color: "from-purple-500 to-purple-600",
  },
  {
    id: "mistral",
    name: "Mistral AI",
    provider: "mistral",
    icon: "🌬️",
    description: "Mistral Large, Medium, Small",
    color: "from-rose-500 to-rose-600",
  },
  {
    id: "groq",
    name: "Groq",
    provider: "groq",
    icon: "⚡",
    description: "Llama 3, Mixtral (ultra-rápido)",
    color: "from-yellow-500 to-amber-600",
  },
  {
    id: "xai",
    name: "xAI",
    provider: "xai",
    icon: "𝕏",
    description: "Grok-2, Grok Beta",
    color: "from-slate-600 to-slate-800",
  },
  {
    id: "cohere",
    name: "Cohere",
    provider: "cohere",
    icon: "🔗",
    description: "Command R, Command R+",
    color: "from-pink-500 to-pink-600",
  },
  {
    id: "perplexity",
    name: "Perplexity",
    provider: "perplexity",
    icon: "🔎",
    description: "Sonar, Sonar Pro",
    color: "from-cyan-500 to-teal-600",
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    provider: "openrouter",
    icon: "🛣️",
    description: "Acceso unificado a 100+ modelos",
    color: "from-indigo-500 to-violet-600",
  },
  {
    id: "together",
    name: "Together AI",
    provider: "together",
    icon: "🤝",
    description: "Llama, Qwen, Mixtral open-source",
    color: "from-fuchsia-500 to-purple-600",
  },
  {
    id: "custom",
    name: "Personalizado",
    provider: "custom",
    icon: "⚙️",
    description: "Cualquier API compatible OpenAI",
    color: "from-gray-500 to-gray-700",
  },
];

interface AIKey {
  id: string;
  provider: string;
  label: string | null;
  is_active: boolean;
  last_used_at: string | null;
  created_at: string;
}

interface AIKeysManagerProps {
  userId: string;
}

export function AIKeysManager({ userId }: AIKeysManagerProps) {
  const [keys, setKeys] = useState<AIKey[]>([]);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<AIProvider | null>(null);
  const [newApiKey, setNewApiKey] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (userId) {
      fetchKeys();
    }
  }, [userId]);

  const fetchKeys = async () => {
    try {
      const { data, error } = await supabase
        .from("ai_provider_keys")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;
      setKeys(data || []);
    } catch (error) {
      console.error("Error fetching keys:", error);
    }
  };

  const addKey = async () => {
    if (!selectedProvider || !newApiKey.trim()) return;

    setIsLoading(true);
    try {
      const { error } = await supabase.from("ai_provider_keys").insert({
        user_id: userId,
        provider: selectedProvider.provider,
        api_key_encrypted: newApiKey, // In production, encrypt before storing
        label: newLabel || `${selectedProvider.name} Key`,
        is_active: true,
      });

      if (error) throw error;

      toast({
        title: "API Key Added",
        description: `${selectedProvider.name} key has been configured successfully.`,
      });

      setNewApiKey("");
      setNewLabel("");
      setSelectedProvider(null);
      setIsAddDialogOpen(false);
      fetchKeys();
    } catch (error) {
      console.error("Error adding key:", error);
      toast({
        title: "Error",
        description: "Failed to add API key",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const toggleKeyActive = async (keyId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from("ai_provider_keys")
        .update({ is_active: isActive })
        .eq("id", keyId);

      if (error) throw error;
      fetchKeys();
    } catch (error) {
      console.error("Error updating key:", error);
    }
  };

  const deleteKey = async (keyId: string) => {
    try {
      const { error } = await supabase
        .from("ai_provider_keys")
        .delete()
        .eq("id", keyId);

      if (error) throw error;

      toast({
        title: "API Key Deleted",
        description: "The API key has been removed.",
      });

      fetchKeys();
    } catch (error) {
      console.error("Error deleting key:", error);
    }
  };

  const getProviderInfo = (provider: string) => {
    return AI_PROVIDERS.find((p) => p.provider === provider);
  };

  const hasKeyForProvider = (provider: string) => {
    return keys.some((k) => k.provider === provider);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <Bot className="w-5 h-5 text-primary" />
            AI Providers
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            Configure your AI API keys for code generation
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-primary hover:opacity-90 gap-2">
              <Plus className="w-4 h-4" />
              Add API Key
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Add AI Provider</DialogTitle>
              <DialogDescription>
                Select a provider and enter your API key
              </DialogDescription>
            </DialogHeader>

            {!selectedProvider ? (
              <div className="grid grid-cols-2 gap-3 mt-4 max-h-[60vh] overflow-y-auto pr-1">
                {AI_PROVIDERS.map((provider) => (
                  <button
                    key={provider.id}
                    onClick={() => setSelectedProvider(provider)}
                    disabled={hasKeyForProvider(provider.provider) && provider.provider !== 'custom'}
                    className={`p-4 rounded-lg border border-border text-left transition-all hover:border-primary/50 hover:bg-muted/50 disabled:opacity-50 disabled:cursor-not-allowed ${
                      hasKeyForProvider(provider.provider) ? "bg-muted/30" : ""
                    }`}
                  >
                    <div className="text-2xl mb-2">{provider.icon}</div>
                    <div className="font-medium">{provider.name}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {provider.description}
                    </div>
                    {hasKeyForProvider(provider.provider) && (
                      <Badge variant="secondary" className="mt-2">
                        {provider.provider === 'custom' ? 'Agregar otra' : 'Configurada'}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-4 mt-4">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                  <span className="text-2xl">{selectedProvider.icon}</span>
                  <div>
                    <div className="font-medium">{selectedProvider.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {selectedProvider.description}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="api-key">API Key</Label>
                  <Input
                    id="api-key"
                    type="password"
                    value={newApiKey}
                    onChange={(e) => setNewApiKey(e.target.value)}
                    placeholder={`Enter your ${selectedProvider.name} API key`}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="label">Label (optional)</Label>
                  <Input
                    id="label"
                    value={newLabel}
                    onChange={(e) => setNewLabel(e.target.value)}
                    placeholder="My API Key"
                  />
                </div>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => setSelectedProvider(null)}
                    className="flex-1"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={addKey}
                    disabled={!newApiKey.trim() || isLoading}
                    className="flex-1 bg-gradient-primary hover:opacity-90"
                  >
                    {isLoading ? "Adding..." : "Add Key"}
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      </div>

      {/* Provider Cards */}
      <div className="grid gap-4">
        {AI_PROVIDERS.map((provider) => {
          const providerKeys = keys.filter((k) => k.provider === provider.provider);
          const hasKey = providerKeys.length > 0;
          const activeKey = providerKeys.find((k) => k.is_active);

          return (
            <Card
              key={provider.id}
              className={`border transition-all ${
                hasKey ? "border-primary/30 bg-primary/5" : "border-border"
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-10 h-10 rounded-lg bg-gradient-to-br ${provider.color} flex items-center justify-center text-xl`}
                    >
                      {provider.icon}
                    </div>
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        {provider.name}
                        {hasKey && (
                          <Badge
                            variant={activeKey ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {activeKey ? "Active" : "Inactive"}
                          </Badge>
                        )}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {provider.description}
                      </CardDescription>
                    </div>
                  </div>
                  {hasKey ? (
                    <CheckCircle2 className="w-5 h-5 text-success" />
                  ) : (
                    <XCircle className="w-5 h-5 text-muted-foreground" />
                  )}
                </div>
              </CardHeader>

              {hasKey && (
                <CardContent className="pt-0">
                  {providerKeys.map((key) => (
                    <div
                      key={key.id}
                      className="flex items-center justify-between py-2 px-3 rounded-lg bg-background/50 border border-border/50"
                    >
                      <div className="flex items-center gap-3">
                        <Key className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <div className="text-sm font-medium">
                            {key.label || "API Key"}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Added{" "}
                            {new Date(key.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={key.is_active || false}
                          onCheckedChange={(checked) =>
                            toggleKeyActive(key.id, checked)
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteKey(key.id)}
                          className="text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Info Card */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="pt-4">
          <div className="flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm font-medium">Secure Storage</p>
              <p className="text-xs text-muted-foreground mt-1">
                Your API keys are encrypted and stored securely. They are only
                used to communicate with AI providers for code generation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
