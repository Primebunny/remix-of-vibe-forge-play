import React, { useState, useRef, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { 
  Send, 
  Sparkles, 
  User, 
  Bot, 
  Settings, 
  Key,
  Trash2,
  Copy
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  generatedCode?: {
    html?: string;
    css?: string;
    js?: string;
  };
}

type AIProvider = 'openai' | 'deepseek' | 'anthropic';

interface AIChatProps {
  onCodeGenerated: (html: string, css: string, js: string) => void;
  className?: string;
}

const AIChat: React.FC<AIChatProps> = ({ onCodeGenerated, className }) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: '¡Hola! Soy tu asistente de Code Vibes. Describe qué aplicación quieres crear y yo genero el código por ti. Por ejemplo: "Crea una landing page para una cafetería con un menú interactivo" o "Haz un juego de memoria con cartas".',
      timestamp: new Date(),
    }
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showApiDialog, setShowApiDialog] = useState(false);
  const [aiProvider, setAiProvider] = useState<AIProvider>('openai');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getApiConfig = () => {
    switch (aiProvider) {
      case 'openai':
        return {
          url: 'https://api.openai.com/v1/chat/completions',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          model: 'gpt-4'
        };
      case 'deepseek':
        return {
          url: 'https://api.deepseek.com/v1/chat/completions',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          model: 'deepseek-coder'
        };
      case 'anthropic':
        return {
          url: 'https://api.anthropic.com/v1/messages',
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json',
            'anthropic-version': '2023-06-01'
          },
          model: 'claude-3-sonnet-20240229'
        };
      default:
        throw new Error('Proveedor de IA no soportado');
    }
  };

  const generateCodeWithAI = async (prompt: string): Promise<{ html: string; css: string; js: string }> => {
    if (!apiKey) {
      throw new Error('API Key requerida');
    }

    const systemPrompt = `Eres un experto desarrollador web que genera código HTML, CSS y JavaScript basado en descripciones en lenguaje natural. 

IMPORTANTE:
- Genera código completo y funcional
- Usa CSS moderno con gradientes y animaciones
- Incluye JavaScript interactivo cuando sea apropiado
- El HTML debe ser semánticamente correcto
- Usa colores atractivos y diseño responsivo
- Incluye al menos 2-3 elementos interactivos

Formato de respuesta:
Debes responder EXACTAMENTE en este formato JSON:
{
  "html": "código HTML aquí",
  "css": "código CSS aquí", 
  "js": "código JavaScript aquí"
}

Usuario: ${prompt}`;

    const config = getApiConfig();
    let requestBody;

    if (aiProvider === 'anthropic') {
      requestBody = {
        model: config.model,
        max_tokens: 3000,
        messages: [
          {
            role: 'user',
            content: systemPrompt + '\n\n' + prompt
          }
        ]
      };
    } else {
      requestBody = {
        model: config.model,
        messages: [
          {
            role: 'system',
            content: systemPrompt
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 3000,
      };
    }

    const response = await fetch(config.url, {
      method: 'POST',
      headers: config.headers,
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      throw new Error(`Error de API: ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    
    try {
      // Extraer el JSON de la respuesta
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No se pudo extraer el código JSON');
      }
      
      const codeData = JSON.parse(jsonMatch[0]);
      return {
        html: codeData.html || '',
        css: codeData.css || '',
        js: codeData.js || ''
      };
    } catch (error) {
      throw new Error('Error al procesar la respuesta de la IA');
    }
  };

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return;

    if (!apiKey) {
      setShowApiDialog(true);
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsGenerating(true);

    try {
      const generatedCode = await generateCodeWithAI(inputValue);
      
      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: '¡Perfecto! He generado tu aplicación. El código se ha aplicado automáticamente en el editor. ¿Te gustaría hacer algún ajuste o crear algo nuevo?',
        timestamp: new Date(),
        generatedCode
      };

      setMessages(prev => [...prev, assistantMessage]);
      onCodeGenerated(generatedCode.html, generatedCode.css, generatedCode.js);

      toast({
        title: "¡Aplicación generada!",
        description: "El código se ha aplicado en el editor",
      });

    } catch (error) {
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Lo siento, hubo un error al generar el código: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);

      toast({
        title: "Error",
        description: "No se pudo generar el código",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([
      {
        id: '1',
        role: 'assistant',
        content: '¡Hola! Soy tu asistente de Code Vibes. Describe qué aplicación quieres crear y yo genero el código por ti.',
        timestamp: new Date(),
      }
    ]);
    toast({
      title: "Chat limpiado",
      description: "El historial de conversación se ha borrado",
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado",
      description: "Mensaje copiado al portapapeles",
    });
  };

  return (
    <Card className={`h-full bg-editor-sidebar border-border flex flex-col ${className}`}>
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-primary" />
            AI Assistant
          </h3>
          <div className="flex gap-1">
            <Dialog open={showApiDialog} onOpenChange={setShowApiDialog}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <Key className="w-3 h-3" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Configurar IA</DialogTitle>
                  <DialogDescription>
                    Selecciona tu proveedor de IA e ingresa tu API Key correspondiente.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="provider">Proveedor de IA</Label>
                    <Select value={aiProvider} onValueChange={(value: AIProvider) => setAiProvider(value)}>
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona un proveedor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="openai">OpenAI (GPT-4)</SelectItem>
                        <SelectItem value="deepseek">DeepSeek Coder</SelectItem>
                        <SelectItem value="anthropic">Anthropic (Claude)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="apikey">API Key</Label>
                    <Input
                      id="apikey"
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder={
                        aiProvider === 'openai' ? 'sk-...' :
                        aiProvider === 'deepseek' ? 'sk-...' :
                        'sk-ant-...'
                      }
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      {aiProvider === 'openai' && 'Obtén tu API key en: https://platform.openai.com/api-keys'}
                      {aiProvider === 'deepseek' && 'Obtén tu API key en: https://platform.deepseek.com/api-keys'}
                      {aiProvider === 'anthropic' && 'Obtén tu API key en: https://console.anthropic.com/'}
                    </p>
                  </div>
                  <Button 
                    onClick={() => setShowApiDialog(false)}
                    className="w-full"
                    disabled={!apiKey}
                  >
                    Guardar
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
            
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={clearChat}>
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
        
        {apiKey && (
          <Badge variant="secondary" className="mt-2 text-xs">
            API Key configurada ✓
          </Badge>
        )}
      </div>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div className={`flex gap-3 max-w-[85%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-gradient-accent text-white'
                }`}>
                  {message.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                
                <div className={`rounded-lg p-3 ${
                  message.role === 'user' 
                    ? 'bg-primary text-primary-foreground' 
                    : 'bg-muted text-foreground'
                }`}>
                  <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  
                  {message.generatedCode && (
                    <div className="mt-2 pt-2 border-t border-border">
                      <Badge variant="secondary" className="text-xs">
                        Código generado ✨
                      </Badge>
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs opacity-70">
                      {message.timestamp.toLocaleTimeString()}
                    </span>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-4 w-4 p-0 opacity-50 hover:opacity-100"
                      onClick={() => copyToClipboard(message.content)}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
          
          {isGenerating && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-gradient-accent flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-muted rounded-lg p-3">
                <div className="flex items-center gap-2">
                  <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></div>
                  <span className="text-sm">Generando código...</span>
                </div>
              </div>
            </div>
          )}
        </div>
        <div ref={messagesEndRef} />
      </ScrollArea>

      <div className="p-4 border-t border-border">
        <div className="flex gap-2">
          <Input
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Describe qué aplicación quieres crear..."
            disabled={isGenerating}
            className="flex-1"
          />
          <Button
            onClick={handleSendMessage}
            disabled={isGenerating || !inputValue.trim()}
            className="bg-gradient-primary hover:opacity-90"
          >
            <Send className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="mt-2 text-xs text-muted-foreground">
          Ejemplos: "Crea un portfolio personal", "Haz un calculadora", "Landing page para restaurante"
        </div>
      </div>
    </Card>
  );
};

export default AIChat;