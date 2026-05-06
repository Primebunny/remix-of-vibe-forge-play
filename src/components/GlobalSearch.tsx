import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Search, 
  File, 
  Replace, 
  CaseSensitive, 
  Regex,
  WholeWord,
  Filter
} from 'lucide-react';
import { ProjectFile } from '@/hooks/useProject';

interface SearchResult {
  file: ProjectFile;
  line: number;
  column: number;
  text: string;
  match: string;
  before: string;
  after: string;
}

interface GlobalSearchProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  files: ProjectFile[];
  onOpenFile?: (filePath: string, line?: number) => void;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  open,
  onOpenChange,
  files,
  onOpenFile
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);

  const searchInFiles = (query: string, files: ProjectFile[]) => {
    if (!query.trim()) return [];

    const searchResults: SearchResult[] = [];
    const filesToSearch = selectedFiles.length > 0 
      ? files.filter(f => selectedFiles.includes(f.file_path))
      : files;

    for (const file of filesToSearch) {
      if (!file.content) continue;

      const lines = file.content.split('\n');
      
      lines.forEach((line, lineIndex) => {
        let searchRegex: RegExp;
        
        try {
          if (useRegex) {
            searchRegex = new RegExp(query, caseSensitive ? 'g' : 'gi');
          } else {
            const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const pattern = wholeWord ? `\\b${escapedQuery}\\b` : escapedQuery;
            searchRegex = new RegExp(pattern, caseSensitive ? 'g' : 'gi');
          }

          let match;
          while ((match = searchRegex.exec(line)) !== null) {
            const startIndex = match.index;
            const endIndex = startIndex + match[0].length;
            
            searchResults.push({
              file,
              line: lineIndex + 1,
              column: startIndex + 1,
              text: line,
              match: match[0],
              before: line.substring(0, startIndex),
              after: line.substring(endIndex)
            });

            // Prevent infinite loop for zero-width matches
            if (match[0].length === 0) {
              searchRegex.lastIndex++;
            }
          }
        } catch (error) {
          // Invalid regex, skip this file
          console.warn('Invalid regex pattern:', error);
        }
      });
    }

    return searchResults;
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    
    // Simulate async search
    await new Promise(resolve => setTimeout(resolve, 100));
    
    const searchResults = searchInFiles(searchQuery, files);
    setResults(searchResults);
    setIsSearching(false);
  };

  const handleReplace = () => {
    // This would implement the replace functionality
    console.log('Replace functionality not implemented yet');
  };

  const handleReplaceAll = () => {
    // This would implement the replace all functionality
    console.log('Replace all functionality not implemented yet');
  };

  const toggleFileFilter = (filePath: string) => {
    setSelectedFiles(prev => 
      prev.includes(filePath)
        ? prev.filter(f => f !== filePath)
        : [...prev, filePath]
    );
  };

  useEffect(() => {
    if (searchQuery.trim()) {
      const debounceTimer = setTimeout(handleSearch, 300);
      return () => clearTimeout(debounceTimer);
    } else {
      setResults([]);
    }
  }, [searchQuery, caseSensitive, wholeWord, useRegex, selectedFiles]);

  useEffect(() => {
    if (!open) {
      setSearchQuery('');
      setReplaceQuery('');
      setResults([]);
      setSelectedFiles([]);
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[80vh] p-0">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Global Search & Replace
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="search" className="flex-1">
          <TabsList className="mx-6">
            <TabsTrigger value="search">Search</TabsTrigger>
            <TabsTrigger value="replace">Search & Replace</TabsTrigger>
            <TabsTrigger value="files">Files</TabsTrigger>
          </TabsList>

          <TabsContent value="search" className="p-6 pt-4 space-y-4">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search across all files..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                  autoFocus
                />
              </div>

              <div className="flex items-center gap-2">
                <Button
                  variant={caseSensitive ? "default" : "outline"}
                  size="sm"
                  onClick={() => setCaseSensitive(!caseSensitive)}
                >
                  <CaseSensitive className="h-4 w-4" />
                </Button>
                <Button
                  variant={wholeWord ? "default" : "outline"}
                  size="sm"
                  onClick={() => setWholeWord(!wholeWord)}
                >
                  <WholeWord className="h-4 w-4" />
                </Button>
                <Button
                  variant={useRegex ? "default" : "outline"}
                  size="sm"
                  onClick={() => setUseRegex(!useRegex)}
                >
                  <Regex className="h-4 w-4" />
                </Button>
                <Badge variant="secondary">
                  {results.length} result{results.length !== 1 ? 's' : ''} 
                  {selectedFiles.length > 0 && ` in ${selectedFiles.length} file${selectedFiles.length !== 1 ? 's' : ''}`}
                </Badge>
              </div>
            </div>

            <ScrollArea className="h-96">
              <div className="space-y-2">
                {isSearching && (
                  <div className="text-center py-4 text-muted-foreground">
                    Searching...
                  </div>
                )}
                
                {!isSearching && results.length === 0 && searchQuery && (
                  <div className="text-center py-4 text-muted-foreground">
                    No results found
                  </div>
                )}

                {results.map((result, index) => (
                  <div
                    key={index}
                    className="p-3 border border-border rounded-md hover:bg-accent/50 cursor-pointer transition-colors"
                    onClick={() => onOpenFile?.(result.file.file_path, result.line)}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-sm">{result.file.file_path}</span>
                      <Badge variant="outline" className="text-xs">
                        {result.line}:{result.column}
                      </Badge>
                    </div>
                    <div className="font-mono text-sm text-muted-foreground">
                      {result.before}
                      <span className="bg-yellow-200 dark:bg-yellow-900 px-1 rounded">
                        {result.match}
                      </span>
                      {result.after}
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="replace" className="p-6 pt-4 space-y-4">
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="relative">
                <Replace className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Replace with..."
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              <div className="flex items-center gap-2">
                <Button onClick={handleReplace} size="sm">
                  Replace
                </Button>
                <Button onClick={handleReplaceAll} size="sm" variant="outline">
                  Replace All
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="files" className="p-6 pt-4">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-3">
                <Filter className="h-4 w-4" />
                <span className="text-sm font-medium">Filter files to search:</span>
              </div>
              
              <ScrollArea className="h-64">
                <div className="space-y-1">
                  {files.map(file => (
                    <div
                      key={file.id}
                      className="flex items-center gap-2 p-2 rounded hover:bg-accent/50 cursor-pointer"
                      onClick={() => toggleFileFilter(file.file_path)}
                    >
                      <input
                        type="checkbox"
                        checked={selectedFiles.length === 0 || selectedFiles.includes(file.file_path)}
                        onChange={() => toggleFileFilter(file.file_path)}
                        className="rounded border-border"
                      />
                      <File className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{file.file_path}</span>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};