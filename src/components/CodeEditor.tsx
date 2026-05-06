import React, { useState, useCallback, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Play, Save, FolderOpen, Settings } from 'lucide-react';

interface EditorProps {
  onCodeChange: (code: string, type: 'html' | 'css' | 'js') => void;
  onRun: () => void;
  htmlCode?: string;
  cssCode?: string;
  jsCode?: string;
}

const CodeEditor: React.FC<EditorProps> = ({ 
  onCodeChange, 
  onRun, 
  htmlCode: initialHtml = '', 
  cssCode: initialCss = '', 
  jsCode: initialJs = '' 
}) => {
  // Código por defecto
  const defaultHtml = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Code Vibes App</title>
    <style>
        body {
            font-family: 'Arial', sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            color: white;
        }
        .container {
            max-width: 800px;
            margin: 0 auto;
            text-align: center;
        }
        h1 {
            font-size: 3rem;
            margin-bottom: 1rem;
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .button {
            background: rgba(255,255,255,0.2);
            border: 2px solid rgba(255,255,255,0.3);
            color: white;
            padding: 12px 24px;
            border-radius: 25px;
            cursor: pointer;
            transition: all 0.3s ease;
            margin: 10px;
        }
        .button:hover {
            background: rgba(255,255,255,0.3);
            transform: translateY(-2px);
        }
    </style>
</head>
<body>
    <div class="container">
        <h1>¡Bienvenido a Code Vibes!</h1>
        <p>Edita el código y ve los cambios en tiempo real</p>
        <button class="button" onclick="changeColor()">Cambiar Color</button>
        <button class="button" onclick="addElement()">Agregar Elemento</button>
    </div>

    <script>
        function changeColor() {
            const colors = [
                'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
            ];
            const randomColor = colors[Math.floor(Math.random() * colors.length)];
            document.body.style.background = randomColor;
        }

        function addElement() {
            const container = document.querySelector('.container');
            const newElement = document.createElement('p');
            newElement.textContent = '¡Nuevo elemento agregado! ' + new Date().toLocaleTimeString();
            newElement.style.cssText = 'margin: 10px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 10px;';
            container.appendChild(newElement);
        }
    </script>
</body>
</html>`;

  const defaultCss = `/* Estilos personalizados */
body {
    font-family: 'Arial', sans-serif;
    margin: 0;
    padding: 20px;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    min-height: 100vh;
    color: white;
}

.container {
    max-width: 800px;
    margin: 0 auto;
    text-align: center;
}

h1 {
    font-size: 3rem;
    margin-bottom: 1rem;
    text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
    animation: fadeIn 1s ease-out;
}

@keyframes fadeIn {
    from { opacity: 0; transform: translateY(-20px); }
    to { opacity: 1; transform: translateY(0); }
}

.button {
    background: rgba(255,255,255,0.2);
    border: 2px solid rgba(255,255,255,0.3);
    color: white;
    padding: 12px 24px;
    border-radius: 25px;
    cursor: pointer;
    transition: all 0.3s ease;
    margin: 10px;
}

.button:hover {
    background: rgba(255,255,255,0.3);
    transform: translateY(-2px);
    box-shadow: 0 8px 15px rgba(0,0,0,0.2);
}`;

  const defaultJs = `// JavaScript interactivo
function changeColor() {
    const colors = [
        'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
        'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
        'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)'
    ];
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    document.body.style.background = randomColor;
}

function addElement() {
    const container = document.querySelector('.container');
    const newElement = document.createElement('p');
    newElement.textContent = '¡Nuevo elemento agregado! ' + new Date().toLocaleTimeString();
    newElement.style.cssText = 'margin: 10px; padding: 10px; background: rgba(255,255,255,0.1); border-radius: 10px; animation: slideIn 0.5s ease-out;';
    container.appendChild(newElement);
}

// Agregar animación CSS dinámicamente
const style = document.createElement('style');
style.textContent = \`
    @keyframes slideIn {
        from { opacity: 0; transform: translateX(-20px); }
        to { opacity: 1; transform: translateX(0); }
    }
\`;
document.head.appendChild(style);

// Auto-ejecutar al cargar
document.addEventListener('DOMContentLoaded', function() {
    console.log('Code Vibes - Aplicación cargada correctamente!');
});`;

  const [htmlCode, setHtmlCode] = useState(initialHtml || defaultHtml);
  const [cssCode, setCssCode] = useState(initialCss || defaultCss);
  const [jsCode, setJsCode] = useState(initialJs || defaultJs);

  // Actualizar el código cuando cambien las props
  useEffect(() => {
    if (initialHtml && initialHtml !== htmlCode) {
      setHtmlCode(initialHtml);
    }
  }, [initialHtml]);

  useEffect(() => {
    if (initialCss && initialCss !== cssCode) {
      setCssCode(initialCss);
    }
  }, [initialCss]);

  useEffect(() => {
    if (initialJs && initialJs !== jsCode) {
      setJsCode(initialJs);
    }
  }, [initialJs]);

  const handleCodeChange = useCallback((value: string, type: 'html' | 'css' | 'js') => {
    if (type === 'html') {
      setHtmlCode(value);
    } else if (type === 'css') {
      setCssCode(value);
    } else if (type === 'js') {
      setJsCode(value);
    }
    onCodeChange(value, type);
  }, [onCodeChange]);

  return (
    <div className="h-full flex flex-col bg-editor-background">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 bg-editor-sidebar border-b border-border">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-gradient-primary"></div>
          Code Vibes Editor
        </h2>
        
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm">
            <FolderOpen className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm">
            <Save className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="sm">
            <Settings className="w-4 h-4" />
          </Button>
          <Button onClick={onRun} className="bg-gradient-primary hover:opacity-90">
            <Play className="w-4 h-4 mr-2" />
            Ejecutar
          </Button>
        </div>
      </div>

      {/* Code Tabs */}
      <Tabs defaultValue="html" className="flex-1 flex flex-col">
        <TabsList className="bg-editor-panel border-b border-border rounded-none w-full justify-start">
          <TabsTrigger value="html" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            HTML
          </TabsTrigger>
          <TabsTrigger value="css" className="data-[state=active]:bg-accent data-[state=active]:text-accent-foreground">
            CSS
          </TabsTrigger>
          <TabsTrigger value="js" className="data-[state=active]:bg-warning data-[state=active]:text-background">
            JavaScript
          </TabsTrigger>
        </TabsList>

        <TabsContent value="html" className="flex-1 m-0">
          <textarea
            value={htmlCode}
            onChange={(e) => handleCodeChange(e.target.value, 'html')}
            className="w-full h-full p-4 bg-editor-background text-foreground font-mono text-sm border-none outline-none resize-none"
            placeholder="Escribe tu código HTML aquí..."
            spellCheck={false}
          />
        </TabsContent>

        <TabsContent value="css" className="flex-1 m-0">
          <textarea
            value={cssCode}
            onChange={(e) => handleCodeChange(e.target.value, 'css')}
            className="w-full h-full p-4 bg-editor-background text-foreground font-mono text-sm border-none outline-none resize-none"
            placeholder="Escribe tu código CSS aquí..."
            spellCheck={false}
          />
        </TabsContent>

        <TabsContent value="js" className="flex-1 m-0">
          <textarea
            value={jsCode}
            onChange={(e) => handleCodeChange(e.target.value, 'js')}
            className="w-full h-full p-4 bg-editor-background text-foreground font-mono text-sm border-none outline-none resize-none"
            placeholder="Escribe tu código JavaScript aquí..."
            spellCheck={false}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CodeEditor;