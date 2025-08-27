// Simple NLP utilities for browser environment
// Fallback implementation without native Node.js dependencies

export class SimpleTokenizer {
  tokenize(text: string): string[] {
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(token => token.length > 0);
  }
}

export class SimpleSentimentAnalyzer {
  private positiveWords = [
    'good', 'great', 'excellent', 'amazing', 'wonderful', 'fantastic', 'positive',
    'success', 'successful', 'achieve', 'accomplished', 'effective', 'efficient',
    'beneficial', 'advantage', 'improve', 'better', 'best', 'perfect', 'outstanding'
  ];

  private negativeWords = [
    'bad', 'terrible', 'awful', 'horrible', 'negative', 'fail', 'failure',
    'problem', 'issue', 'difficult', 'challenge', 'worse', 'worst', 'disappointing',
    'inadequate', 'insufficient', 'poor', 'weak', 'flawed', 'error'
  ];

  getSentiment(tokens: string[]): number {
    let score = 0;
    tokens.forEach(token => {
      if (this.positiveWords.includes(token)) {
        score += 0.1;
      } else if (this.negativeWords.includes(token)) {
        score -= 0.1;
      }
    });
    return score;
  }
}

export const stopwords = [
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from',
  'has', 'he', 'in', 'is', 'it', 'its', 'of', 'on', 'that', 'the',
  'to', 'was', 'will', 'with', 'can', 'could', 'would', 'should',
  'have', 'had', 'this', 'these', 'they', 'them', 'their', 'there',
  'where', 'when', 'who', 'what', 'why', 'how', 'we', 'us', 'our',
  'but', 'or', 'not', 'no', 'yes', 'if', 'then', 'than', 'so',
  'up', 'down', 'out', 'off', 'over', 'under', 'again', 'once',
  'here', 'now', 'all', 'any', 'both', 'each', 'few', 'more',
  'most', 'other', 'some', 'such', 'only', 'own', 'same', 'so',
  'than', 'too', 'very', 'just', 'now', 'also', 'into', 'about',
  'after', 'before', 'during', 'through', 'between', 'above', 'below'
];

export class SimpleStemmer {
  static stem(word: string): string {
    // Very simple stemming - remove common endings
    word = word.toLowerCase();
    
    // Remove 's' at the end
    if (word.endsWith('s') && word.length > 3) {
      word = word.slice(0, -1);
    }
    
    // Remove 'ing' ending
    if (word.endsWith('ing') && word.length > 5) {
      word = word.slice(0, -3);
    }
    
    // Remove 'ed' ending
    if (word.endsWith('ed') && word.length > 4) {
      word = word.slice(0, -2);
    }
    
    // Remove 'er' ending
    if (word.endsWith('er') && word.length > 4) {
      word = word.slice(0, -2);
    }
    
    // Remove 'ly' ending
    if (word.endsWith('ly') && word.length > 4) {
      word = word.slice(0, -2);
    }
    
    return word;
  }
}

// Simple entity extraction using regex patterns
export class SimpleEntityExtractor {
  extractPeople(text: string): string[] {
    // Simple pattern to find capitalized names (very basic)
    const namePattern = /\b[A-Z][a-z]+\s+[A-Z][a-z]+\b/g;
    const matches = text.match(namePattern) || [];
    return Array.from(new Set(matches)).slice(0, 10);
  }

  extractPlaces(text: string): string[] {
    // Simple pattern for place names (capitalized words that might be places)
    const placeKeywords = ['city', 'town', 'country', 'state', 'province', 'county', 'district'];
    const places: string[] = [];
    
    placeKeywords.forEach(keyword => {
      const pattern = new RegExp(`\\b[A-Z][a-z]+\\s+${keyword}\\b`, 'gi');
      const matches = text.match(pattern) || [];
      places.push(...matches);
    });
    
    return Array.from(new Set(places)).slice(0, 10);
  }

  extractOrganizations(text: string): string[] {
    // Simple pattern for organizations
    const orgKeywords = ['company', 'corporation', 'corp', 'inc', 'ltd', 'llc', 'organization', 'org'];
    const orgs: string[] = [];
    
    orgKeywords.forEach(keyword => {
      const pattern = new RegExp(`\\b[A-Z][A-Za-z\\s]+\\s+${keyword}\\b`, 'gi');
      const matches = text.match(pattern) || [];
      orgs.push(...matches);
    });
    
    return Array.from(new Set(orgs)).slice(0, 10);
  }

  extractDates(text: string): string[] {
    // Simple date patterns
    const datePatterns = [
      /\b\d{1,2}\/\d{1,2}\/\d{4}\b/g, // MM/DD/YYYY
      /\b\d{1,2}-\d{1,2}-\d{4}\b/g,   // MM-DD-YYYY
      /\b\d{4}-\d{1,2}-\d{1,2}\b/g,   // YYYY-MM-DD
      /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}\b/gi
    ];
    
    const dates: string[] = [];
    datePatterns.forEach(pattern => {
      const matches = text.match(pattern) || [];
      dates.push(...matches);
    });
    
    return Array.from(new Set(dates)).slice(0, 10);
  }

  extractNumbers(text: string): string[] {
    // Extract numbers and percentages
    const numberPatterns = [
      /\b\d+%\b/g,           // Percentages
      /\$\d+(?:,\d{3})*(?:\.\d{2})?\b/g, // Money
      /\b\d+(?:,\d{3})*(?:\.\d+)?\b/g     // Regular numbers
    ];
    
    const numbers: string[] = [];
    numberPatterns.forEach(pattern => {
      const matches = text.match(pattern) || [];
      numbers.push(...matches);
    });
    
    return Array.from(new Set(numbers)).slice(0, 20);
  }
}

// Simple noun phrase extraction
export function extractNounPhrases(text: string): string[] {
  // Simple pattern to find noun phrases (adjective + noun, noun + noun, etc.)
  const patterns = [
    /\b[A-Z][a-z]+\s+[a-z]+(?:tion|sion|ment|ness|ity|ing)\b/g, // Capitalized word + noun-like ending
    /\b(?:the\s+)?[a-z]+\s+[a-z]+(?:s|es|ies)\b/gi, // Article + adjective + plural noun
    /\b[A-Z][A-Za-z\s]{2,20}(?:system|process|method|approach|strategy|solution|framework)\b/gi // Technical terms
  ];
  
  const phrases: string[] = [];
  patterns.forEach(pattern => {
    const matches = text.match(pattern) || [];
    phrases.push(...matches.map(m => m.trim()));
  });
  
  return Array.from(new Set(phrases)).slice(0, 20);
}