import ContentAnalyzer from '../contentAnalyzer';

describe('ContentAnalyzer', () => {
  let analyzer: ContentAnalyzer;

  beforeEach(() => {
    analyzer = new ContentAnalyzer();
  });

  describe('analyzeContent', () => {
    it('analyzes basic HTML content correctly', () => {
      const htmlContent = `
        <h1>Test Title</h1>
        <p>This is a test paragraph with some good content to analyze. It contains multiple sentences.</p>
        <p>Another paragraph with more text for testing purposes.</p>
      `;
      const toc = [
        { id: 'h1', text: 'Test Title', level: 1, index: 0 }
      ];

      const result = analyzer.analyzeContent(htmlContent, toc);

      expect(result).toHaveProperty('statistics');
      expect(result).toHaveProperty('mainPoints');
      expect(result).toHaveProperty('keyTopics');
      expect(result).toHaveProperty('keywords');
      expect(result).toHaveProperty('sentiment');
      expect(result).toHaveProperty('entities');

      // Check statistics
      expect(result.statistics.wordCount).toBeGreaterThan(0);
      expect(result.statistics.readingTime).toBeGreaterThan(0);
      expect(result.statistics.sentenceCount).toBeGreaterThan(0);

      // Check sentiment
      expect(['positive', 'negative', 'neutral']).toContain(result.sentiment.label);
      expect(typeof result.sentiment.score).toBe('number');

      // Check arrays are populated
      expect(Array.isArray(result.mainPoints)).toBe(true);
      expect(Array.isArray(result.keyTopics)).toBe(true);
      expect(Array.isArray(result.keywords)).toBe(true);
    });

    it('handles empty content gracefully', () => {
      const result = analyzer.analyzeContent('', []);

      expect(result.statistics.wordCount).toBe(0);
      expect(result.mainPoints).toHaveLength(0);
      expect(result.keyTopics).toHaveLength(0);
    });

    it('extracts entities from text', () => {
      const htmlContent = `
        <p>John Smith works at Microsoft Corporation in Seattle. The meeting is on January 15, 2024 at 3:30 PM.</p>
        <p>The project budget is $50,000 and we expect 85% completion rate.</p>
      `;
      
      const result = analyzer.analyzeContent(htmlContent, []);

      expect(result.entities).toHaveProperty('people');
      expect(result.entities).toHaveProperty('places');
      expect(result.entities).toHaveProperty('organizations');
      expect(result.entities).toHaveProperty('dates');
      expect(result.entities).toHaveProperty('numbers');
    });
  });

  describe('generateMindMap', () => {
    it('generates mind map data structure', () => {
      const htmlContent = '<h1>Main Topic</h1><p>Content about the main topic.</p>';
      const toc = [{ id: 'h1', text: 'Main Topic', level: 1, index: 0 }];
      const summary = analyzer.analyzeContent(htmlContent, toc);
      
      const mindMap = analyzer.generateMindMap(htmlContent, toc, summary);

      expect(mindMap).toHaveProperty('nodes');
      expect(mindMap).toHaveProperty('links');
      expect(Array.isArray(mindMap.nodes)).toBe(true);
      expect(Array.isArray(mindMap.links)).toBe(true);

      // Should have at least root node
      expect(mindMap.nodes.length).toBeGreaterThanOrEqual(1);
      
      // Check root node exists
      const rootNode = mindMap.nodes.find(node => node.id === 'root');
      expect(rootNode).toBeDefined();
      expect(rootNode?.name).toBe('Document');
    });

    it('creates nodes for headings', () => {
      const toc = [
        { id: 'h1', text: 'Chapter 1', level: 1, index: 0 },
        { id: 'h2', text: 'Section 1.1', level: 2, index: 1 }
      ];
      const summary = analyzer.analyzeContent('<h1>Chapter 1</h1><h2>Section 1.1</h2>', toc);
      
      const mindMap = analyzer.generateMindMap('<h1>Chapter 1</h1><h2>Section 1.1</h2>', toc, summary);

      // Should have root + 2 heading nodes
      const headingNodes = mindMap.nodes.filter(node => node.type === 'heading');
      expect(headingNodes).toHaveLength(2);
      
      const chapterNode = headingNodes.find(node => node.name === 'Chapter 1');
      expect(chapterNode).toBeDefined();
    });

    it('creates links between nodes', () => {
      const toc = [{ id: 'h1', text: 'Main Topic', level: 1, index: 0 }];
      const summary = analyzer.analyzeContent('<h1>Main Topic</h1>', toc);
      
      const mindMap = analyzer.generateMindMap('<h1>Main Topic</h1>', toc, summary);

      expect(mindMap.links.length).toBeGreaterThan(0);
      
      // Check links have required properties
      mindMap.links.forEach(link => {
        expect(link).toHaveProperty('source');
        expect(link).toHaveProperty('target');
        expect(link).toHaveProperty('value');
      });
    });
  });
});