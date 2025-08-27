import React, { useState, useCallback, useEffect, lazy, Suspense } from 'react';
import { 
  Typography, 
  Space, 
  Button, 
  Layout,
  Alert,
  Spin,
  Switch,
  Tooltip,
  ConfigProvider,
  theme,
  message
} from 'antd';
import { 
  MenuOutlined,
  BulbOutlined,
  SettingOutlined,
  PlayCircleOutlined,
  FolderOpenOutlined
} from '@ant-design/icons';
import { useHotkeys } from 'react-hotkeys-hook';
import { useWordConverter } from './hooks/useWordConverter';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ConvertedFile, AppSettings, TableOfContentsItem } from './types';
import { DEFAULT_SETTINGS, KEYBOARD_SHORTCUTS, STORAGE_KEYS } from './constants';

// Lazy load components for better performance
const FileUploader = lazy(() => import('./components/FileUploader').then(module => ({ default: module.FileUploader })));
const ConversionResults = lazy(() => import('./components/ConversionResults').then(module => ({ default: module.ConversionResults })));
const TableOfContents = lazy(() => import('./components/TableOfContents').then(module => ({ default: module.TableOfContents })));
const BatchProcessor = lazy(() => import('./components/BatchProcessor').then(module => ({ default: module.BatchProcessor })));

const { Title } = Typography;
const { Content } = Layout;

function App() {
  // State management
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [convertedFiles, setConvertedFiles] = useState<ConvertedFile[]>([]);
  const [currentFile, setCurrentFile] = useState<ConvertedFile | null>(null);
  const [error, setError] = useState<string>('');
  const [batchMode, setBatchMode] = useState<boolean>(false);
  
  // Settings with localStorage persistence
  const [settings, setSettings] = useLocalStorage<AppSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  
  // Hooks
  const { loading, convertFile, convertMultipleFiles } = useWordConverter();

  // Theme configuration
  const { darkAlgorithm, defaultAlgorithm } = theme;

  // Keyboard shortcuts
  useHotkeys(KEYBOARD_SHORTCUTS.CONVERT, handleConvert, { enabled: !loading && selectedFiles.length > 0 });
  useHotkeys(KEYBOARD_SHORTCUTS.TOGGLE_SIDEBAR, () => updateSettings('sidebarVisible', !settings.sidebarVisible));
  useHotkeys(KEYBOARD_SHORTCUTS.TOGGLE_THEME, () => updateSettings('theme', settings.theme === 'light' ? 'dark' : 'light'));
  useHotkeys(KEYBOARD_SHORTCUTS.FOCUS_UPLOAD, () => {
    // Focus on upload area - would need ref implementation
  });

  // Settings update helper
  const updateSettings = useCallback((key: keyof AppSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, [setSettings]);

  // File handling
  const handleFilesChange = useCallback((files: File[]) => {
    setSelectedFiles(files);
    setError('');
    if (!batchMode && files.length > 0) {
      setCurrentFile(null);
    }
  }, [batchMode]);

  // Convert function
  async function handleConvert() {
    if (selectedFiles.length === 0) {
      message.error('Vui lòng chọn file Word để chuyển đổi');
      return;
    }

    setError('');

    try {
      if (batchMode) {
        const results = await convertMultipleFiles(selectedFiles);
        setConvertedFiles(results);
      } else {
        const result = await convertFile(selectedFiles[0]);
        if (result) {
          setCurrentFile(result);
          setConvertedFiles([result]);
        }
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Unknown error occurred';
      setError(`Lỗi khi chuyển đổi file: ${errorMsg}`);
      message.error(errorMsg);
    }
  }

  // Scroll to heading functionality
  const scrollToHeading = useCallback((headingId: string) => {
    const element = document.querySelector(`#${headingId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      // Fallback: search by text content
      if (currentFile) {
        const headingItem = currentFile.tableOfContents.find(h => h.id === headingId);
        if (headingItem) {
          const elements = document.querySelectorAll('.html-preview h1, .html-preview h2, .html-preview h3, .html-preview h4, .html-preview h5, .html-preview h6, .html-preview p, .html-preview div');
          for (let i = 0; i < elements.length; i++) {
            const el = elements[i];
            const elementText = (el as HTMLElement).textContent?.trim();
            if (elementText === headingItem.text.trim() || 
                elementText === headingItem.displayText?.trim() ||
                elementText?.includes(headingItem.text.trim())) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              (el as HTMLElement).id = headingId;
              break;
            }
          }
        }
      }
    }
  }, [currentFile]);

  // Add heading IDs to HTML for navigation
  const addHeadingIdsToHtml = useCallback((htmlContent: string): string => {
    if (!currentFile?.tableOfContents || currentFile.tableOfContents.length === 0) {
      return htmlContent;
    }
    
    let modifiedHtml = htmlContent;
    
    currentFile.tableOfContents.forEach(heading => {
      const searchTexts = [heading.text.trim()];
      if (heading.displayText && heading.displayText !== heading.text) {
        searchTexts.push(heading.displayText.trim());
      }
      
      let foundMatch = false;
      searchTexts.forEach(searchText => {
        if (foundMatch) return;
        
        const escapedText = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const headingRegex = new RegExp(`(<h[1-6][^>]*>)\\s*${escapedText}\\s*(</h[1-6]>)`, 'gi');
        
        const newHtml = modifiedHtml.replace(headingRegex, (match, openTag, closeTag) => {
          if (!openTag.includes('id=')) {
            const tagWithId = openTag.replace('>', ` id="${heading.id}">`);
            foundMatch = true;
            return `${tagWithId}${searchText}${closeTag}`;
          }
          return match;
        });
        
        if (newHtml !== modifiedHtml) {
          modifiedHtml = newHtml;
          foundMatch = true;
        }
      });
      
      // Fallback: search in paragraph tags
      if (!foundMatch && !modifiedHtml.includes(`id="${heading.id}"`)) {
        searchTexts.forEach(searchText => {
          if (foundMatch) return;
          
          const escapedText = searchText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          const pRegex = new RegExp(`(<p[^>]*>)\\s*${escapedText}\\s*(</p>)`, 'gi');
          
          const newHtml = modifiedHtml.replace(pRegex, (match, openTag, closeTag) => {
            if (!openTag.includes('id=')) {
              const tagWithId = openTag.replace('>', ` id="${heading.id}">`);
              foundMatch = true;
              return `${tagWithId}${searchText}${closeTag}`;
            }
            return match;
          });
          
          if (newHtml !== modifiedHtml) {
            modifiedHtml = newHtml;
            foundMatch = true;
          }
        });
      }
    });
    
    return modifiedHtml;
  }, [currentFile]);

  // Handle processed files from batch processor
  const handleFilesProcessed = useCallback((files: ConvertedFile[]) => {
    setConvertedFiles(files);
    if (files.length > 0 && !batchMode) {
      setCurrentFile(files[0]);
    }
  }, [batchMode]);

  return (
    <ConfigProvider
      theme={{
        algorithm: settings.theme === 'dark' ? darkAlgorithm : defaultAlgorithm,
      }}
    >
      <Layout style={{ minHeight: '100vh' }}>
        {/* Table of Contents Sidebar */}
        {currentFile && currentFile.tableOfContents && currentFile.tableOfContents.length > 0 && (
          <Suspense fallback={<div />}>
            <TableOfContents
              tableOfContents={currentFile.tableOfContents}
              visible={settings.sidebarVisible}
              onToggleVisibility={() => updateSettings('sidebarVisible', !settings.sidebarVisible)}
              onScrollToHeading={scrollToHeading}
            />
          </Suspense>
        )}

        {/* Main Content */}
        <Layout style={{ 
          marginLeft: currentFile?.tableOfContents?.length && currentFile.tableOfContents.length > 0 && settings.sidebarVisible ? 300 : 0, 
          transition: 'margin-left 0.3s ease' 
        }}>
          <Content style={{ padding: '24px', background: settings.theme === 'dark' ? '#141414' : '#f0f2f5' }}>
            <div className="container" style={{ maxWidth: 1200, margin: '0 auto' }}>
              {/* Header with controls */}
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                alignItems: 'center', 
                marginBottom: 30 
              }}>
                <Title level={1} style={{ margin: 0 }}>
                  Word to HTML Converter
                </Title>
                
                <Space>
                  {/* Toggle sidebar button when sidebar is hidden */}
                  {currentFile?.tableOfContents?.length && currentFile.tableOfContents.length > 0 && !settings.sidebarVisible && (
                    <Button
                      type="primary"
                      icon={<MenuOutlined />}
                      onClick={() => updateSettings('sidebarVisible', true)}
                    >
                      Mục lục
                    </Button>
                  )}
                  
                  {/* Batch mode toggle */}
                  <Tooltip title="Chế độ xử lý hàng loạt">
                    <Switch
                      checkedChildren={<FolderOpenOutlined />}
                      unCheckedChildren={<PlayCircleOutlined />}
                      checked={batchMode}
                      onChange={setBatchMode}
                    />
                  </Tooltip>
                  
                  {/* Theme toggle */}
                  <Tooltip title={`Chuyển sang ${settings.theme === 'light' ? 'dark' : 'light'} mode`}>
                    <Button
                      type="text"
                      icon={<BulbOutlined />}
                      onClick={() => updateSettings('theme', settings.theme === 'light' ? 'dark' : 'light')}
                    />
                  </Tooltip>
                  
                  {/* Settings */}
                  <Tooltip title="Cài đặt">
                    <Button
                      type="text"
                      icon={<SettingOutlined />}
                      onClick={() => updateSettings('showAdvancedOptions', !settings.showAdvancedOptions)}
                    />
                  </Tooltip>
                </Space>
              </div>

              {/* File uploader */}
              <Suspense fallback={<Spin size="large" />}>
                <FileUploader
                  selectedFiles={selectedFiles}
                  onFilesChange={handleFilesChange}
                  multiple={batchMode}
                  loading={loading}
                />
              </Suspense>

              {/* Error display */}
              {error && (
                <Alert
                  message="Lỗi chuyển đổi"
                  description={error}
                  type="error"
                  showIcon
                  style={{ marginTop: 24, marginBottom: 24 }}
                  closable
                  onClose={() => setError('')}
                />
              )}

              {/* Convert button */}
              <div style={{ textAlign: 'center', margin: '24px 0' }}>
                <Button 
                  type="primary"
                  size="large"
                  onClick={handleConvert}
                  disabled={selectedFiles.length === 0 || loading}
                  loading={loading}
                  style={{ minWidth: 200 }}
                >
                  {loading 
                    ? 'Đang chuyển đổi...' 
                    : batchMode 
                      ? `Chuyển đổi ${selectedFiles.length} files`
                      : 'Chuyển đổi sang HTML'
                  }
                </Button>
              </div>

              {/* Loading indicator */}
              {loading && (
                <div style={{ textAlign: 'center', padding: 40 }}>
                  <Spin size="large" />
                  <div style={{ marginTop: 16 }}>
                    <Typography.Text type="secondary">
                      {batchMode 
                        ? `Đang xử lý ${selectedFiles.length} files...`
                        : 'Đang xử lý file Word...'
                      }
                    </Typography.Text>
                  </div>
                </div>
              )}

              {/* Batch processor */}
              {batchMode && selectedFiles.length > 0 && (
                <Suspense fallback={<Spin />}>
                  <BatchProcessor
                    files={selectedFiles}
                    onFilesProcessed={handleFilesProcessed}
                  />
                </Suspense>
              )}

              {/* Conversion results */}
              {!batchMode && currentFile && (
                <Suspense fallback={<Spin size="large" />}>
                  <ConversionResults
                    file={currentFile}
                    forceBorders={settings.forceBorders}
                    onForceBordersChange={(value) => updateSettings('forceBorders', value)}
                    onAddHeadingIds={addHeadingIdsToHtml}
                  />
                </Suspense>
              )}
              
              {/* Keyboard shortcuts help */}
              {settings.showAdvancedOptions && (
                <div style={{ 
                  marginTop: 24, 
                  padding: 16, 
                  border: '1px dashed #d9d9d9', 
                  borderRadius: 8 
                }}>
                  <Typography.Title level={5}>Phím tắt:</Typography.Title>
                  <Space direction="vertical" size={4}>
                    <Typography.Text code>Ctrl+Enter</Typography.Text> - Chuyển đổi
                    <Typography.Text code>Ctrl+B</Typography.Text> - Bật/tắt sidebar
                    <Typography.Text code>Ctrl+D</Typography.Text> - Chuyển theme
                    <Typography.Text code>Ctrl+H</Typography.Text> - Xuất HTML
                    <Typography.Text code>Ctrl+P</Typography.Text> - Xuất PDF
                  </Space>
                </div>
              )}
            </div>
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;