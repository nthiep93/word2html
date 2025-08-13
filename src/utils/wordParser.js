import JSZip from 'jszip';
import { XMLParser } from 'fast-xml-parser';

class WordDocumentParser {
  constructor() {
    this.parser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      allowBooleanAttributes: true,
      parseTagValue: false,
      trimValues: true
    });
  }

  async parseDocument(file) {
    try {
      const zip = await JSZip.loadAsync(file);
      
      // Đọc document.xml - chứa nội dung chính
      const documentXml = await zip.file('word/document.xml').async('text');
      const documentData = this.parser.parse(documentXml);
      
      // Đọc styles.xml - chứa định nghĩa styles
      let stylesData = null;
      let stylesXml = null;
      const stylesFile = zip.file('word/styles.xml');
      if (stylesFile) {
        stylesXml = await stylesFile.async('text');
        stylesData = this.parser.parse(stylesXml);
      }

      // Đọc numbering.xml - chứa định nghĩa numbering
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
      throw error;
    }
  }

  extractTableStructure(documentData) {
    const tables = [];
    
    const findTables = (obj) => {
      if (typeof obj !== 'object' || obj === null) return;
      
      if (obj['w:tbl']) {
        // Tìm thấy table
        const table = obj['w:tbl'];
        const tableInfo = this.parseTable(table);
        tables.push(tableInfo);
      }
      
      // Recursively tìm trong children
      for (const key in obj) {
        if (obj[key] && typeof obj[key] === 'object') {
          if (Array.isArray(obj[key])) {
            obj[key].forEach(item => findTables(item));
          } else {
            findTables(obj[key]);
          }
        }
      }
    };

    findTables(documentData);
    return tables;
  }

  parseTable(table) {
    const rows = [];
    const tableProps = table['w:tblPr'] || {};
    
    // Parse table properties
    const tableBorders = this.parseTableBorders(tableProps['w:tblBorders']);
    
    // Parse rows
    const tableRows = Array.isArray(table['w:tr']) ? table['w:tr'] : [table['w:tr']];
    
    tableRows.forEach((row, rowIndex) => {
      if (!row) return;
      
      const cells = [];
      const rowCells = Array.isArray(row['w:tc']) ? row['w:tc'] : [row['w:tc']];
      
      rowCells.forEach((cell, cellIndex) => {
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

  parseCell(cell, rowIndex, cellIndex) {
    const cellProps = cell['w:tcPr'] || {};
    
    // Debug: log raw cell properties để hiểu structure
    console.log(`=== Raw Cell [${rowIndex}, ${cellIndex}] ===`);
    console.log('Cell properties:', cellProps);
    console.log('Border object:', cellProps['w:tcBorders']);
    
    const borders = this.parseCellBorders(cellProps['w:tcBorders']);
    
    // Parse cell content
    let content = '';
    const paragraphs = cell['w:p'];
    if (paragraphs) {
      const pArray = Array.isArray(paragraphs) ? paragraphs : [paragraphs];
      content = pArray.map(p => this.parseParagraph(p)).join('\n');
    }

    const cellInfo = {
      rowIndex,
      cellIndex,
      content: content.trim(),
      borders: borders,
      properties: cellProps,
      isEmpty: !content.trim(),
      hasRowSpan: cellProps['w:vMerge'],
      hasColSpan: cellProps['w:hMerge'] || cellProps['w:gridSpan']
    };

    // Debug log cho mỗi cell
    console.log(`Cell [${rowIndex}, ${cellIndex}]: "${content.trim()}"`);
    console.log('- isEmpty:', cellInfo.isEmpty);
    console.log('- hasRowSpan:', !!cellInfo.hasRowSpan);
    console.log('- hasColSpan:', !!cellInfo.hasColSpan);
    console.log('- borders found:', Object.keys(borders));
    console.log('- borders detail:', borders);

    return cellInfo;
  }

  parseCellBorders(borderObj) {
    if (!borderObj) {
      console.log('  → No border object found');
      return {};
    }
    
    console.log('  → Border object exists:', borderObj);
    
    const borders = {};
    
    // Parse từng border: top, left, bottom, right
    ['w:top', 'w:left', 'w:bottom', 'w:right'].forEach(direction => {
      const border = borderObj[direction];
      console.log(`  → Checking ${direction}:`, border);
      
      if (border) {
        const borderStyle = border['@_w:val'];
        const borderSize = border['@_w:sz'];
        const borderColor = border['@_w:color'];
        
        console.log(`    - Style: ${borderStyle}, Size: ${borderSize}, Color: ${borderColor}`);
        
        // Điều kiện nghiêm ngặt để tạo border:
        const hasValidBorder = borderStyle && 
                              borderStyle !== 'nil' && 
                              borderStyle !== 'none' && 
                              borderStyle !== 'auto' &&
                              borderSize && 
                              parseInt(borderSize) > 0 &&
                              borderColor && 
                              borderColor !== 'auto' &&
                              borderColor !== 'ffffff' && // Không phải màu trắng
                              borderColor !== 'FFFFFF';
        
        console.log(`    - hasValidBorder: ${hasValidBorder}`);
        
        if (hasValidBorder) {
          const directionName = direction.replace('w:', '');
          borders[directionName] = {
            style: borderStyle,
            size: borderSize,
            color: borderColor
          };
          
          console.log(`    ✅ Added border: ${directionName}`);
        } else {
          console.log(`    ❌ Rejected border: ${direction}`);
        }
      } else {
        console.log(`    - No ${direction} border defined`);
      }
    });

    console.log('  → Final borders for this cell:', borders);
    return borders;
  }

  parseTableBorders(borderObj) {
    if (!borderObj) return {};
    return this.parseCellBorders(borderObj);
  }

  parseParagraph(paragraph) {
    if (!paragraph) return '';
    
    let text = '';
    const runs = paragraph['w:r'];
    
    if (runs) {
      const runArray = Array.isArray(runs) ? runs : [runs];
      text = runArray.map(run => {
        const textNode = run['w:t'];
        if (typeof textNode === 'string') return textNode;
        if (textNode && textNode['#text']) return textNode['#text'];
        return '';
      }).join('');
    }

    return text;
  }

  generateCSSFromBorders(tableStructure) {
    let cellRules = [];
    
    console.log('=== Generating CSS from borders ===');

    tableStructure.forEach((table, tableIndex) => {
      console.log(`Table ${tableIndex}:`, table);
      
      table.rows.forEach((row) => {
        row.cells.forEach((cell) => {
          if (Object.keys(cell.borders).length > 0) {
            const selector = `table:nth-of-type(${tableIndex + 1}) tr:nth-child(${cell.rowIndex + 1}) td:nth-child(${cell.cellIndex + 1})`;
            let borderCSS = [];

            Object.keys(cell.borders).forEach(direction => {
              const border = cell.borders[direction];
              const borderWidth = Math.max(1, Math.round(parseInt(border.size) / 8)); // Convert from eighths of a point to pixels
              const borderColor = `#${border.color}`;
              borderCSS.push(`border-${direction}: ${borderWidth}px solid ${borderColor}`);
            });

            if (borderCSS.length > 0) {
              const rule = `${selector} { ${borderCSS.join('; ')}; }`;
              cellRules.push(rule);
              console.log(`Generated CSS rule: ${rule}`);
            }
          } else {
            console.log(`Cell [${cell.rowIndex}, ${cell.cellIndex}] "${cell.content}" - NO BORDERS, no CSS generated`);
          }
        });
      });
    });
    
    console.log('=== Final CSS rules ===');
    console.log(cellRules.join('\n'));

    return cellRules.join('\n');
  }

  // Extract Table of Contents (headings) từ Word document
  extractTableOfContents(documentData, numberingData) {
    const headings = [];
    let headingCounter = 0;
    
    // Track numbering counters cho từng level và numbering instance
    this.numberingCounters = {};
    
    console.log('=== Extracting Table of Contents ===');
    console.log('Numbering data:', numberingData);
    
    const findHeadings = (obj, depth = 0) => {
      if (typeof obj !== 'object' || obj === null) return;
      
      // Tìm paragraphs
      if (obj['w:p']) {
        const paragraphs = Array.isArray(obj['w:p']) ? obj['w:p'] : [obj['w:p']];
        
        paragraphs.forEach(paragraph => {
          const headingInfo = this.analyzeHeading(paragraph, headingCounter, numberingData);
          if (headingInfo) {
            headings.push(headingInfo);
            headingCounter++;
          }
        });
      }
      
      // Recursively tìm trong children
      for (const key in obj) {
        if (obj[key] && typeof obj[key] === 'object') {
          if (Array.isArray(obj[key])) {
            obj[key].forEach(item => findHeadings(item, depth + 1));
          } else {
            findHeadings(obj[key], depth + 1);
          }
        }
      }
    };

    findHeadings(documentData);
    
    console.log('Found headings:', headings);
    return headings;
  }

  analyzeHeading(paragraph, index, numberingData) {
    if (!paragraph) return null;
    
    const pPr = paragraph['w:pPr'] || {};
    const style = pPr['w:pStyle'];
    const numPr = pPr['w:numPr']; // Numbering properties
    
    // Extract text content
    const text = this.parseParagraph(paragraph);
    if (!text.trim()) return null;
    
    // Phân tích numbering để lấy số thứ tự
    let numberingText = '';
    let level = 0;
    let isHeading = false;
    
    // Kiểm tra style name trước (ưu tiên cao nhất)
    if (style && style['@_w:val']) {
      const styleName = style['@_w:val'].toLowerCase();
      
      // CHỈ accept heading styles thực sự
      if (styleName.includes('heading')) {
        isHeading = true;
        const match = styleName.match(/heading\s*(\d+)/i);
        if (match) {
          level = parseInt(match[1]);
        } else {
          level = 1; // Default heading level
        }
        
        // Nếu có numbering, lấy numbering text
        if (numPr) {
          const numberingInfo = this.parseNumbering(numPr, numberingData);
          if (numberingInfo) {
            numberingText = numberingInfo.text;
          }
        }
        
        console.log(`Found heading style: "${text}" (Style: ${styleName}, Level ${level})`);
      }
      // Title styles
      else if (styleName.includes('title') && !styleName.includes('subtitle')) {
        isHeading = true;
        level = 1;
        
        console.log(`Found title: "${text}" (Style: ${styleName}, Level ${level})`);
      }
      // KHÔNG accept ListParagraph và các style khác làm heading
    }
    
    // Nếu không có heading style, kiểm tra formatting nghiêm ngặt hơn
    if (!isHeading) {
      const runs = paragraph['w:r'];
      if (runs) {
        const runArray = Array.isArray(runs) ? runs : [runs];
        
        // Kiểm tra bold, size lớn, etc.
        let isBold = false;
        let fontSize = 0;
        
        runArray.forEach(run => {
          const rPr = run['w:rPr'];
          if (rPr) {
            if (rPr['w:b']) isBold = true;
            if (rPr['w:sz'] && rPr['w:sz']['@_w:val']) {
              fontSize = Math.max(fontSize, parseInt(rPr['w:sz']['@_w:val']));
            }
          }
        });
        
        // Điều kiện NGHIÊM NGẶT hơn: text ngắn, bold, size rất lớn và không có style
        if (text.length < 60 && isBold && fontSize > 28 && !style) {
          isHeading = true;
          level = fontSize > 36 ? 1 : fontSize > 32 ? 2 : 3;
          
          console.log(`Found formatted heading: "${text}" (Bold: ${isBold}, Size: ${fontSize}, Level ${level})`);
        }
      }
    }
    
    if (isHeading) {
      const headingId = `heading-${index}`;
      
      // Tạo display text với numbering
      const displayText = numberingText ? `${numberingText} ${text.trim()}` : text.trim();
      
      console.log(`✅ Adding heading: "${displayText}" (Level ${level})`);
      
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

  parseNumbering(numPr, numberingData) {
    if (!numPr || !numberingData) return null;
    
    const numId = numPr['w:numId'] ? numPr['w:numId']['@_w:val'] : null;
    const ilvl = numPr['w:ilvl'] ? parseInt(numPr['w:ilvl']['@_w:val']) : 0;
    
    if (!numId) return null;
    
    console.log(`Parsing numbering: numId=${numId}, ilvl=${ilvl}`);
    
    try {
      // Tìm numbering instance
      const numbering = numberingData['w:numbering'];
      if (!numbering) return null;
      
      let numInstance = null;
      const nums = numbering['w:num'];
      if (nums) {
        const numArray = Array.isArray(nums) ? nums : [nums];
        numInstance = numArray.find(num => num['@_w:numId'] === numId);
      }
      
      if (!numInstance) return null;
      
      // Lấy abstractNumId
      const abstractNumId = numInstance['w:abstractNumId'] ? numInstance['w:abstractNumId']['@_w:val'] : null;
      if (!abstractNumId) return null;
      
      // Tìm abstract numbering definition
      let abstractNum = null;
      const abstractNums = numbering['w:abstractNum'];
      if (abstractNums) {
        const abstractNumArray = Array.isArray(abstractNums) ? abstractNums : [abstractNums];
        abstractNum = abstractNumArray.find(abs => abs['@_w:abstractNumId'] === abstractNumId);
      }
      
      if (!abstractNum) return null;
      
      // Lấy level definition
      const lvls = abstractNum['w:lvl'];
      if (!lvls) return null;
      
      const lvlArray = Array.isArray(lvls) ? lvls : [lvls];
      const levelDef = lvlArray.find(lvl => parseInt(lvl['@_w:ilvl']) === ilvl);
      
      if (!levelDef) return null;
      
      // Extract numbering format
      const numFmt = levelDef['w:numFmt'] ? levelDef['w:numFmt']['@_w:val'] : 'decimal';
      const lvlText = levelDef['w:lvlText'] ? levelDef['w:lvlText']['@_w:val'] : '';
      const start = levelDef['w:start'] ? parseInt(levelDef['w:start']['@_w:val']) : 1;
      
      console.log(`Level definition: numFmt=${numFmt}, lvlText=${lvlText}, start=${start}`);
      
      // Track numbering counters để có numbering chính xác
      const counterKey = `${numId}_${ilvl}`;
      
      // Initialize hoặc increment counter
      if (!this.numberingCounters[counterKey]) {
        this.numberingCounters[counterKey] = start;
      } else {
        this.numberingCounters[counterKey]++;
      }
      
      // Reset counters của level thấp hơn khi gặp level cao hơn
      for (let level = ilvl + 1; level <= 10; level++) {
        const lowerKey = `${numId}_${level}`;
        if (this.numberingCounters[lowerKey]) {
          this.numberingCounters[lowerKey] = start;
        }
      }
      
      // Generate numbering text với counter hiện tại
      let numberText = this.generateNumberText(ilvl, numFmt, lvlText, this.numberingCounters[counterKey], numId);
      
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

  generateNumberText(level, format, template, currentNumber, numId) {
    // Generate numbering với multi-level support
    let result = template;
    
    // Replace placeholders %1, %2, %3... với actual numbers
    for (let i = 0; i <= level; i++) {
      const placeholder = `%${i + 1}`;
      if (template.includes(placeholder)) {
        const counterKey = `${numId}_${i}`;
        const levelNumber = this.numberingCounters[counterKey] || 1;
        
        // Get format cho level này
        let formattedNumber;
        switch (format) {
          case 'decimal':
            formattedNumber = levelNumber.toString();
            break;
          case 'lowerLetter':
            formattedNumber = String.fromCharCode(96 + levelNumber); // a, b, c...
            break;
          case 'upperLetter':
            formattedNumber = String.fromCharCode(64 + levelNumber); // A, B, C...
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

  toRoman(num) {
    const romanNumerals = [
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
