import React, { useState } from 'react';
import { 
  Typography, 
  Card, 
  Upload, 
  Button, 
  Tabs, 
  Alert, 
  Space, 
  Spin,
  Tag,
  message,
  Switch,
  Tooltip,
  Layout,
  Menu,
  Divider,
  Empty
} from 'antd';
import { 
  InboxOutlined, 
  DownloadOutlined, 
  CopyOutlined,
  FileWordOutlined,
  BorderOutlined,
  InfoCircleOutlined,
  MenuOutlined,
  UnorderedListOutlined
} from '@ant-design/icons';
import mammoth from 'mammoth';
import WordDocumentParser from './utils/wordParser';

const { Title, Text } = Typography;
const { Dragger } = Upload;
const { Sider, Content } = Layout;

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('preview');
  const [forceBorders, setForceBorders] = useState(false);
  const [customCSS, setCustomCSS] = useState('');
  const [wordParser] = useState(new WordDocumentParser());
  const [tableOfContents, setTableOfContents] = useState([]);
  const [sidebarVisible, setSidebarVisible] = useState(true);
  const [rawXmlData, setRawXmlData] = useState(null);

  const uploadProps = {
    name: 'file',
    multiple: false,
    accept: '.doc,.docx',
    beforeUpload: (file) => {
      const isWordFile = file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' || 
                         file.type === 'application/msword';
      
      if (!isWordFile) {
        message.error('Chỉ chấp nhận file Word (.doc, .docx)!');
        return false;
      }
      
      setSelectedFile(file);
      setError('');
      setHtmlContent('');
      setTableOfContents([]);
      setRawXmlData(null);
      return false; // Prevent auto upload
    },
    onRemove: () => {
      setSelectedFile(null);
      setHtmlContent('');
      setError('');
      setTableOfContents([]);
      setRawXmlData(null);
    },
    fileList: selectedFile ? [selectedFile] : [],
  };

  const convertToHtml = async () => {
    if (!selectedFile) {
      message.error('Vui lòng chọn file Word để chuyển đổi');
      return;
    }

    setLoading(true);
    setError('');
    setCustomCSS('');
    setTableOfContents([]);
    setRawXmlData(null);

    try {
      // Parse Word document structure để lấy border info và TOC
      const wordStructure = await wordParser.parseDocument(selectedFile);
      const tableStructure = wordParser.extractTableStructure(wordStructure.document);
      const tocStructure = wordParser.extractTableOfContents(wordStructure.document, wordStructure.numbering);
      
      // Generate CSS dựa trên border info từ Word
      const generatedCSS = wordParser.generateCSSFromBorders(tableStructure);
      setCustomCSS(generatedCSS);
      setTableOfContents(tocStructure);
      setRawXmlData(wordStructure.rawXml);
      
      console.log('Table structure từ Word:', tableStructure);
      console.log('Table of Contents từ Word:', tocStructure);
      console.log('Generated CSS:', generatedCSS);

      // Convert bằng mammoth như bình thường
      const arrayBuffer = await selectedFile.arrayBuffer();
      const result = await mammoth.convertToHtml({ arrayBuffer });
      
      if (result.messages && result.messages.length > 0) {
        console.warn('Mammoth warnings:', result.messages);
      }
      
      setHtmlContent(result.value);
      setActiveTab('preview');
      message.success('Chuyển đổi thành công!');
    } catch (err) {
      const errorMsg = `Lỗi khi chuyển đổi file: ${err.message}`;
      setError(errorMsg);
      message.error(errorMsg);
      console.error('Conversion error:', err);
    } finally {
      setLoading(false);
    }
  };

  const downloadHtml = () => {
    if (!htmlContent) return;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedFile.name.replace(/\.[^/.]+$/, '')}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    message.success('File HTML đã được tải xuống!');
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(htmlContent).then(() => {
      message.success('HTML đã được sao chép vào clipboard!');
    });
  };

  const copyTabContent = (content, tabName) => {
    navigator.clipboard.writeText(content).then(() => {
      message.success(`${tabName} đã được sao chép vào clipboard!`);
    }).catch(() => {
      message.error('Không thể sao chép vào clipboard!');
    });
  };

  const scrollToHeading = (headingId) => {
    // Tìm element có id tương ứng trong HTML content
    const element = document.querySelector(`#${headingId}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      // Fallback: tìm theo text content
      const headingText = tableOfContents.find(h => h.id === headingId)?.text;
      const headingDisplayText = tableOfContents.find(h => h.id === headingId)?.displayText;
      if (headingText) {
        const elements = document.querySelectorAll('.html-preview h1, .html-preview h2, .html-preview h3, .html-preview h4, .html-preview h5, .html-preview h6, .html-preview p, .html-preview div');
        for (let el of elements) {
          const elementText = el.textContent.trim();
          // Tìm theo text hoặc displayText
          if (elementText === headingText.trim() || 
              elementText === headingDisplayText?.trim() ||
              elementText.includes(headingText.trim())) {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            // Add ID để lần sau scroll nhanh hơn
            el.id = headingId;
            break;
          }
        }
      }
    }
  };

  const addHeadingIdsToHtml = (htmlContent, tocData) => {
    if (!tocData || tocData.length === 0) return htmlContent;
    
    let modifiedHtml = htmlContent;
    
    tocData.forEach(heading => {
      // Tìm và thêm ID vào heading tags - sử dụng cả text và displayText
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
          // Chỉ thêm ID nếu chưa có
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
      
      // Fallback: tìm trong paragraph tags nếu chưa tìm thấy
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
  };

  const renderTableOfContents = () => {
    if (!tableOfContents || tableOfContents.length === 0) {
      return (
        <Empty 
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="Chưa có mục lục"
          style={{ padding: '20px 0' }}
        />
      );
    }

    const menuItems = tableOfContents.map(heading => ({
      key: heading.id,
      label: (
        <div 
          style={{ 
            paddingLeft: (heading.level - 1) * 16,
            fontSize: heading.level === 1 ? '14px' : '13px',
            fontWeight: heading.level === 1 ? 'bold' : 'normal'
          }}
          onClick={() => scrollToHeading(heading.id)}
        >
          {heading.displayText || heading.text}
        </div>
      ),
      title: heading.displayText || heading.text
    }));

    return (
      <Menu
        mode="inline"
        items={menuItems}
        style={{ border: 'none' }}
      />
    );
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      {/* Left Sidebar - Table of Contents */}
      {(htmlContent || tableOfContents.length > 0) && (
        <Sider
          width={300}
          style={{
            background: '#fff',
            borderRight: '1px solid #f0f0f0',
            overflow: 'auto',
            height: '100vh',
            position: 'fixed',
            left: sidebarVisible ? 0 : -300,
            transition: 'left 0.3s ease',
            zIndex: 1000
          }}
        >
          <div style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <UnorderedListOutlined />
                Mục lục
              </Title>
              <Button 
                type="text" 
                size="small"
                icon={<MenuOutlined />}
                onClick={() => setSidebarVisible(!sidebarVisible)}
              />
            </div>
            <Divider style={{ margin: '8px 0 16px 0' }} />
            {renderTableOfContents()}
          </div>
        </Sider>
      )}

      {/* Main Content */}
      <Layout style={{ marginLeft: (htmlContent || tableOfContents.length > 0) && sidebarVisible ? 300 : 0, transition: 'margin-left 0.3s ease' }}>
        <Content style={{ padding: '24px', background: '#f0f2f5' }}>
          <div className="container" style={{ maxWidth: 1200, margin: '0 auto' }}>
            {/* Toggle sidebar button khi sidebar hidden */}
            {(htmlContent || tableOfContents.length > 0) && !sidebarVisible && (
              <Button
                type="primary"
                icon={<MenuOutlined />}
                onClick={() => setSidebarVisible(true)}
                style={{ 
                  position: 'fixed', 
                  left: 16, 
                  top: 16, 
                  zIndex: 1001,
                  boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
                }}
              >
                Mục lục
              </Button>
            )}

            <Title level={1} style={{ textAlign: 'center', marginBottom: 30 }}>
              Word to HTML Converter
            </Title>
            
            <Card style={{ marginBottom: 24 }}>
              <Dragger {...uploadProps} style={{ padding: '20px 0' }}>
                <p className="ant-upload-drag-icon">
                  <InboxOutlined style={{ fontSize: 48, color: '#1890ff' }} />
                </p>
                <p className="ant-upload-text">
                  Kéo thả file Word vào đây hoặc click để chọn file
                </p>
                <p className="ant-upload-hint">
                  Hỗ trợ định dạng: .doc, .docx
                </p>
              </Dragger>

              {selectedFile && (
                <div style={{ marginTop: 16, padding: 16, backgroundColor: '#f6f6f6', borderRadius: 6 }}>
                  <Space>
                    <FileWordOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                    <Text strong>{selectedFile.name}</Text>
                    <Tag color="blue">{(selectedFile.size / 1024).toFixed(2)} KB</Tag>
                  </Space>
                </div>
              )}
            </Card>

            {error && (
              <Alert
                message="Lỗi chuyển đổi"
                description={error}
                type="error"
                showIcon
                style={{ marginBottom: 24 }}
              />
            )}

            <div style={{ textAlign: 'center', marginBottom: 24 }}>
              <Space size="middle">
                <Button 
                  type="primary"
                  size="large"
                  onClick={convertToHtml}
                  disabled={!selectedFile || loading}
                  loading={loading}
                >
                  {loading ? 'Đang chuyển đổi...' : 'Chuyển đổi sang HTML'}
                </Button>
                
                {htmlContent && (
                  <>
                    <Button 
                      icon={<DownloadOutlined />}
                      size="large"
                      onClick={downloadHtml}
                    >
                      Tải xuống HTML
                    </Button>
                    <Button 
                      icon={<CopyOutlined />}
                      size="large"
                      onClick={copyToClipboard}
                    >
                      Sao chép HTML
                    </Button>
                  </>
                )}
              </Space>
            </div>

            {loading && (
              <div style={{ textAlign: 'center', padding: 40 }}>
                <Spin size="large" />
                <div style={{ marginTop: 16 }}>
                  <Text type="secondary">Đang xử lý file Word...</Text>
                </div>
              </div>
            )}

            {htmlContent && (
              <Card>
                <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                  <BorderOutlined />
                  <Text>Hiển thị border cho tất cả table cells:</Text>
                  <Switch 
                    checked={forceBorders}
                    onChange={setForceBorders}
                    checkedChildren="Bật"
                    unCheckedChildren="Tắt"
                  />
                  <Tooltip title="Bật: Thêm border cho tất cả cells. Tắt: Sử dụng border chính xác từ Word document">
                    <InfoCircleOutlined style={{ color: '#1890ff' }} />
                  </Tooltip>
                </div>
                
                {customCSS && (
                  <div style={{ marginBottom: 16, fontSize: '12px', color: '#666' }}>
                    <Text type="secondary">
                      ✅ Đã phân tích {customCSS.split('\n').filter(line => line.trim()).length} border rules từ Word document
                    </Text>
                  </div>
                )}

                {tableOfContents.length > 0 && (
                  <div style={{ marginBottom: 16, fontSize: '12px', color: '#666' }}>
                    <Text type="secondary">
                      📋 Đã tạo mục lục với {tableOfContents.length} mục
                    </Text>
                  </div>
                )}
                
                <Tabs 
                  activeKey={activeTab} 
                  onChange={setActiveTab}
                  items={[
                    {
                      key: 'preview',
                      label: 'Xem trước',
                      children: (
                        <div className={`html-preview ${forceBorders ? 'force-borders' : ''}`}>
                          {/* Inject custom CSS từ Word structure */}
                          {customCSS && !forceBorders && (
                            <style dangerouslySetInnerHTML={{ __html: `.html-preview ${customCSS}` }} />
                          )}
                          <div dangerouslySetInnerHTML={{ 
                            __html: addHeadingIdsToHtml(htmlContent, tableOfContents)
                          }} />
                        </div>
                      )
                    },
                    {
                      key: 'html',
                      label: 'Mã HTML',
                      children: (
                        <div>
                          <div style={{ marginBottom: 8, textAlign: 'right' }}>
                            <Button 
                              icon={<CopyOutlined />}
                              size="small"
                              onClick={() => copyTabContent(htmlContent, 'Mã HTML')}
                            >
                              Copy HTML
                            </Button>
                          </div>
                          <pre style={{ 
                            maxHeight: 500, 
                            overflow: 'auto',
                            backgroundColor: '#f6f8fa',
                            padding: 16,
                            borderRadius: 6,
                            border: '1px solid #d0d7de'
                          }}>
                            {htmlContent}
                          </pre>
                        </div>
                      )
                    },
                    {
                      key: 'css',
                      label: 'CSS từ Word',
                      children: (
                        <div>
                          <div style={{ marginBottom: 8, textAlign: 'right' }}>
                            <Button 
                              icon={<CopyOutlined />}
                              size="small"
                              onClick={() => copyTabContent(customCSS || '/* Chưa có CSS được generate từ Word document */', 'CSS từ Word')}
                            >
                              Copy CSS
                            </Button>
                          </div>
                          <pre style={{ 
                            maxHeight: 500, 
                            overflow: 'auto',
                            backgroundColor: '#f6f8fa',
                            padding: 16,
                            borderRadius: 6,
                            border: '1px solid #d0d7de'
                          }}>
                            {customCSS || '/* Chưa có CSS được generate từ Word document */'}
                          </pre>
                        </div>
                      )
                    },
                    {
                      key: 'toc',
                      label: 'Mục lục Raw',
                      children: (
                        <div>
                          <div style={{ marginBottom: 8, textAlign: 'right' }}>
                            <Button 
                              icon={<CopyOutlined />}
                              size="small"
                              onClick={() => copyTabContent(JSON.stringify(tableOfContents, null, 2), 'Mục lục Raw JSON')}
                            >
                              Copy JSON
                            </Button>
                          </div>
                          <pre style={{ 
                            maxHeight: 500, 
                            overflow: 'auto',
                            backgroundColor: '#f6f8fa',
                            padding: 16,
                            borderRadius: 6,
                            border: '1px solid #d0d7de'
                          }}>
                            {JSON.stringify(tableOfContents, null, 2)}
                          </pre>
                        </div>
                      )
                    },
                    {
                      key: 'document-xml',
                      label: 'Document XML',
                      children: (
                        <div>
                          <div style={{ marginBottom: 8, textAlign: 'right' }}>
                            <Button 
                              icon={<CopyOutlined />}
                              size="small"
                              onClick={() => copyTabContent(rawXmlData?.document || '/* Chưa có Document XML */', 'Document XML')}
                            >
                              Copy XML
                            </Button>
                          </div>
                          <pre style={{ 
                            maxHeight: 500, 
                            overflow: 'auto',
                            backgroundColor: '#f6f8fa',
                            padding: 16,
                            borderRadius: 6,
                            border: '1px solid #d0d7de',
                            fontSize: '11px',
                            lineHeight: '1.4'
                          }}>
                            {rawXmlData?.document || '/* Chưa có Document XML */'}
                          </pre>
                        </div>
                      )
                    },
                    {
                      key: 'numbering-xml',
                      label: 'Numbering XML',
                      children: (
                        <div>
                          <div style={{ marginBottom: 8, textAlign: 'right' }}>
                            <Button 
                              icon={<CopyOutlined />}
                              size="small"
                              onClick={() => copyTabContent(rawXmlData?.numbering || '/* Chưa có Numbering XML - File không có numbering */', 'Numbering XML')}
                            >
                              Copy XML
                            </Button>
                          </div>
                          <pre style={{ 
                            maxHeight: 500, 
                            overflow: 'auto',
                            backgroundColor: '#f6f8fa',
                            padding: 16,
                            borderRadius: 6,
                            border: '1px solid #d0d7de',
                            fontSize: '11px',
                            lineHeight: '1.4'
                          }}>
                            {rawXmlData?.numbering || '/* Chưa có Numbering XML - File không có numbering */'}
                          </pre>
                        </div>
                      )
                    }
                  ]}
                />
              </Card>
            )}
          </div>
        </Content>
      </Layout>
    </Layout>
  );
}

export default App;
