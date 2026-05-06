import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import ReactMarkdown from 'react-markdown';
import { 
  Send, 
  Sparkles, 
  User, 
  Bot, 
  Trash2,
  Copy,
  Terminal,
  FileText,
  AlertCircle,
  Info,
  CheckCircle,
  MessageSquare,
  Paperclip,
  Image as ImageIcon,
  X,
  Loader2
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ProjectFile } from '@/hooks/useProject';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  images?: string[];
  generatedFiles?: { fileName: string; content: string; fileType: string }[];
}

interface ConsoleLog {
  id: string;
  type: 'log' | 'error' | 'warn' | 'info';
  message: string;
  timestamp: Date;
}

interface EnhancedAIChatProps {
  onFileGenerated: (fileName: string, content: string, fileType: ProjectFile['file_type']) => void;
  currentProject: {
    id: string;
    name: string;
    files: ProjectFile[];
  } | null;
  className?: string;
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-generate-code`;

// Parse generated files from markdown response
function parseGeneratedFiles(content: string): { fileName: string; content: string; fileType: string }[] {
  const files: { fileName: string; content: string; fileType: string }[] = [];
  const regex = /```(\w+):(.+?)\n([\s\S]*?)```/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    files.push({
      fileType: match[1],
      fileName: match[2].trim(),
      content: match[3].trim(),
    });
  }
  return files;
}

const EnhancedAIChat: React.FC<EnhancedAIChatProps> = ({ 
  onFileGenerated, 
  currentProject,
  className 
}) => {
  const { toast } = useToast();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `¡Hola! 👋 Soy tu agente de desarrollo IA. Puedo crear aplicaciones completas desde cero.

**¿Qué puedo hacer?**
- 🏗️ **Generar apps completas** — frontend y backend
- 🎨 **Replicar diseños** — sube una imagen o mockup y lo convierto a código
- 📁 **Crear múltiples archivos** — componentes, hooks, utils, estilos
- 🔧 **Backend** — edge functions, esquemas SQL, autenticación
- 🐛 **Debuggear** — analizo errores y propongo soluciones

**Sube una imagen** o **describe tu app** para comenzar.`,
      timestamp: new Date(),
    }
  ]);
  const [consoleLogs, setConsoleLogs] = useState<ConsoleLog[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');
  const [attachedImages, setAttachedImages] = useState<string[]>([]);
  const [attachedFileNames, setAttachedFileNames] = useState<string[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const consoleEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => { scrollToBottom(); }, [messages]);
  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consoleLogs]);

  // Console listener
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'console') {
        setConsoleLogs(prev => [...prev.slice(-49), {
          id: Date.now().toString(),
          type: event.data.level,
          message: event.data.message,
          timestamp: new Date()
        }]);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    Array.from(files).forEach(file => {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: 'Archivo muy grande', description: 'Máximo 10MB por archivo', variant: 'destructive' });
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const base64 = reader.result as string;
        setAttachedImages(prev => [...prev, base64]);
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

  const streamChat = useCallback(async (allMessages: Message[]) => {
    const apiMessages = allMessages.map(m => ({
      role: m.role,
      content: m.content,
      ...(m.images && m.images.length > 0 ? { images: m.images } : {})
    }));

    const resp = await fetch(CHAT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
      },
      body: JSON.stringify({
        messages: apiMessages,
        projectContext: currentProject ? {
          name: currentProject.name,
          files: currentProject.files.map(f => ({
            file_path: f.file_path,
            content: f.content,
            file_type: f.file_type
          }))
        } : undefined
      }),
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({ error: 'Error desconocido' }));
      throw new Error(errData.error || `Error ${resp.status}`);
    }

    if (!resp.body) throw new Error('No response body');

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let textBuffer = '';
    let assistantContent = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      textBuffer += decoder.decode(value, { stream: true });

      let newlineIndex: number;
      while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
        let line = textBuffer.slice(0, newlineIndex);
        textBuffer = textBuffer.slice(newlineIndex + 1);

        if (line.endsWith('\r')) line = line.slice(0, -1);
        if (line.startsWith(':') || line.trim() === '') continue;
        if (!line.startsWith('data: ')) continue;

        const jsonStr = line.slice(6).trim();
        if (jsonStr === '[DONE]') break;

        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) {
            assistantContent += content;
            setMessages(prev => {
              const last = prev[prev.length - 1];
              if (last?.role === 'assistant' && last.id.startsWith('streaming-')) {
                return prev.map((m, i) => i === prev.length - 1 ? { ...m, content: assistantContent } : m);
              }
              return [...prev, { id: 'streaming-' + Date.now(), role: 'assistant', content: assistantContent, timestamp: new Date() }];
            });
          }
        } catch {
          textBuffer = line + '\n' + textBuffer;
          break;
        }
      }
    }

    // Flush remaining
    if (textBuffer.trim()) {
      for (let raw of textBuffer.split('\n')) {
        if (!raw || raw.startsWith(':') || raw.trim() === '') continue;
        if (raw.endsWith('\r')) raw = raw.slice(0, -1);
        if (!raw.startsWith('data: ')) continue;
        const jsonStr = raw.slice(6).trim();
        if (jsonStr === '[DONE]') continue;
        try {
          const parsed = JSON.parse(jsonStr);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) assistantContent += content;
        } catch { /* ignore */ }
      }
    }

    return assistantContent;
  }, [currentProject]);

  const handleSendMessage = async () => {
    const text = inputValue.trim();
    if (!text && attachedImages.length === 0) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: text || (attachedImages.length > 0 ? 'Analiza estas imágenes y genera el código correspondiente.' : ''),
      timestamp: new Date(),
      images: attachedImages.length > 0 ? [...attachedImages] : undefined,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInputValue('');
    setAttachedImages([]);
    setAttachedFileNames([]);
    setIsGenerating(true);

    try {
      const fullContent = await streamChat(newMessages);

      // Parse generated files from response
      const generatedFiles = parseGeneratedFiles(fullContent);
      
      // Update final message with parsed files
      if (generatedFiles.length > 0) {
        setMessages(prev => {
          const updated = [...prev];
          const lastIdx = updated.length - 1;
          if (updated[lastIdx]?.role === 'assistant') {
            updated[lastIdx] = {
              ...updated[lastIdx],
              id: Date.now().toString(),
              generatedFiles,
            };
          }
          return updated;
        });

        // Auto-create files
        generatedFiles.forEach(file => {
          onFileGenerated(file.fileName, file.content, file.fileType as ProjectFile['file_type']);
        });

        toast({
          title: '¡Archivos generados!',
          description: `${generatedFiles.length} archivo${generatedFiles.length > 1 ? 's' : ''} creado${generatedFiles.length > 1 ? 's' : ''}`,
        });
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Error desconocido';
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `❌ **Error:** ${errMsg}`,
        timestamp: new Date(),
      }]);
      toast({ title: 'Error', description: errMsg, variant: 'destructive' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const clearChat = () => {
    setMessages([{
      id: '1', role: 'assistant',
      content: '¡Hola! 👋 Describe tu app o sube una imagen para comenzar.',
      timestamp: new Date(),
    }]);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: 'Copiado', description: 'Texto copiado al portapapeles' });
  };

  const getLogIcon = (type: ConsoleLog['type']) => {
    switch (type) {
      case 'error': return <AlertCircle className="w-4 h-4 text-destructive" />;
      case 'warn': return <AlertCircle className="w-4 h-4 text-warning" />;
      case 'info': return <Info className="w-4 h-4 text-info" />;
      default: return <CheckCircle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getLogColor = (type: ConsoleLog['type']) => {
    switch (type) {
      case 'error': return 'text-destructive';
      case 'warn': return 'text-warning';
      case 'info': return 'text-info';
      default: return 'text-foreground';
    }
  };

  return (
    <div className={`h-full bg-transparent flex flex-col ${className}`}>
      {/* Header */}
      <div className="p-3 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
              <Sparkles className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm">Agente IA Full-Stack</h3>
              <p className="text-xs text-muted-foreground">
                {isGenerating ? 'Generando...' : 'Listo para construir'}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={clearChat} className="h-8 px-3 text-xs">
            <Trash2 className="w-3 h-3 mr-1" />
            Limpiar
          </Button>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 bg-muted/50 h-9">
            <TabsTrigger value="chat" className="flex items-center gap-2 text-xs h-7 data-[state=active]:bg-background">
              <MessageSquare className="w-3 h-3" />
              Chat AI
            </TabsTrigger>
            <TabsTrigger value="console" className="flex items-center gap-2 text-xs h-7 data-[state=active]:bg-background">
              <Terminal className="w-3 h-3" />
              Consola {consoleLogs.length > 0 && `(${consoleLogs.length})`}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Tabs value={activeTab} className="flex-1 flex flex-col">
        <TabsContent value="chat" className="flex-1 flex flex-col mt-0">
          <ScrollArea className="flex-1 p-3">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex gap-3 max-w-[90%] ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${
                      message.role === 'user' 
                        ? 'bg-primary text-primary-foreground shadow-sm' 
                        : 'bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-sm'
                    }`}>
                      {message.role === 'user' ? <User className="w-3 h-3" /> : <Bot className="w-3 h-3" />}
                    </div>
                    
                    <div className={`rounded-lg p-3 shadow-sm ${
                      message.role === 'user' 
                        ? 'bg-primary text-primary-foreground' 
                        : 'bg-card/80 border border-border/50 text-foreground'
                    }`}>
                      {/* User uploaded images */}
                      {message.images && message.images.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {message.images.map((img, i) => (
                            <img 
                              key={i} 
                              src={img} 
                              alt={`Upload ${i + 1}`} 
                              className="w-24 h-24 object-cover rounded-md border border-border/30"
                            />
                          ))}
                        </div>
                      )}

                      {/* Message content with markdown */}
                      {message.role === 'assistant' ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none text-sm [&_pre]:bg-muted [&_pre]:p-2 [&_pre]:rounded [&_pre]:text-xs [&_code]:text-xs [&_code]:bg-muted [&_code]:px-1 [&_code]:rounded">
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                      )}

                      {/* Generated files badges */}
                      {message.generatedFiles && message.generatedFiles.length > 0 && (
                        <div className="mt-3 space-y-2 pt-2 border-t border-border/30">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4" />
                            <span className="text-xs font-medium">Archivos generados:</span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {message.generatedFiles.map((file, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {file.fileName}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs opacity-60">
                          {message.timestamp.toLocaleTimeString()}
                        </span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-4 w-4 p-0 opacity-40 hover:opacity-100"
                          onClick={() => copyToClipboard(message.content)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              
              {isGenerating && messages[messages.length - 1]?.role === 'user' && (
                <div className="flex gap-3 justify-start">
                  <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-sm">
                    <Bot className="w-3 h-3 text-primary-foreground" />
                  </div>
                  <div className="bg-card/80 border border-border/50 rounded-lg p-3 shadow-sm">
                    <div className="flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-primary" />
                      <span className="text-sm text-muted-foreground">Pensando...</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div ref={messagesEndRef} />
          </ScrollArea>
        </TabsContent>

        <TabsContent value="console" className="flex-1 flex flex-col mt-0">
          <div className="p-3 border-b border-border/50 flex items-center justify-between bg-muted/20">
            <span className="text-xs text-muted-foreground font-medium">
              {consoleLogs.length} mensaje{consoleLogs.length !== 1 ? 's' : ''}
            </span>
            <Button variant="ghost" size="sm" onClick={() => setConsoleLogs([])} className="h-6 px-2 text-xs">
              <Trash2 className="w-3 h-3 mr-1" />
              Limpiar
            </Button>
          </div>
          <ScrollArea className="flex-1 p-2">
            <div className="space-y-1">
              {consoleLogs.length === 0 ? (
                <div className="text-center text-muted-foreground text-sm py-8">
                  No hay mensajes de consola
                </div>
              ) : consoleLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-2 p-2 rounded text-xs hover:bg-accent/50">
                  {getLogIcon(log.type)}
                  <div className="flex-1 min-w-0">
                    <div className={`font-mono ${getLogColor(log.type)}`}>{log.message}</div>
                    <div className="text-muted-foreground text-xs mt-1">{log.timestamp.toLocaleTimeString()}</div>
                  </div>
                </div>
              ))}
            </div>
            <div ref={consoleEndRef} />
          </ScrollArea>
        </TabsContent>
      </Tabs>

      {/* Input Section */}
      <div className="p-3 border-t border-border/50 bg-background/80 backdrop-blur-sm space-y-2">
        {/* Attached images preview */}
        {attachedImages.length > 0 && (
          <div className="flex gap-2 flex-wrap">
            {attachedImages.map((img, i) => (
              <div key={i} className="relative group">
                <img src={img} alt={attachedFileNames[i]} className="w-16 h-16 object-cover rounded-lg border border-border" />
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

        <div className="relative rounded-xl border border-border bg-card overflow-hidden">
          <Textarea
            ref={textareaRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Describe tu app, sube un mockup, o pide cambios..."
            disabled={isGenerating}
            className="min-h-[60px] max-h-[120px] resize-none border-0 bg-transparent p-3 text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
          />
          <div className="flex items-center justify-between px-3 py-2 border-t border-border/50 bg-muted/20">
            <div className="flex items-center gap-1">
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
                disabled={isGenerating}
                className="h-7 px-2 text-xs gap-1"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Imagen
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
                        setInputValue(prev => prev + `\n\n--- ${file.name} ---\n${reader.result}`);
                      };
                      reader.readAsText(file);
                    }
                  };
                  input.click();
                }}
                disabled={isGenerating}
                className="h-7 px-2 text-xs gap-1"
              >
                <Paperclip className="w-3.5 h-3.5" />
                Archivo
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-muted-foreground hidden sm:block">
                ⌘+Enter para enviar
              </span>
              <Button 
                onClick={handleSendMessage} 
                disabled={(!inputValue.trim() && attachedImages.length === 0) || isGenerating}
                size="sm"
                className="h-7 px-3 text-xs gap-1"
              >
                {isGenerating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Enviar
              </Button>
            </div>
          </div>
        </div>

        {currentProject && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
            <FileText className="w-3 h-3" />
            <span>Proyecto: <span className="font-medium text-foreground">{currentProject.name}</span></span>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {currentProject.files.length} archivos
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
};

export default EnhancedAIChat;
