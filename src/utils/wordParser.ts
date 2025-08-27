import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';
import { debounce } from 'lodash';
import { TableInfo, CellInfo, RowInfo, BorderInfo, CellBorders, NumberingInfo, TableOfContentsItem } from '../types';

interface WordStructure {
  document: any;
  styles: any;
  numbering: any;
  zip: JSZip;
  rawXml: {
    document: string;
    styles?: string | null;
    numbering?: string | null;
  };
}

interface NumberingCounters {
  [key: string]: number;
}

class WordDocumentParser {
  private parser: XMLParser;
  private numberingCounters: NumberingCounters = {};

  constructor() {
    this.parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      allowBooleanAttributes: true,
      parseTagValue: false,
      trimValues: true
    });
  }

  async parseDocument(file: File): Promise<WordStructure> {
    try {
      const zip = await JSZip.loadAsync(file);
      
      // Read document.xml - main content
      const documentXml = await zip.file('word/document.xml')?.async('text');
      if (!documentXml) {
        throw new Error('document.xml not found in Word file');
      }
      const documentData = this.parser.parse(documentXml);
      
      // Read styles.xml - style definitions
      let stylesData = null;
      let stylesXml = null;
      const stylesFile = zip.file('word/styles.xml');
      if (stylesFile) {
        stylesXml = await stylesFile.async('text');
        stylesData = this.parser.parse(stylesXml);
      }

      // Read numbering.xml - numbering definitions
      let numberingData = null;
      let numberingXml = null;
      const numberingFile = zip.file('word/numbering.xml');
      if (numberingFile) {
        numberingXml = await numberingFile.async('text');
        numberingData = this.parser.parse(numberingXml);
      }

      return {
        document: documentData,
        styles: stylesData,
        numbering: numberingData,
        zip: zip,
        rawXml: {
          document: documentXml,
          styles: stylesXml,
          numbering: numberingXml
        }
      };
    } catch (error) {
      console.error('Error parsing Word document:', error);
      throw new Error(`Failed to parse Word document: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  extractTableStructure(documentData: any): TableInfo[] {
    const tables: TableInfo[] = [];
    
    const findTables = (obj: any): void => {
      if (typeof obj !== 'object' || obj === null) return;
      
      if (obj['w:tbl']) {
        const table = obj['w:tbl'];
        const tableInfo = this.parseTable(table);
        tables.push(tableInfo);
      }
      
      // Recursively search in children
      for (const key in obj) {
        if (obj[key] && typeof obj[key] === 'object') {
          if (Array.isArray(obj[key])) {
            obj[key].forEach((item: any) => findTables(item));
          } else {
            findTables(obj[key]);
          }
        }
      }
    };

    findTables(documentData);
    return tables;
  }

  private parseTable(table: any): TableInfo {
    const rows: RowInfo[] = [];
    const tableProps = table['w:tblPr'] || {};
    
    // Parse table properties
    const tableBorders = this.parseTableBorders(tableProps['w:tblBorders']);
    
    // Parse rows
    const tableRows = Array.isArray(table['w:tr']) ? table['w:tr'] : [table['w:tr']];
    
    tableRows.forEach((row: any, rowIndex: number) => {
      if (!row) return;
      
      const cells: CellInfo[] = [];
      const rowCells = Array.isArray(row['w:tc']) ? row['w:tc'] : [row['w:tc']];
      
      rowCells.forEach((cell: any, cellIndex: number) => {
        if (!cell) return;
        
        const cellInfo = this.parseCell(cell, rowIndex, cellIndex);
        cells.push(cellInfo);
      });
      
      rows.push({
        index: rowIndex,
        cells: cells,
        properties: row['w:trPr'] || {}
      });
    });

    return {
      rows: rows,
      properties: tableProps,
      borders: tableBorders
    };
  }

  private parseCell(cell: any, rowIndex: number, cellIndex: number): CellInfo {
    const cellProps = cell['w:tcPr'] || {};
    const borders = this.parseCellBorders(cellProps['w:tcBorders']);
    
    // Parse cell content
    let content = '';
    const paragraphs = cell['w:p'];
    if (paragraphs) {
      const pArray = Array.isArray(paragraphs) ? paragraphs : [paragraphs];
      content = pArray.map((p: any) => this.parseParagraph(p)).join('\n');
    }

    return {
      rowIndex,
      cellIndex,
      content: content.trim(),
      borders: borders,
      properties: cellProps,
      isEmpty: !content.trim(),
      hasRowSpan: !!cellProps['w:vMerge'],
      hasColSpan: !!(cellProps['w:hMerge'] || cellProps['w:gridSpan'])
    };
  }

  private parseCellBorders(borderObj: any): CellBorders {
    if (!borderObj) return {};
    
    const borders: CellBorders = {};
    
    // Parse each border: top, left, bottom, right
    (['w:top', 'w:left', 'w:bottom', 'w:right'] as const).forEach(direction => {
      const border = borderObj[direction];
      
      if (border) {
        const borderStyle = border['@_w:val'];
        const borderSize = border['@_w:sz'];
        const borderColor = border['@_w:color'];
        
        // Strict condition to create border
        const hasValidBorder = borderStyle && 
                              borderStyle !== 'nil' && 
                              borderStyle !== 'none' && 
                              borderStyle !== 'auto' &&
                              borderSize && 
                              parseInt(borderSize) > 0 &&
                              borderColor && 
                              borderColor !== 'auto' &&
                              borderColor !== 'ffffff' && 
                              borderColor !== 'FFFFFF';
        
        if (hasValidBorder) {
          const directionName = direction.replace('w:', '') as keyof CellBorders;
          borders[directionName] = {
            style: borderStyle,
            size: borderSize,
            color: borderColor
          };
        }
      }
    });

    return borders;
  }

  private parseTableBorders(borderObj: any): CellBorders {
    if (!borderObj) return {};
    return this.parseCellBorders(borderObj);
  }

  private parseParagraph(paragraph: any): string {
    if (!paragraph) return '';
    
    let text = '';
    const runs = paragraph['w:r'];
    
    if (runs) {
      const runArray = Array.isArray(runs) ? runs : [runs];
      text = runArray.map((run: any) => {
        const textNode = run['w:t'];
        if (typeof textNode === 'string') return textNode;
        if (textNode && textNode['#text']) return textNode['#text'];
        return '';
      }).join('');
    }

    return text;
  }

  // Debounced version of CSS generation for better performance
  generateCSSFromBorders = debounce((tableStructure: TableInfo[]): string => {
    const cellRules: string[] = [];

    tableStructure.forEach((table, tableIndex) => {
      table.rows.forEach((row) => {
        row.cells.forEach((cell) => {
          if (Object.keys(cell.borders).length > 0) {
            const selector = `table:nth-of-type(${tableIndex + 1}) tr:nth-child(${cell.rowIndex + 1}) td:nth-child(${cell.cellIndex + 1})`;
            const borderCSS: string[] = [];

            Object.entries(cell.borders).forEach(([direction, border]) => {
              if (border) {
                const borderWidth = Math.max(1, Math.round(parseInt(border.size) / 8));
                const borderColor = `#${border.color}`;
                borderCSS.push(`border-${direction}: ${borderWidth}px solid ${borderColor}`);
              }
            });

            if (borderCSS.length > 0) {
              const rule = `${selector} { ${borderCSS.join('; ')}; }`;
              cellRules.push(rule);
            }
          }
        });
      });
    });

    return cellRules.join('\n');
  }, 100);

  // Extract Table of Contents with improved performance
  extractTableOfContents(documentData: any, numberingData: any): TableOfContentsItem[] {
    const headings: TableOfContentsItem[] = [];
    let headingCounter = 0;
    
    // Reset numbering counters for each document
    this.numberingCounters = {};
    
    const findHeadings = (obj: any, depth: number = 0): void => {
      if (typeof obj !== 'object' || obj === null) return;
      
      if (obj['w:p']) {
        const paragraphs = Array.isArray(obj['w:p']) ? obj['w:p'] : [obj['w:p']];
        
        paragraphs.forEach((paragraph: any) => {
          const headingInfo = this.analyzeHeading(paragraph, headingCounter, numberingData);
          if (headingInfo) {
            headings.push(headingInfo);
            headingCounter++;
          }
        });
      }
      
      // Recursively search in children with depth limit for performance
      if (depth < 10) {
        for (const key in obj) {
          if (obj[key] && typeof obj[key] === 'object') {
            if (Array.isArray(obj[key])) {
              obj[key].forEach((item: any) => findHeadings(item, depth + 1));
            } else {
              findHeadings(obj[key], depth + 1);
            }
          }
        }
      }
    };

    findHeadings(documentData);
    return headings;
  }

  private analyzeHeading(paragraph: any, index: number, numberingData: any): TableOfContentsItem | null {
    if (!paragraph) return null;
    
    const pPr = paragraph['w:pPr'] || {};
    const style = pPr['w:pStyle'];
    const numPr = pPr['w:numPr'];
    
    // Extract text content
    const text = this.parseParagraph(paragraph);
    if (!text.trim()) return null;
    
    // Analyze numbering to get sequence text
    let numberingText = '';
    let level = 0;
    let isHeading = false;
    
    // Check style name first (highest priority)
    if (style && style['@_w:val']) {
      const styleName = style['@_w:val'].toLowerCase();
      
      // Only accept actual heading styles
      if (styleName.includes('heading')) {
        isHeading = true;
        const match = styleName.match(/heading\s*(\d+)/i);
        if (match) {
          level = parseInt(match[1]);
        } else {
          level = 1;
        }
        
        // If has numbering, get numbering text
        if (numPr) {
          const numberingInfo = this.parseNumbering(numPr, numberingData);
          if (numberingInfo) {
            numberingText = numberingInfo.text;
          }
        }
      }
      // Title styles
      else if (styleName.includes('title') && !styleName.includes('subtitle')) {
        isHeading = true;
        level = 1;
      }
    }
    
    // If no heading style, check formatting more strictly
    if (!isHeading) {
      const runs = paragraph['w:r'];
      if (runs) {
        const runArray = Array.isArray(runs) ? runs : [runs];
        
        let isBold = false;
        let fontSize = 0;
        
        runArray.forEach((run: any) => {
          const rPr = run['w:rPr'];
          if (rPr) {
            if (rPr['w:b']) isBold = true;
            if (rPr['w:sz'] && rPr['w:sz']['@_w:val']) {
              fontSize = Math.max(fontSize, parseInt(rPr['w:sz']['@_w:val']));
            }
          }
        });
        
        // Stricter condition: short text, bold, very large size and no style
        if (text.length < 60 && isBold && fontSize > 28 && !style) {
          isHeading = true;
          level = fontSize > 36 ? 1 : fontSize > 32 ? 2 : 3;
        }
      }
    }
    
    if (isHeading) {
      const headingId = `heading-${index}`;
      const displayText = numberingText ? `${numberingText} ${text.trim()}` : text.trim();
      
      return {
        id: headingId,
        text: text.trim(),
        displayText: displayText,
        numberingText: numberingText,
        level: level,
        index: index,
        style: style ? style['@_w:val'] : null
      };
    }
    
    return null;
  }

  private parseNumbering(numPr: any, numberingData: any): NumberingInfo | null {
    if (!numPr || !numberingData) return null;
    
    const numId = numPr['w:numId'] ? numPr['w:numId']['@_w:val'] : null;
    const ilvl = numPr['w:ilvl'] ? parseInt(numPr['w:ilvl']['@_w:val']) : 0;
    
    if (!numId) return null;
    
    try {
      const numbering = numberingData['w:numbering'];
      if (!numbering) return null;
      
      // Find numbering instance
      let numInstance = null;
      const nums = numbering['w:num'];
      if (nums) {
        const numArray = Array.isArray(nums) ? nums : [nums];
        numInstance = numArray.find((num: any) => num['@_w:numId'] === numId);
      }
      
      if (!numInstance) return null;
      
      // Get abstractNumId
      const abstractNumId = numInstance['w:abstractNumId'] ? numInstance['w:abstractNumId']['@_w:val'] : null;
      if (!abstractNumId) return null;
      
      // Find abstract numbering definition
      let abstractNum = null;
      const abstractNums = numbering['w:abstractNum'];
      if (abstractNums) {
        const abstractNumArray = Array.isArray(abstractNums) ? abstractNums : [abstractNums];
        abstractNum = abstractNumArray.find((abs: any) => abs['@_w:abstractNumId'] === abstractNumId);
      }
      
      if (!abstractNum) return null;
      
      // Get level definition
      const lvls = abstractNum['w:lvl'];
      if (!lvls) return null;
      
      const lvlArray = Array.isArray(lvls) ? lvls : [lvls];
      const levelDef = lvlArray.find((lvl: any) => parseInt(lvl['@_w:ilvl']) === ilvl);
      
      if (!levelDef) return null;
      
      // Extract numbering format
      const numFmt = levelDef['w:numFmt'] ? levelDef['w:numFmt']['@_w:val'] : 'decimal';
      const lvlText = levelDef['w:lvlText'] ? levelDef['w:lvlText']['@_w:val'] : '';
      const start = levelDef['w:start'] ? parseInt(levelDef['w:start']['@_w:val']) : 1;
      
      // Track numbering counters for accurate numbering
      const counterKey = `${numId}_${ilvl}`;
      
      // Initialize or increment counter
      if (!this.numberingCounters[counterKey]) {
        this.numberingCounters[counterKey] = start;
      } else {
        this.numberingCounters[counterKey]++;
      }
      
      // Reset lower level counters when encountering higher level
      for (let level = ilvl + 1; level <= 10; level++) {
        const lowerKey = `${numId}_${level}`;
        if (this.numberingCounters[lowerKey]) {
          this.numberingCounters[lowerKey] = start;
        }
      }
      
      // Generate numbering text with current counter
      const numberText = this.generateNumberText(ilvl, numFmt, lvlText, this.numberingCounters[counterKey], numId);
      
      return {
        text: numberText,
        level: ilvl + 1, // Convert 0-based to 1-based
        format: numFmt,
        template: lvlText,
        counter: this.numberingCounters[counterKey]
      };
      
    } catch (error) {
      console.error('Error parsing numbering:', error);
      return null;
    }
  }

  private generateNumberText(level: number, format: string, template: string, currentNumber: number, numId: string): string {
    let result = template;
    
    // Replace placeholders %1, %2, %3... with actual numbers
    for (let i = 0; i <= level; i++) {
      const placeholder = `%${i + 1}`;
      if (template.includes(placeholder)) {
        const counterKey = `${numId}_${i}`;
        const levelNumber = this.numberingCounters[counterKey] || 1;
        
        let formattedNumber: string;
        switch (format) {
          case 'decimal':
            formattedNumber = levelNumber.toString();
            break;
          case 'lowerLetter':
            formattedNumber = String.fromCharCode(96 + levelNumber);
            break;
          case 'upperLetter':
            formattedNumber = String.fromCharCode(64 + levelNumber);
            break;
          case 'lowerRoman':
            formattedNumber = this.toRoman(levelNumber).toLowerCase();
            break;
          case 'upperRoman':
            formattedNumber = this.toRoman(levelNumber);
            break;
          default:
            formattedNumber = levelNumber.toString();
        }
        
        result = result.replace(placeholder, formattedNumber);
      }
    }
    
    // Remove remaining placeholders
    result = result.replace(/%\d+/g, '');
    
    return result;
  }

  private toRoman(num: number): string {
    const romanNumerals: Array<[string, number]> = [
      ['M', 1000], ['CM', 900], ['D', 500], ['CD', 400],
      ['C', 100], ['XC', 90], ['L', 50], ['XL', 40],
      ['X', 10], ['IX', 9], ['V', 5], ['IV', 4], ['I', 1]
    ];
    
    let result = '';
    for (const [letter, value] of romanNumerals) {
      result += letter.repeat(Math.floor(num / value));
      num %= value;
    }
    return result;
  }
}

export default WordDocumentParser;