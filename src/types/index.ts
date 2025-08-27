export interface ConvertedFile {
  id: string;
  name: string;
  size: number;
  htmlContent: string;
  customCSS: string;
  tableOfContents: TableOfContentsItem[];
  rawXmlData: RawXmlData | null;
  convertedAt: Date;
  status: 'pending' | 'processing' | 'completed' | 'error';
  error?: string;
}

export interface TableOfContentsItem {
  id: string;
  text: string;
  displayText: string;
  numberingText: string;
  level: number;
  index: number;
  style: string | null;
}

export interface RawXmlData {
  document: string;
  styles?: string | null;
  numbering?: string | null;
}

export interface BorderInfo {
  style: string;
  size: string;
  color: string;
}

export interface CellBorders {
  top?: BorderInfo;
  left?: BorderInfo;
  bottom?: BorderInfo;
  right?: BorderInfo;
}

export interface CellInfo {
  rowIndex: number;
  cellIndex: number;
  content: string;
  borders: CellBorders;
  properties: any;
  isEmpty: boolean;
  hasRowSpan?: boolean;
  hasColSpan?: boolean;
}

export interface RowInfo {
  index: number;
  cells: CellInfo[];
  properties: any;
}

export interface TableInfo {
  rows: RowInfo[];
  properties: any;
  borders: CellBorders;
}

export interface NumberingInfo {
  text: string;
  level: number;
  format: string;
  template: string;
  counter: number;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  forceBorders: boolean;
  sidebarVisible: boolean;
  autoExportFormat: 'html' | 'pdf' | 'both' | 'none';
  showAdvancedOptions: boolean;
}

export type ExportFormat = 'html' | 'pdf' | 'docx';

export type ActiveTab = 'preview' | 'html' | 'css' | 'toc' | 'document-xml' | 'numbering-xml' | 'summary' | 'mindmap';