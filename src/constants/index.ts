export const SUPPORTED_FILE_TYPES = {
  WORD_DOC: 'application/msword',
  WORD_DOCX: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
};

export const FILE_EXTENSIONS = ['.doc', '.docx'];

export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

export const KEYBOARD_SHORTCUTS = {
  CONVERT: 'ctrl+enter',
  EXPORT_HTML: 'ctrl+h',
  EXPORT_PDF: 'ctrl+p',
  TOGGLE_SIDEBAR: 'ctrl+b',
  TOGGLE_THEME: 'ctrl+d',
  COPY_HTML: 'ctrl+c',
  FOCUS_UPLOAD: 'ctrl+u'
};

export const DEFAULT_SETTINGS = {
  theme: 'light' as const,
  forceBorders: false,
  sidebarVisible: true,
  autoExportFormat: 'none' as const,
  showAdvancedOptions: false
};

export const EXPORT_FORMATS = {
  HTML: { key: 'html', label: 'HTML', icon: 'FileTextOutlined', ext: '.html' },
  PDF: { key: 'pdf', label: 'PDF', icon: 'FilePdfOutlined', ext: '.pdf' },
  DOCX: { key: 'docx', label: 'Word Document', icon: 'FileWordOutlined', ext: '.docx' }
};

export const TAB_ITEMS = [
  { key: 'preview', label: 'Xem trước' },
  { key: 'html', label: 'Mã HTML' },
  { key: 'css', label: 'CSS từ Word' },
  { key: 'toc', label: 'Mục lục Raw' },
  { key: 'document-xml', label: 'Document XML' },
  { key: 'numbering-xml', label: 'Numbering XML' }
];

export const STORAGE_KEYS = {
  SETTINGS: 'word2html_settings',
  RECENT_FILES: 'word2html_recent_files',
  TEMPLATES: 'word2html_templates'
};