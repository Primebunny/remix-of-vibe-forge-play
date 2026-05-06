import React, { useRef, useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  Monitor, 
  Tablet, 
  Smartphone, 
  RotateCcw, 
  ExternalLink,
  Maximize2,
  Eye,
  EyeOff,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface EnhancedPreviewProps {
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  autoRefresh?: boolean;
  onConsoleMessage?: (message: any) => void;
}

type PreviewMode = 'desktop' | 'tablet' | 'mobile';

const EnhancedPreview: React.FC<EnhancedPreviewProps> = ({
  htmlCode,
  cssCode,
  jsCode,
  autoRefresh = true,
  onConsoleMessage
}) => {
  const { toast } = useToast();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('desktop');
  const [isLoading, setIsLoading] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showGrid, setShowGrid] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());

  const updatePreview = React.useCallback(() => {
    if (!iframeRef.current) return;

    setIsLoading(true);
    
    const fullHtml = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Live Preview</title>
    <style>
        * {
            box-sizing: border-box;
        }
        body {
            margin: 0;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
        }
        ${cssCode}
        
        ${showGrid ? `
        body::before {
            content: '';
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: 
                linear-gradient(rgba(0,123,255,0.1) 1px, transparent 1px),
                linear-gradient(90deg, rgba(0,123,255,0.1) 1px, transparent 1px);
            background-size: 20px 20px;
            pointer-events: none;
            z-index: 9999;
        }
        ` : ''}
    </style>
</head>
<body>
    ${htmlCode}
    
    <script>
        // Enhanced console capture
        (function() {
            const originalLog = console.log;
            const originalError = console.error;
            const originalWarn = console.warn;
            const originalInfo = console.info;
            
            function sendToParent(level, args) {
                try {
                    const message = args.map(arg => 
                        typeof arg === 'object' ? JSON.stringify(arg, null, 2) : String(arg)
                    ).join(' ');
                    
                    window.parent.postMessage({
                        type: 'console',
                        level: level,
                        message: message,
                        timestamp: new Date().toISOString()
                    }, '*');
                } catch (e) {
                    // Fallback for circular references
                    window.parent.postMessage({
                        type: 'console',
                        level: level,
                        message: String(args[0]),
                        timestamp: new Date().toISOString()
                    }, '*');
                }
            }
            
            console.log = function(...args) {
                originalLog.apply(console, args);
                sendToParent('log', args);
            };
            
            console.error = function(...args) {
                originalError.apply(console, args);
                sendToParent('error', args);
            };
            
            console.warn = function(...args) {
                originalWarn.apply(console, args);
                sendToParent('warn', args);
            };
            
            console.info = function(...args) {
                originalInfo.apply(console, args);
                sendToParent('info', args);
            };
            
            // Capture runtime errors
            window.addEventListener('error', function(e) {
                sendToParent('error', [e.message + ' at ' + e.filename + ':' + e.lineno]);
            });
            
            // Capture unhandled promise rejections
            window.addEventListener('unhandledrejection', function(e) {
                sendToParent('error', ['Unhandled Promise Rejection:', e.reason]);
            });
            
            // Send ready message
            window.parent.postMessage({
                type: 'ready',
                timestamp: new Date().toISOString()
            }, '*');
        })();
        
        // User JavaScript code
        try {
            ${jsCode}
        } catch (error) {
            console.error('Error en el código JavaScript:', error.message);
        }
    </script>
</body>
</html>`;

    const blob = new Blob([fullHtml], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    
    iframeRef.current.onload = () => {
      setIsLoading(false);
      setLastUpdate(new Date());
      URL.revokeObjectURL(url);
    };
    
    iframeRef.current.src = url;
  }, [htmlCode, cssCode, jsCode, showGrid]);

  useEffect(() => {
    if (autoRefresh) {
      const timeoutId = setTimeout(updatePreview, 300);
      return () => clearTimeout(timeoutId);
    }
  }, [htmlCode, cssCode, jsCode, autoRefresh, updatePreview]);

  const getPreviewDimensions = () => {
    switch (previewMode) {
      case 'tablet':
        return { width: '768px', height: '1024px' };
      case 'mobile':
        return { width: '375px', height: '667px' };
      default:
        return { width: '100%', height: '100%' };
    }
  };

  const openInNewTab = () => {
    const fullHtml = `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Code Vibes - Live Preview</title>
    <style>
        * { box-sizing: border-box; }
        body { 
            margin: 0; 
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
        }
        ${cssCode}
    </style>
</head>
<body>
    ${htmlCode}
    <script>
        ${jsCode}
    </script>
</body>
</html>`;

    const newWindow = window.open('', '_blank');
    if (newWindow) {
      newWindow.document.write(fullHtml);
      newWindow.document.close();
    }
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const getDeviceIcon = (mode: PreviewMode) => {
    switch (mode) {
      case 'tablet': return <Tablet className="w-4 h-4" />;
      case 'mobile': return <Smartphone className="w-4 h-4" />;
      default: return <Monitor className="w-4 h-4" />;
    }
  };

  const dimensions = getPreviewDimensions();

  return (
    <Card className={`h-full bg-background border-border flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}>
      {/* Toolbar */}
      <div className="bg-editor-sidebar border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              Vista Previa
            </h3>
            {isLoading && (
              <div className="flex items-center gap-2">
                <div className="animate-spin w-4 h-4 border-2 border-primary border-t-transparent rounded-full"></div>
                <span className="text-xs text-muted-foreground">Actualizando...</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-1">
            {/* Device mode buttons */}
            {(['desktop', 'tablet', 'mobile'] as PreviewMode[]).map((mode) => (
              <Button
                key={mode}
                variant={previewMode === mode ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setPreviewMode(mode)}
                className="h-8 px-2"
              >
                {getDeviceIcon(mode)}
              </Button>
            ))}
            
            <Separator orientation="vertical" className="h-6 mx-2" />
            
            {/* Grid toggle */}
            <Button
              variant={showGrid ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setShowGrid(!showGrid)}
              className="h-8 px-2"
            >
              {showGrid ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </Button>
            
            {/* Refresh button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={updatePreview}
              disabled={isLoading}
              className="h-8 px-2"
            >
              <RotateCcw className="w-4 h-4" />
            </Button>
            
            {/* Fullscreen toggle */}
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleFullscreen}
              className="h-8 px-2"
            >
              <Maximize2 className="w-4 h-4" />
            </Button>
            
            {/* External link */}
            <Button
              variant="ghost"
              size="sm"
              onClick={openInNewTab}
              className="h-8 px-2"
            >
              <ExternalLink className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        {/* Status bar */}
        <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-4">
            <Badge variant="secondary" className="text-xs">
              {previewMode === 'desktop' ? 'Escritorio' : 
               previewMode === 'tablet' ? 'Tablet' : 'Móvil'}
            </Badge>
            {previewMode !== 'desktop' && (
              <span>{dimensions.width} × {dimensions.height}</span>
            )}
            {autoRefresh && (
              <div className="flex items-center gap-1">
                <Zap className="w-3 h-3 text-primary" />
                <span>Auto-refresh</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-2">
            <span>Actualizado: {lastUpdate.toLocaleTimeString()}</span>
          </div>
        </div>
      </div>

      {/* Preview Container */}
      <div className="flex-1 bg-muted/30 flex items-center justify-center p-4 overflow-auto">
        <div 
          className="bg-white shadow-lg rounded-lg overflow-hidden transition-all duration-300"
          style={{
            width: dimensions.width,
            height: dimensions.height,
            maxWidth: '100%',
            maxHeight: '100%'
          }}
        >
          <iframe
            ref={iframeRef}
            className="w-full h-full border-0"
            title="Live Preview"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
          />
        </div>
      </div>
      
      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-background/80 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Cargando vista previa...</p>
          </div>
        </div>
      )}
    </Card>
  );
};

export default EnhancedPreview;