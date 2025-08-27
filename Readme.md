# Word to HTML Converter - Enhanced Version

A powerful, modern React application for converting Word documents (.doc, .docx) to HTML with advanced features and customization options.

## 🚀 New Features

### ✨ Major Improvements
- **TypeScript Migration** - Full TypeScript support with type safety
- **Component Architecture** - Modular, reusable components
- **Performance Optimizations** - Lazy loading, debounced operations, memory management
- **Batch Processing** - Convert multiple Word files simultaneously
- **AI-Powered Content Summary** - 📋 Intelligent content analysis and summarization
- **Interactive Mind Maps** - 🧠 Visual knowledge mapping from document structure
- **Dark Mode** - Modern dark/light theme toggle
- **Responsive Design** - Mobile-friendly interface
- **Template Customization** - Advanced CSS template editor
- **Keyboard Shortcuts** - Power user productivity features
- **Enhanced Export Options** - HTML, PDF, Summary Reports, Mind Map Data, Complete Analysis
- **Performance Monitoring** - Real-time performance metrics

### 🛠 Technical Enhancements
- **Error Handling** - Comprehensive error boundaries and user feedback
- **Testing Suite** - Jest + React Testing Library setup
- **Accessibility** - WCAG compliant keyboard navigation
- **Local Storage** - Settings and templates persistence
- **Progress Indicators** - Better UX with loading states

## 📦 Installation

```bash
# Clone the repository
git clone <repository-url>
cd word2html

# Install dependencies
npm install --legacy-peer-deps

# Start development server
npm start

# Build for production
npm run build

# Run tests
npm test
```

## 🎯 Usage

### Basic Conversion
1. **Upload File**: Drag & drop or click to select Word documents (.doc, .docx)
2. **Convert**: Click "Chuyển đổi sang HTML" button
3. **View Results**: Preview HTML with table of contents navigation
4. **Export**: Download as HTML or PDF

### Batch Processing
1. **Enable Batch Mode**: Toggle the batch processing switch
2. **Upload Multiple Files**: Select multiple Word documents
3. **Process All**: Convert all files simultaneously with progress tracking
4. **Download Results**: Individual or bulk download options

### AI Content Summary
1. **Automatic Analysis**: Switch to the "📋 Summary" tab after conversion
2. **Document Statistics**: View word count, reading time, sentiment analysis
3. **Main Points Extraction**: AI-generated key takeaways from the document
4. **Entity Recognition**: Automatically identified people, places, organizations, dates
5. **Keyword Analysis**: Top keywords with frequency and importance scores
6. **Export Options**: Save summary as TXT, HTML, or JSON format

### Interactive Mind Map
1. **Visual Representation**: Switch to the "🧠 Mind Map" tab
2. **Document Structure**: Interactive visualization of headings and concepts
3. **Node Interaction**: Click nodes to zoom, drag to rearrange
4. **Customizable Display**: Adjust node sizes, link strength, and layout
5. **Export Formats**: Save as PNG image, JSON data, CSV, or GraphML

### Template Customization
1. **Open Template Editor**: Click settings icon → Template Customizer
2. **Customize Styles**: Adjust typography, colors, spacing, tables
3. **Add Custom CSS**: Write custom styles for advanced formatting
4. **Save Templates**: Create and save custom templates
5. **Apply & Export**: Apply templates and export CSS files

### Keyboard Shortcuts
- `Ctrl+Enter`: Convert files
- `Ctrl+H`: Export HTML
- `Ctrl+P`: Export PDF
- `Ctrl+B`: Toggle sidebar
- `Ctrl+D`: Toggle dark mode
- `Ctrl+C`: Copy HTML

## 🏗 Architecture

### Project Structure
```
src/
├── components/           # React components
│   ├── FileUploader.tsx       # File upload interface
│   ├── ConversionResults.tsx  # Results display with new tabs
│   ├── ContentSummary.tsx     # AI-powered content analysis
│   ├── MindMapVisualization.tsx # Interactive mind map component
│   ├── TableOfContents.tsx    # Navigation sidebar
│   ├── BatchProcessor.tsx     # Batch conversion
│   ├── TemplateCustomizer.tsx # CSS template editor
│   ├── PerformanceMonitor.tsx # Performance metrics display
│   └── __tests__/             # Component tests
├── hooks/               # Custom React hooks
│   ├── useWordConverter.ts    # Conversion logic
│   ├── useFileExport.ts       # Basic export functionality
│   ├── useEnhancedExport.ts   # Advanced export (summary, mind map)
│   ├── useLocalStorage.ts     # Settings persistence
│   └── __tests__/             # Hook tests
├── utils/               # Utility functions
│   ├── wordParser.ts          # Enhanced Word document parser
│   ├── contentAnalyzer.ts     # AI content analysis engine
│   ├── simpleNLP.ts          # Browser-compatible NLP utilities
│   └── __tests__/             # Utility tests
├── types/               # TypeScript definitions
├── constants/           # Application constants
└── App.tsx             # Main application
```

### Key Technologies
- **React 18** with TypeScript
- **Ant Design** for UI components
- **Mammoth.js** for Word document conversion
- **JSZip** + **fast-xml-parser** for document parsing
- **jsPDF** + **html2canvas** for PDF export
- **D3.js** + **react-force-graph-2d** for mind map visualization
- **Compromise.js** for natural language processing
- **Custom NLP Engine** for browser-compatible text analysis
- **Lodash** for utility functions
- **React Hotkeys Hook** for keyboard shortcuts

## 🔧 Configuration

### Environment Variables
Create a `.env` file for custom configuration:
```env
REACT_APP_MAX_FILE_SIZE=52428800  # 50MB default
REACT_APP_BATCH_LIMIT=10         # Max files in batch
```

### TypeScript Configuration
The project includes comprehensive TypeScript configuration with strict mode enabled for maximum type safety.

## 🧪 Testing

### Running Tests
```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

### Test Coverage
- **Components**: Unit tests for all major components
- **Hooks**: Custom hooks testing with React Testing Library
- **Utilities**: Word parser and helper function tests
- **Integration**: End-to-end conversion flow tests

## 🎨 Customization

### Themes
The application supports light and dark themes with automatic system preference detection.

### Templates
Create custom CSS templates with the built-in template editor:
- Typography settings
- Color schemes
- Table styling
- Custom CSS rules
- Template saving and loading

### Export Options
- **HTML**: Clean HTML with embedded CSS
- **PDF**: High-quality PDF generation
- **Custom formats**: Extensible export system

## 🔍 Performance

### Optimizations Applied
- **Code Splitting**: Lazy-loaded components
- **Debounced Operations**: CSS generation and DOM updates
- **Memory Management**: Efficient file handling
- **Bundle Optimization**: Tree shaking and minification

### Performance Monitoring
Built-in performance monitor tracks:
- Conversion times
- Memory usage
- File processing speed
- Error rates

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature-name`
3. Make changes and add tests
4. Run tests: `npm test`
5. Build project: `npm run build`
6. Commit changes: `git commit -m 'Add feature'`
7. Push to branch: `git push origin feature-name`
8. Submit a pull request

### Development Guidelines
- Write TypeScript with strict mode
- Add tests for new features
- Follow ESLint configuration
- Update documentation
- Maintain backward compatibility

## 📜 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- **Mammoth.js** for excellent Word document processing
- **Ant Design** for beautiful React components
- **React Team** for the amazing framework
- **TypeScript Team** for type safety

## 📞 Support

For issues, questions, or contributions:
- Open an issue on GitHub
- Check existing documentation
- Review the test suite for examples

---

**Version**: 2.0.0 (Enhanced)  
**Last Updated**: August 2025  
**Node.js**: >=14.0.0  
**React**: 18.2.0
