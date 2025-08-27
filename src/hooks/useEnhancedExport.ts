import { useCallback } from 'react';
import { ConvertedFile } from '../types';
import ContentAnalyzer from '../utils/contentAnalyzer';
import { message } from 'antd';

export function useEnhancedExport() {
  const exportSummaryReport = useCallback(async (file: ConvertedFile, format: 'txt' | 'json' | 'html' = 'txt') => {
    try {
      const analyzer = new ContentAnalyzer();
      const summary = analyzer.analyzeContent(file.htmlContent, file.tableOfContents);
      
      let content = '';
      let mimeType = 'text/plain';
      let extension = 'txt';

      switch (format) {
        case 'json':
          content = JSON.stringify(summary, null, 2);
          mimeType = 'application/json';
          extension = 'json';
          break;
        
        case 'html':
          content = generateSummaryHTML(summary, file.name);
          mimeType = 'text/html';
          extension = 'html';
          break;
        
        default:
          content = generateSummaryText(summary, file.name);
          break;
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.[^/.]+$/, '')}_summary.${extension}`;
      a.click();
      URL.revokeObjectURL(url);
      
      message.success(`Summary exported as ${format.toUpperCase()}!`);
    } catch (error) {
      console.error('Error exporting summary:', error);
      message.error('Failed to export summary');
    }
  }, []);

  const exportMindMapData = useCallback(async (file: ConvertedFile, format: 'json' | 'csv' | 'graphml' = 'json') => {
    try {
      const analyzer = new ContentAnalyzer();
      const summary = analyzer.analyzeContent(file.htmlContent, file.tableOfContents);
      const mindMapData = analyzer.generateMindMap(file.htmlContent, file.tableOfContents, summary);
      
      let content = '';
      let mimeType = 'application/json';
      let extension = 'json';

      switch (format) {
        case 'csv':
          content = generateMindMapCSV(mindMapData);
          mimeType = 'text/csv';
          extension = 'csv';
          break;
        
        case 'graphml':
          content = generateGraphML(mindMapData);
          mimeType = 'application/xml';
          extension = 'graphml';
          break;
        
        default:
          content = JSON.stringify(mindMapData, null, 2);
          break;
      }

      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.[^/.]+$/, '')}_mindmap.${extension}`;
      a.click();
      URL.revokeObjectURL(url);
      
      message.success(`Mind map exported as ${format.toUpperCase()}!`);
    } catch (error) {
      console.error('Error exporting mind map:', error);
      message.error('Failed to export mind map');
    }
  }, []);

  const exportCombinedReport = useCallback(async (file: ConvertedFile) => {
    try {
      const analyzer = new ContentAnalyzer();
      const summary = analyzer.analyzeContent(file.htmlContent, file.tableOfContents);
      const mindMapData = analyzer.generateMindMap(file.htmlContent, file.tableOfContents, summary);
      
      const combinedReport = {
        metadata: {
          fileName: file.name,
          convertedAt: file.convertedAt,
          fileSize: file.size,
          exportedAt: new Date().toISOString()
        },
        contentSummary: summary,
        mindMapData: mindMapData,
        rawData: {
          htmlContent: file.htmlContent,
          tableOfContents: file.tableOfContents,
          customCSS: file.customCSS
        }
      };

      const blob = new Blob([JSON.stringify(combinedReport, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file.name.replace(/\.[^/.]+$/, '')}_complete_analysis.json`;
      a.click();
      URL.revokeObjectURL(url);
      
      message.success('Complete analysis exported!');
    } catch (error) {
      console.error('Error exporting combined report:', error);
      message.error('Failed to export complete analysis');
    }
  }, []);

  return {
    exportSummaryReport,
    exportMindMapData,
    exportCombinedReport
  };
}

// Helper functions
function generateSummaryText(summary: any, fileName: string): string {
  return `
# Content Summary - ${fileName}
Generated: ${new Date().toLocaleString()}

## Document Statistics
- Word Count: ${summary.statistics.wordCount}
- Paragraph Count: ${summary.statistics.paragraphCount}
- Sentence Count: ${summary.statistics.sentenceCount}
- Reading Time: ${summary.statistics.readingTime} minutes
- Reading Level: ${summary.statistics.readingLevel}
- Sentiment: ${summary.sentiment.label} (Score: ${summary.sentiment.score})

## Main Points
${summary.mainPoints.map((point: string, index: number) => `${index + 1}. ${point}`).join('\n')}

## Key Topics
${summary.keyTopics.map((topic: string) => `- ${topic}`).join('\n')}

## Top Keywords
${summary.keywords.slice(0, 15).map((kw: any) => `- ${kw.word} (${kw.frequency} occurrences, ${(kw.importance * 100).toFixed(1)}% importance)`).join('\n')}

## Named Entities
### People
${summary.entities.people.length > 0 ? summary.entities.people.join(', ') : 'None found'}

### Places
${summary.entities.places.length > 0 ? summary.entities.places.join(', ') : 'None found'}

### Organizations
${summary.entities.organizations.length > 0 ? summary.entities.organizations.join(', ') : 'None found'}

### Dates
${summary.entities.dates.length > 0 ? summary.entities.dates.join(', ') : 'None found'}

## Document Structure
${summary.structure.headings.map((heading: any) => `${'  '.repeat(heading.level - 1)}H${heading.level}: ${heading.text}`).join('\n')}

---
Generated by Word to HTML Converter with AI Analysis
`;
}

function generateSummaryHTML(summary: any, fileName: string): string {
  return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Content Summary - ${fileName}</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }
        h1, h2, h3 { color: #1890ff; }
        .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin: 20px 0; }
        .stat-card { background: #f6f8fa; padding: 15px; border-radius: 8px; }
        .keyword { background: #e6f7ff; padding: 2px 8px; margin: 2px; border-radius: 4px; display: inline-block; }
        .entity { background: #f6ffed; padding: 2px 8px; margin: 2px; border-radius: 4px; display: inline-block; }
        .main-point { background: #fff1f0; padding: 10px; margin: 5px 0; border-left: 4px solid #ff7875; }
        ul { padding-left: 20px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #d9d9d9; color: #666; font-size: 12px; }
    </style>
</head>
<body>
    <h1>📋 Content Summary - ${fileName}</h1>
    <p><em>Generated: ${new Date().toLocaleString()}</em></p>

    <h2>📊 Document Statistics</h2>
    <div class="stats">
        <div class="stat-card">
            <h4>📄 Word Count</h4>
            <div style="font-size: 24px; color: #1890ff;">${summary.statistics.wordCount}</div>
        </div>
        <div class="stat-card">
            <h4>⏱️ Reading Time</h4>
            <div style="font-size: 24px; color: #52c41a;">${summary.statistics.readingTime} min</div>
        </div>
        <div class="stat-card">
            <h4>📚 Reading Level</h4>
            <div style="font-size: 18px; color: #faad14;">${summary.statistics.readingLevel}</div>
        </div>
        <div class="stat-card">
            <h4>😊 Sentiment</h4>
            <div style="font-size: 18px; color: ${summary.sentiment.label === 'positive' ? '#52c41a' : summary.sentiment.label === 'negative' ? '#f5222d' : '#faad14'};">${summary.sentiment.label} (${summary.sentiment.score})</div>
        </div>
    </div>

    <h2>🎯 Main Points</h2>
    ${summary.mainPoints.map((point: string, index: number) => `<div class="main-point"><strong>${index + 1}.</strong> ${point}</div>`).join('')}

    <h2>🏷️ Key Topics</h2>
    <div>
        ${summary.keyTopics.map((topic: string) => `<span class="keyword">${topic}</span>`).join('')}
    </div>

    <h2>🔑 Top Keywords</h2>
    <div>
        ${summary.keywords.slice(0, 20).map((kw: any) => `<span class="keyword">${kw.word} (${kw.frequency})</span>`).join('')}
    </div>

    <h2>👥 Named Entities</h2>
    <h3>People</h3>
    <div>${summary.entities.people.length > 0 ? summary.entities.people.map((p: string) => `<span class="entity">${p}</span>`).join('') : 'None found'}</div>
    
    <h3>Places</h3>
    <div>${summary.entities.places.length > 0 ? summary.entities.places.map((p: string) => `<span class="entity">${p}</span>`).join('') : 'None found'}</div>
    
    <h3>Organizations</h3>
    <div>${summary.entities.organizations.length > 0 ? summary.entities.organizations.map((o: string) => `<span class="entity">${o}</span>`).join('') : 'None found'}</div>

    <h2>📖 Document Structure</h2>
    <ul>
        ${summary.structure.headings.map((heading: any) => `<li style="margin-left: ${(heading.level - 1) * 20}px;"><strong>H${heading.level}:</strong> ${heading.text}</li>`).join('')}
    </ul>

    <div class="footer">
        Generated by Word to HTML Converter with AI Analysis
    </div>
</body>
</html>
`;
}

function generateMindMapCSV(mindMapData: any): string {
  let csv = 'Type,ID,Name,Value,Color,Connections\n';
  
  mindMapData.nodes.forEach((node: any) => {
    const connections = mindMapData.links
      .filter((link: any) => link.source === node.id || link.target === node.id)
      .length;
    
    csv += `node,"${node.id}","${node.name}",${node.val},"${node.color}",${connections}\n`;
  });
  
  csv += '\nType,Source,Target,Value\n';
  mindMapData.links.forEach((link: any) => {
    csv += `link,"${link.source}","${link.target}",${link.value}\n`;
  });
  
  return csv;
}

function generateGraphML(mindMapData: any): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<graphml xmlns="http://graphml.graphdrawing.org/xmlns"  
    xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
    xsi:schemaLocation="http://graphml.graphdrawing.org/xmlns
    http://graphml.graphdrawing.org/xmlns/1.0/graphml.xsd">
  <key id="name" for="node" attr.name="name" attr.type="string"/>
  <key id="type" for="node" attr.name="type" attr.type="string"/>
  <key id="value" for="node" attr.name="value" attr.type="double"/>
  <key id="color" for="node" attr.name="color" attr.type="string"/>
  <key id="weight" for="edge" attr.name="weight" attr.type="double"/>
  <graph id="WordMindMap" edgedefault="undirected">
    ${mindMapData.nodes.map((node: any) => `
    <node id="${node.id}">
      <data key="name">${node.name}</data>
      <data key="type">${node.type}</data>
      <data key="value">${node.val}</data>
      <data key="color">${node.color}</data>
    </node>`).join('')}
    ${mindMapData.links.map((link: any, index: number) => `
    <edge id="e${index}" source="${link.source}" target="${link.target}">
      <data key="weight">${link.value}</data>
    </edge>`).join('')}
  </graph>
</graphml>`;
}