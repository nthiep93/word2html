import React, { useState, lazy, Suspense } from 'react';
import { Card, Tabs, Button, Switch, Tooltip, Typography, Space, Spin } from 'antd';
import { 
  CopyOutlined, 
  BorderOutlined, 
  InfoCircleOutlined,
  DownloadOutlined,
  FilePdfOutlined
} from '@ant-design/icons';
import { ConvertedFile, ActiveTab } from '../types';
import { useFileExport } from '../hooks/useFileExport';
import { useEnhancedExport } from '../hooks/useEnhancedExport';

// Lazy load the new components for better performance
const ContentSummary = lazy(() => import('./ContentSummary').then(module => ({ default: module.ContentSummary })));
const MindMapVisualization = lazy(() => import('./MindMapVisualization').then(module => ({ default: module.MindMapVisualization })));

const { Text } = Typography;

interface ConversionResultsProps {
  file: ConvertedFile;
  forceBorders: boolean;
  onForceBordersChange: (value: boolean) => void;
  onAddHeadingIds: (html: string) => string;
}

export function ConversionResults({ 
  file, 
  forceBorders, 
  onForceBordersChange,
  onAddHeadingIds 
}: ConversionResultsProps) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('preview');
  const { downloadHtml, downloadPDF } = useFileExport();
  const { exportSummaryReport, exportMindMapData, exportCombinedReport } = useEnhancedExport();

  const copyToClipboard = (content: string, name: string) => {
    navigator.clipboard.writeText(content).then(() => {
      // Using Ant Design's message - should be imported globally
      console.log(`${name} đã được sao chép vào clipboard!`);
    }).catch(() => {
      console.error('Không thể sao chép vào clipboard!');
    });
  };

  const tabItems = [
    {
      key: 'preview',
      label: 'Xem trước',
      children: (
        <div className={`html-preview ${forceBorders ? 'force-borders' : ''}`}>
          {file.customCSS && !forceBorders && (
            <style dangerouslySetInnerHTML={{ __html: `.html-preview ${file.customCSS}` }} />
          )}
          <div dangerouslySetInnerHTML={{ 
            __html: onAddHeadingIds(file.htmlContent)
          }} />
        </div>
      )
    },
    {
      key: 'summary',
      label: '📋 Summary',
      children: (
        <Suspense fallback={<Spin size="large" style={{ display: 'block', textAlign: 'center', padding: '50px 0' }} />}>
          <ContentSummary 
            htmlContent={file.htmlContent}
            tableOfContents={file.tableOfContents}
            fileName={file.name}
          />
        </Suspense>
      )
    },
    {
      key: 'mindmap',
      label: '🧠 Mind Map',
      children: (
        <Suspense fallback={<Spin size="large" style={{ display: 'block', textAlign: 'center', padding: '50px 0' }} />}>
          <MindMapVisualization
            htmlContent={file.htmlContent}
            tableOfContents={file.tableOfContents}
            fileName={file.name}
          />
        </Suspense>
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
              onClick={() => copyToClipboard(file.htmlContent, 'Mã HTML')}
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
            {file.htmlContent}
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
              onClick={() => copyToClipboard(file.customCSS || '/* Chưa có CSS */', 'CSS từ Word')}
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
            {file.customCSS || '/* Chưa có CSS được generate từ Word document */'}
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
              onClick={() => copyToClipboard(JSON.stringify(file.tableOfContents, null, 2), 'Mục lục Raw JSON')}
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
            {JSON.stringify(file.tableOfContents, null, 2)}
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
              onClick={() => copyToClipboard(file.rawXmlData?.document || '/* Chưa có Document XML */', 'Document XML')}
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
            {file.rawXmlData?.document || '/* Chưa có Document XML */'}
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
              onClick={() => copyToClipboard(file.rawXmlData?.numbering || '/* Chưa có Numbering XML */', 'Numbering XML')}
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
            {file.rawXmlData?.numbering || '/* Chưa có Numbering XML - File không có numbering */'}
          </pre>
        </div>
      )
    }
  ];

  return (
    <Card>
      <div style={{ marginBottom: 16 }}>
        {/* Controls */}
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <BorderOutlined />
            <Text>Hiển thị border cho tất cả table cells:</Text>
            <Switch 
              checked={forceBorders}
              onChange={onForceBordersChange}
              checkedChildren="Bật"
              unCheckedChildren="Tắt"
            />
            <Tooltip title="Bật: Thêm border cho tất cả cells. Tắt: Sử dụng border chính xác từ Word document">
              <InfoCircleOutlined style={{ color: '#1890ff' }} />
            </Tooltip>
          </div>

          {/* Export buttons */}
          <Space wrap>
            <Button 
              icon={<DownloadOutlined />}
              onClick={() => downloadHtml(file)}
            >
              Tải HTML
            </Button>
            <Button 
              icon={<FilePdfOutlined />}
              onClick={() => downloadPDF(file)}
            >
              Xuất PDF
            </Button>
            <Button 
              icon={<CopyOutlined />}
              onClick={() => copyToClipboard(file.htmlContent, 'HTML')}
            >
              Sao chép HTML
            </Button>
            <Button 
              icon={<DownloadOutlined />}
              onClick={() => exportSummaryReport(file, 'html')}
              type="dashed"
            >
              📋 Export Summary
            </Button>
            <Button 
              icon={<DownloadOutlined />}
              onClick={() => exportMindMapData(file, 'json')}
              type="dashed"
            >
              🧠 Export Mind Map
            </Button>
            <Button 
              icon={<DownloadOutlined />}
              onClick={() => exportCombinedReport(file)}
              type="dashed"
            >
              📊 Complete Analysis
            </Button>
          </Space>

          {/* Info */}
          <Space direction="vertical" size={4}>
            {file.customCSS && (
              <Text type="secondary" style={{ fontSize: '12px' }}>
                ✅ Đã phân tích {file.customCSS.split('\n').filter(line => line.trim()).length} border rules từ Word document
              </Text>
            )}
            {file.tableOfContents.length > 0 && (
              <Text type="secondary" style={{ fontSize: '12px' }}>
                📋 Đã tạo mục lục với {file.tableOfContents.length} mục
              </Text>
            )}
          </Space>
        </Space>
      </div>
      
      <Tabs 
        activeKey={activeTab} 
        onChange={(key) => setActiveTab(key as ActiveTab)}
        items={tabItems}
      />
    </Card>
  );
}