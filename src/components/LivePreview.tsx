import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RefreshCw, ExternalLink, Smartphone, Monitor, Tablet } from 'lucide-react';

interface PreviewProps {
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  autoRefresh?: boolean;
}

const LivePreview: React.FC<PreviewProps> = ({ 
  htmlCode, 
  cssCode, 
  jsCode, 
  autoRefresh = true 
}) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [previewMode, setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [isLoading, setIsLoading] = useState(false);

  const updatePreview = React.useCallback(() => {
    if (!iframeRef.current) return;
    
    setIsLoading(true);
    
    // Crear el contenido HTML completo
    const fullHTML = `
      <!DOCTYPE html>
      <html lang="es">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Live Preview</title>
        <style>
          ${cssCode}
        </style>
      </head>
      <body>
        ${htmlCode.replace(/<html[^>]*>|<\/html>|<head[^>]*>[\s\S]*?<\/head>|<body[^>]*>|<\/body>|<!DOCTYPE[^>]*>/gi, '')}
        <script>
          try {
            ${jsCode}
          } catch (error) {
            console.error('JavaScript Error:', error);
          }
        </script>
      </body>
      </html>
    `;

    // Escribir el contenido al iframe
    const iframe = iframeRef.current;
    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    
    if (doc) {
      doc.open();
      doc.write(fullHTML);
      doc.close();
    }

    setTimeout(() => setIsLoading(false), 300);
  }, [htmlCode, cssCode, jsCode]);

  useEffect(() => {
    if (autoRefresh) {
      const timeoutId = setTimeout(updatePreview, 500);
      return () => clearTimeout(timeoutId);
    }
  }, [htmlCode, cssCode, jsCode, autoRefresh, updatePreview]);

  const getPreviewDimensions = () => {
    switch (previewMode) {
      case 'mobile':
        return { width: '375px', height: '667px' };
      case 'tablet':
        return { width: '768px', height: '1024px' };
      default:
        return { width: '100%', height: '100%' };
    }
  };

  const openInNewTab = () => {
    const newWindow = window.open('', '_blank');
    if (newWindow) {
      const fullHTML = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Code Vibes Preview</title>
          <style>${cssCode}</style>
        </head>
        <body>
          ${htmlCode.replace(/<html[^>]*>|<\/html>|<head[^>]*>[\s\S]*?<\/head>|<body[^>]*>|<\/body>|<!DOCTYPE[^>]*>/gi, '')}
          <script>
            try {
              ${jsCode}
            } catch (error) {
              console.error('JavaScript Error:', error);
            }
          </script>
        </body>
        </html>
      `;
      newWindow.document.write(fullHTML);
      newWindow.document.close();
    }
  };

  const dimensions = getPreviewDimensions();

  return (
    <div className="h-full flex flex-col bg-editor-panel">
      {/* Preview Toolbar */}
      <div className="flex items-center justify-between p-4 bg-editor-sidebar border-b border-border">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-gradient-accent"></div>
          Vista Previa
        </h2>
        
        <div className="flex items-center gap-2">
          {/* Device Mode Selector */}
          <div className="flex items-center gap-1 bg-background rounded-lg p-1">
            <Button
              variant={previewMode === 'desktop' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPreviewMode('desktop')}
              className="h-8 w-8 p-0"
            >
              <Monitor className="w-4 h-4" />
            </Button>
            <Button
              variant={previewMode === 'tablet' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPreviewMode('tablet')}
              className="h-8 w-8 p-0"
            >
              <Tablet className="w-4 h-4" />
            </Button>
            <Button
              variant={previewMode === 'mobile' ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setPreviewMode('mobile')}
              className="h-8 w-8 p-0"
            >
              <Smartphone className="w-4 h-4" />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={updatePreview}
            disabled={isLoading}
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </Button>
          
          <Button
            variant="ghost"
            size="sm"
            onClick={openInNewTab}
          >
            <ExternalLink className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Preview Content */}
      <div className="flex-1 p-4 overflow-auto">
        <div 
          className="mx-auto bg-white rounded-lg shadow-soft overflow-hidden"
          style={previewMode !== 'desktop' ? dimensions : { width: '100%', height: '100%' }}
        >
          {isLoading && (
            <div className="absolute inset-0 bg-background/50 flex items-center justify-center z-10">
              <div className="flex items-center gap-2 text-foreground">
                <RefreshCw className="w-4 h-4 animate-spin" />
                Actualizando...
              </div>
            </div>
          )}
          
          <iframe
            ref={iframeRef}
            className="w-full h-full border-none"
            style={dimensions}
            title="Live Preview"
            sandbox="allow-scripts allow-same-origin allow-forms"
          />
        </div>
      </div>

      {/* Preview Info */}
      <div className="p-2 bg-editor-sidebar border-t border-border text-xs text-muted-foreground text-center">
        {previewMode === 'desktop' && 'Vista de Escritorio'}
        {previewMode === 'tablet' && `Vista de Tablet (${dimensions.width} × ${dimensions.height})`}
        {previewMode === 'mobile' && `Vista Móvil (${dimensions.width} × ${dimensions.height})`}
      </div>
    </div>
  );
};

export default LivePreview;