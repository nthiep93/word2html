import { 
  SimpleTokenizer, 
  SimpleSentimentAnalyzer, 
  SimpleStemmer, 
  SimpleEntityExtractor, 
  stopwords,
  extractNounPhrases
} from './simpleNLP';

// Try to import compromise, fallback to null if not available
let nlp: any = null;
try {
  const compromise = require('compromise');
  nlp = compromise;
} catch (error) {
  // Compromise not available, will use fallback methods
  console.log('Compromise not available, using fallback NLP methods');
}

export interface ContentSummary {
  mainPoints: string[];
  keyTopics: string[];
  statistics: {
    wordCount: number;
    paragraphCount: number;
    sentenceCount: number;
    readingTime: number; // minutes
    readingLevel: string;
  };
  structure: {
    headings: Array<{
      level: number;
      text: string;
      summary: string;
    }>;
    sections: Array<{
      title: string;
      content: string;
      summary: string;
      keyPoints: string[];
    }>;
  };
  entities: {
    people: string[];
    places: string[];
    organizations: string[];
    dates: string[];
    numbers: string[];
  };
  sentiment: {
    score: number;
    label: 'positive' | 'negative' | 'neutral';
    confidence: number;
  };
  keywords: Array<{
    word: string;
    frequency: number;
    importance: number;
  }>;
}

export interface MindMapNode {
  id: string;
  name: string;
  type: 'root' | 'heading' | 'section' | 'concept' | 'keyword';
  level: number;
  children?: MindMapNode[];
  metadata?: {
    wordCount?: number;
    importance?: number;
    sentiment?: number;
    color?: string;
    size?: number;
  };
}

export interface MindMapData {
  nodes: Array<{
    id: string;
    name: string;
    val: number;
    color: string;
    type: string;
  }>;
  links: Array<{
    source: string;
    target: string;
    value: number;
  }>;
}

class ContentAnalyzer {
  private tokenizer: SimpleTokenizer;
  private sentimentAnalyzer: SimpleSentimentAnalyzer;
  private entityExtractor: SimpleEntityExtractor;

  constructor() {
    this.tokenizer = new SimpleTokenizer();
    this.sentimentAnalyzer = new SimpleSentimentAnalyzer();
    this.entityExtractor = new SimpleEntityExtractor();
  }

  // Main analysis function
  analyzeContent(htmlContent: string, tableOfContents: any[]): ContentSummary {
    // Extract plain text from HTML
    const plainText = this.extractTextFromHTML(htmlContent);
    
    // Basic statistics
    const statistics = this.calculateStatistics(plainText);
    
    // Extract entities using compromise NLP
    const entities = this.extractEntities(plainText);
    
    // Calculate sentiment
    const sentiment = this.analyzeSentiment(plainText);
    
    // Extract keywords
    const keywords = this.extractKeywords(plainText);
    
    // Analyze structure using TOC
    const structure = this.analyzeStructure(htmlContent, tableOfContents);
    
    // Generate main points
    const mainPoints = this.extractMainPoints(plainText, structure);
    
    // Extract key topics
    const keyTopics = this.extractKeyTopics(plainText, keywords);

    return {
      mainPoints,
      keyTopics,
      statistics,
      structure,
      entities,
      sentiment,
      keywords
    };
  }

  // Generate mind map structure
  generateMindMap(htmlContent: string, tableOfContents: any[], summary: ContentSummary): MindMapData {
    const nodes: any[] = [];
    const links: any[] = [];

    // Root node
    const rootId = 'root';
    nodes.push({
      id: rootId,
      name: 'Document',
      val: 20,
      color: '#1890ff',
      type: 'root'
    });

    // Add main sections from TOC
    tableOfContents.forEach((heading, index) => {
      const headingId = `heading-${index}`;
      nodes.push({
        id: headingId,
        name: heading.displayText || heading.text,
        val: Math.max(15 - heading.level * 2, 5),
        color: this.getColorByLevel(heading.level),
        type: 'heading'
      });

      // Link to root or parent
      const parentId = heading.level === 1 ? rootId : this.findParentHeading(tableOfContents, index);
      links.push({
        source: parentId,
        target: headingId,
        value: Math.max(10 - heading.level, 1)
      });
    });

    // Add key concepts
    summary.keyTopics.slice(0, 10).forEach((topic, index) => {
      const topicId = `topic-${index}`;
      nodes.push({
        id: topicId,
        name: topic,
        val: 8,
        color: '#52c41a',
        type: 'concept'
      });

      // Link to most relevant heading or root
      const targetId = this.findMostRelevantHeading(topic, tableOfContents) || rootId;
      links.push({
        source: targetId,
        target: topicId,
        value: 3
      });
    });

    // Add important keywords
    summary.keywords.slice(0, 15).forEach((keyword, index) => {
      if (keyword.importance > 0.6) {
        const keywordId = `keyword-${index}`;
        nodes.push({
          id: keywordId,
          name: keyword.word,
          val: Math.min(keyword.frequency * 2, 10),
          color: '#faad14',
          type: 'keyword'
        });

        // Link to most relevant concept or heading
        const targetId = this.findMostRelevantNode(keyword.word, nodes, summary.keyTopics) || rootId;
        links.push({
          source: targetId,
          target: keywordId,
          value: Math.min(keyword.importance * 5, 5)
        });
      }
    });

    return { nodes, links };
  }

  // Extract plain text from HTML
  private extractTextFromHTML(html: string): string {
    // Remove HTML tags and decode entities
    return html
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Calculate text statistics
  private calculateStatistics(text: string) {
    const words = this.tokenizer.tokenize(text) || [];
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    // Estimate reading time (average 200 words per minute)
    const readingTime = Math.ceil(words.length / 200);
    
    // Calculate reading level (simplified Flesch formula)
    const avgWordsPerSentence = words.length / sentences.length;
    const avgSyllablesPerWord = this.estimateAvgSyllables(words);
    const fleschScore = 206.835 - (1.015 * avgWordsPerSentence) - (84.6 * avgSyllablesPerWord);
    
    let readingLevel = 'Unknown';
    if (fleschScore >= 90) readingLevel = 'Very Easy';
    else if (fleschScore >= 80) readingLevel = 'Easy';
    else if (fleschScore >= 70) readingLevel = 'Fairly Easy';
    else if (fleschScore >= 60) readingLevel = 'Standard';
    else if (fleschScore >= 50) readingLevel = 'Fairly Difficult';
    else if (fleschScore >= 30) readingLevel = 'Difficult';
    else readingLevel = 'Very Difficult';

    return {
      wordCount: words.length,
      paragraphCount: paragraphs.length,
      sentenceCount: sentences.length,
      readingTime,
      readingLevel
    };
  }

  // Extract named entities using simple patterns
  private extractEntities(text: string) {
    if (nlp) {
      try {
        // Try compromise if available
        const doc = nlp(text);
        return {
          people: doc.people().out('array').slice(0, 10),
          places: doc.places().out('array').slice(0, 10), 
          organizations: doc.organizations().out('array').slice(0, 10),
          dates: doc.dates().out('array').slice(0, 10),
          numbers: doc.values().out('array').slice(0, 20)
        };
      } catch (error) {
        console.log('Compromise failed, using simple extraction');
      }
    }
    
    // Fallback to simple entity extraction
    return {
      people: this.entityExtractor.extractPeople(text),
      places: this.entityExtractor.extractPlaces(text),
      organizations: this.entityExtractor.extractOrganizations(text),
      dates: this.entityExtractor.extractDates(text),
      numbers: this.entityExtractor.extractNumbers(text)
    };
  }

  // Analyze sentiment
  private analyzeSentiment(text: string): { score: number; label: 'positive' | 'negative' | 'neutral'; confidence: number } {
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    const score = this.sentimentAnalyzer.getSentiment(tokens);
    
    let label: 'positive' | 'negative' | 'neutral' = 'neutral';
    if (score > 0.1) label = 'positive';
    else if (score < -0.1) label = 'negative';
    
    return {
      score: Number(score.toFixed(3)),
      label,
      confidence: Math.abs(score)
    };
  }

  // Extract keywords using TF-IDF
  private extractKeywords(text: string) {
    const tokens = this.tokenizer.tokenize(text.toLowerCase());
    
    // Remove stop words
    const filteredTokens = tokens.filter(token => 
      !stopwords.includes(token) && 
      token.length > 2 && 
      /^[a-zA-Z]+$/.test(token)
    );
    
    // Calculate frequency
    const frequency: { [key: string]: number } = {};
    filteredTokens.forEach(token => {
      frequency[token] = (frequency[token] || 0) + 1;
    });
    
    // Calculate TF-IDF (simplified)
    const totalTokens = filteredTokens.length;
    const keywords = Object.entries(frequency)
      .map(([word, freq]) => ({
        word,
        frequency: freq,
        importance: (freq / totalTokens) * Math.log(totalTokens / freq)
      }))
      .sort((a, b) => b.importance - a.importance)
      .slice(0, 50);
    
    return keywords;
  }

  // Analyze document structure
  private analyzeStructure(htmlContent: string, tableOfContents: any[]) {
    const headings = tableOfContents.map(heading => ({
      level: heading.level,
      text: heading.text,
      summary: this.generateHeadingSummary(heading.text)
    }));

    const sections = this.extractSections(htmlContent, tableOfContents);

    return { headings, sections };
  }

  // Extract main points from text
  private extractMainPoints(text: string, structure: any): string[] {
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 20);
    
    // Score sentences based on various factors
    const scoredSentences = sentences.map(sentence => {
      let score = 0;
      
      // Position score (first and last sentences often important)
      const position = sentences.indexOf(sentence);
      if (position < sentences.length * 0.2 || position > sentences.length * 0.8) {
        score += 0.3;
      }
      
      // Length score (moderate length sentences often more informative)
      const words = sentence.split(' ').length;
      if (words >= 10 && words <= 25) {
        score += 0.2;
      }
      
      // Keyword presence score
      structure.headings.forEach((heading: any) => {
        const headingWords = heading.text.toLowerCase().split(' ');
        headingWords.forEach((word: string) => {
          if (sentence.toLowerCase().includes(word)) {
            score += 0.1;
          }
        });
      });
      
      return { sentence: sentence.trim(), score };
    });

    // Return top scoring sentences
    return scoredSentences
      .sort((a, b) => b.score - a.score)
      .slice(0, 5)
      .map(item => item.sentence);
  }

  // Extract key topics
  private extractKeyTopics(text: string, keywords: any[]): string[] {
    if (nlp) {
      try {
        const doc = nlp(text);
        
        // Get noun phrases as potential topics
        const nounPhrases = doc.match('#Noun+').out('array').slice(0, 20);
        
        // Combine with top keywords
        const topKeywords = keywords.slice(0, 10).map(k => k.word);
        
        // Merge and deduplicate
        const combined = [...nounPhrases, ...topKeywords];
        const uniqueTopics = Array.from(new Set(combined));
        const topics = uniqueTopics
          .filter(topic => topic.length > 2)
          .slice(0, 15);

        return topics;
      } catch (error) {
        console.log('Compromise failed for topic extraction');
      }
    }
    
    // Fallback: use simple noun phrase extraction
    const nounPhrases = extractNounPhrases(text);
    const topKeywords = keywords.slice(0, 10).map(k => k.word);
    
    const combined = [...nounPhrases, ...topKeywords];
    const uniqueTopics = Array.from(new Set(combined));
    const topics = uniqueTopics
      .filter(topic => topic.length > 2)
      .slice(0, 15);

    return topics;
  }

  // Helper methods
  private estimateAvgSyllables(words: string[]): number {
    const totalSyllables = words.reduce((sum, word) => {
      return sum + this.countSyllables(word);
    }, 0);
    return totalSyllables / words.length || 1;
  }

  private countSyllables(word: string): number {
    word = word.toLowerCase();
    if (word.length <= 3) return 1;
    word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const matches = word.match(/[aeiouy]{1,2}/g);
    return matches ? matches.length : 1;
  }

  private generateHeadingSummary(heading: string): string {
    // Simple summary generation for headings
    const words = heading.split(' ');
    if (words.length <= 5) return heading;
    return words.slice(0, 5).join(' ') + '...';
  }

  private extractSections(htmlContent: string, tableOfContents: any[]) {
    // This is a simplified implementation
    // In a real scenario, you'd parse the HTML structure more carefully
    return tableOfContents.map((heading, index) => ({
      title: heading.text,
      content: `Section content for ${heading.text}`, // Simplified
      summary: `Summary of ${heading.text}`,
      keyPoints: [`Key point 1 for ${heading.text}`, `Key point 2 for ${heading.text}`]
    }));
  }

  private getColorByLevel(level: number): string {
    const colors = ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'];
    return colors[(level - 1) % colors.length];
  }

  private findParentHeading(toc: any[], currentIndex: number): string {
    const currentLevel = toc[currentIndex].level;
    for (let i = currentIndex - 1; i >= 0; i--) {
      if (toc[i].level < currentLevel) {
        return `heading-${i}`;
      }
    }
    return 'root';
  }

  private findMostRelevantHeading(topic: string, toc: any[]): string | null {
    let bestMatch = null;
    let bestScore = 0;
    
    toc.forEach((heading, index) => {
      const score = this.calculateSimilarity(topic, heading.text);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = `heading-${index}`;
      }
    });
    
    return bestScore > 0.3 ? bestMatch : null;
  }

  private findMostRelevantNode(keyword: string, nodes: any[], topics: string[]): string | null {
    let bestMatch = null;
    let bestScore = 0;
    
    // Check topics first
    topics.forEach((topic, index) => {
      const score = this.calculateSimilarity(keyword, topic);
      if (score > bestScore) {
        bestScore = score;
        bestMatch = `topic-${index}`;
      }
    });
    
    return bestScore > 0.4 ? bestMatch : null;
  }

  private calculateSimilarity(str1: string, str2: string): number {
    const words1 = str1.toLowerCase().split(' ');
    const words2 = str2.toLowerCase().split(' ');
    
    let matches = 0;
    words1.forEach(word => {
      if (words2.some(w => w.includes(word) || word.includes(w))) {
        matches++;
      }
    });
    
    return matches / Math.max(words1.length, words2.length);
  }
}

export default ContentAnalyzer;