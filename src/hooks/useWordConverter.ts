import { useState, useCallback } from 'react';
import mammoth from 'mammoth';
import WordDocumentParser from '../utils/wordParser';
import { ConvertedFile } from '../types';
import { message } from 'antd';

export function useWordConverter() {
  const [loading, setLoading] = useState(false);
  const [wordParser] = useState(() => new WordDocumentParser());

  const convertFile = useCallback(async (file: File): Promise<ConvertedFile | null> => {
    setLoading(true);
    
    try {
      // Parse Word document structure
      const wordStructure = await wordParser.parseDocument(file);
      const tableStructure = wordParser.extractTableStructure(wordStructure.document);
      const tocStructure = wordParser.extractTableOfContents(
        wordStructure.document, 
        wordStructure.numbering
      );
      
      // Generate CSS from Word borders
      const generatedCSS = wordParser.generateCSSFromBorders(tableStructure);
      
      // Convert using mammoth
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      
      if (result.messages && result.messages.length > 0) {
        console.warn('Mammoth warnings:', result.messages);
      }
      
      const convertedFile: ConvertedFile = {
        id: Date.now().toString(),
        name: file.name,
        size: file.size,
        htmlContent: result.value,
        customCSS: generatedCSS || '',
        tableOfContents: tocStructure,
        rawXmlData: wordStructure.rawXml,
        convertedAt: new Date(),
        status: 'completed'
      };
      
      message.success('Chuyển đổi thành công!');
      return convertedFile;
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error';
      message.error(`Lỗi khi chuyển đổi file: ${errorMsg}`);
      console.error('Conversion error:', error);
      return null;
    } finally {
      setLoading(false);
    }
  }, [wordParser]);

  const convertMultipleFiles = useCallback(async (files: File[]): Promise<ConvertedFile[]> => {
    const results: ConvertedFile[] = [];
    
    for (const file of files) {
      const result = await convertFile(file);
      if (result) {
        results.push(result);
      }
    }
    
    return results;
  }, [convertFile]);

  return {
    loading,
    convertFile,
    convertMultipleFiles
  };
}