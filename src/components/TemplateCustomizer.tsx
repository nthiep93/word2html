import React, { useState, useCallback } from 'react';
import { 
  Card, 
  Space, 
  Button, 
  Input, 
  Select, 
  ColorPicker, 
  Slider, 
  Typography, 
  Tabs,
  Divider,
  Switch,
  InputNumber,
  Row,
  Col,
  message
} from 'antd';
import { SaveOutlined, UndoOutlined, EyeOutlined, DownloadOutlined } from '@ant-design/icons';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { STORAGE_KEYS } from '../constants';

const { TextArea } = Input;
const { Text, Title } = Typography;

interface CSSTemplate {
  id: string;
  name: string;
  description: string;
  css: string;
  settings: {
    fontFamily: string;
    fontSize: number;
    lineHeight: number;
    margins: {
      top: number;
      right: number;
      bottom: number;
      left: number;
    };
    colors: {
      text: string;
      background: string;
      border: string;
      heading: string;
    };
    table: {
      borderWidth: number;
      cellPadding: number;
      headerBackground: string;
      stripedRows: boolean;
    };
    headings: {
      h1Size: number;
      h2Size: number;
      h3Size: number;
      fontWeight: number;
      marginTop: number;
      marginBottom: number;
    };
  };
}

const DEFAULT_TEMPLATE: CSSTemplate = {
  id: 'default',
  name: 'Mặc định',
  description: 'Template mặc định với style cơ bản',
  css: '',
  settings: {
    fontFamily: 'Arial, sans-serif',
    fontSize: 14,
    lineHeight: 1.6,
    margins: { top: 40, right: 40, bottom: 40, left: 40 },
    colors: {
      text: '#333333',
      background: '#ffffff',
      border: '#d9d9d9',
      heading: '#1890ff'
    },
    table: {
      borderWidth: 1,
      cellPadding: 8,
      headerBackground: '#fafafa',
      stripedRows: true
    },
    headings: {
      h1Size: 28,
      h2Size: 24,
      h3Size: 20,
      fontWeight: 600,
      marginTop: 24,
      marginBottom: 16
    }
  }
};

interface TemplateCustomizerProps {
  onTemplateChange: (css: string) => void;
  currentCSS?: string;
}

export function TemplateCustomizer({ onTemplateChange, currentCSS = '' }: TemplateCustomizerProps) {
  const [templates, setTemplates] = useLocalStorage<CSSTemplate[]>(STORAGE_KEYS.TEMPLATES, [DEFAULT_TEMPLATE]);
  const [currentTemplate, setCurrentTemplate] = useState<CSSTemplate>(DEFAULT_TEMPLATE);
  const [activeTab, setActiveTab] = useState<string>('typography');
  const [previewMode, setPreviewMode] = useState<boolean>(false);

  // Generate CSS from template settings
  const generateCSS = useCallback((template: CSSTemplate): string => {
    const { settings } = template;
    
    return `
/* Document styles */
body {
  font-family: ${settings.fontFamily};
  font-size: ${settings.fontSize}px;
  line-height: ${settings.lineHeight};
  color: ${settings.colors.text};
  background-color: ${settings.colors.background};
  margin: ${settings.margins.top}px ${settings.margins.right}px ${settings.margins.bottom}px ${settings.margins.left}px;
}

/* Heading styles */
h1, h2, h3, h4, h5, h6 {
  color: ${settings.colors.heading};
  font-weight: ${settings.headings.fontWeight};
  margin-top: ${settings.headings.marginTop}px;
  margin-bottom: ${settings.headings.marginBottom}px;
}

h1 { font-size: ${settings.headings.h1Size}px; }
h2 { font-size: ${settings.headings.h2Size}px; }
h3 { font-size: ${settings.headings.h3Size}px; }
h4 { font-size: ${Math.max(settings.headings.h3Size - 2, 16)}px; }
h5 { font-size: ${Math.max(settings.headings.h3Size - 4, 14)}px; }
h6 { font-size: ${Math.max(settings.headings.h3Size - 6, 12)}px; }

/* Table styles */
table {
  border-collapse: collapse;
  width: 100%;
  margin: 16px 0;
  border: ${settings.table.borderWidth}px solid ${settings.colors.border};
}

table td, table th {
  padding: ${settings.table.cellPadding}px;
  text-align: left;
  border: ${settings.table.borderWidth}px solid ${settings.colors.border};
}

table th {
  background-color: ${settings.table.headerBackground};
  font-weight: 600;
}

${settings.table.stripedRows ? `
table tr:nth-child(even) {
  background-color: rgba(0, 0, 0, 0.02);
}
` : ''}

/* Paragraph styles */
p {
  margin-bottom: 16px;
}

/* List styles */
ul, ol {
  margin-bottom: 16px;
  padding-left: 24px;
}

li {
  margin-bottom: 4px;
}

/* Image styles */
img {
  max-width: 100%;
  height: auto;
  border-radius: 4px;
  margin: 16px 0;
}

/* Custom CSS */
${template.css}
`;
  }, []);

  // Update template settings
  const updateTemplate = useCallback((path: string[], value: any) => {
    setCurrentTemplate(prev => {
      const updated = { ...prev };
      let current = updated.settings as any;
      
      // Navigate to the nested property
      for (let i = 0; i < path.length - 1; i++) {
        current = current[path[i]];
      }
      
      // Set the final value
      current[path[path.length - 1]] = value;
      
      return updated;
    });
  }, []);

  // Apply template
  const applyTemplate = useCallback(() => {
    const css = generateCSS(currentTemplate);
    onTemplateChange(css);
    message.success('Đã áp dụng template!');
  }, [currentTemplate, generateCSS, onTemplateChange]);

  // Save template
  const saveTemplate = useCallback(() => {
    const newTemplate = {
      ...currentTemplate,
      id: Date.now().toString(),
      css: generateCSS(currentTemplate)
    };
    
    setTemplates(prev => [...prev, newTemplate]);
    message.success('Đã lưu template!');
  }, [currentTemplate, generateCSS, setTemplates]);

  // Load template
  const loadTemplate = useCallback((templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setCurrentTemplate(template);
      message.success('Đã tải template!');
    }
  }, [templates]);

  // Reset to default
  const resetToDefault = useCallback(() => {
    setCurrentTemplate(DEFAULT_TEMPLATE);
    message.info('Đã reset về mặc định');
  }, []);

  const tabItems = [
    {
      key: 'typography',
      label: 'Typography',
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={12}>
              <Text strong>Font family:</Text>
              <Select
                style={{ width: '100%' }}
                value={currentTemplate.settings.fontFamily}
                onChange={(value) => updateTemplate(['fontFamily'], value)}
                options={[
                  { label: 'Arial', value: 'Arial, sans-serif' },
                  { label: 'Times New Roman', value: 'Times New Roman, serif' },
                  { label: 'Georgia', value: 'Georgia, serif' },
                  { label: 'Helvetica', value: 'Helvetica, sans-serif' },
                  { label: 'Courier New', value: 'Courier New, monospace' }
                ]}
              />
            </Col>
            <Col span={12}>
              <Text strong>Font size:</Text>
              <InputNumber
                style={{ width: '100%' }}
                min={10}
                max={24}
                value={currentTemplate.settings.fontSize}
                onChange={(value) => updateTemplate(['fontSize'], value || 14)}
                addonAfter="px"
              />
            </Col>
          </Row>
          
          <div>
            <Text strong>Line height:</Text>
            <Slider
              min={1}
              max={2.5}
              step={0.1}
              value={currentTemplate.settings.lineHeight}
              onChange={(value) => updateTemplate(['lineHeight'], value)}
            />
          </div>
        </Space>
      )
    },
    {
      key: 'colors',
      label: 'Colors',
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={12}>
              <Text strong>Text color:</Text>
              <ColorPicker
                value={currentTemplate.settings.colors.text}
                onChange={(color) => updateTemplate(['colors', 'text'], color.toHexString())}
              />
            </Col>
            <Col span={12}>
              <Text strong>Background color:</Text>
              <ColorPicker
                value={currentTemplate.settings.colors.background}
                onChange={(color) => updateTemplate(['colors', 'background'], color.toHexString())}
              />
            </Col>
          </Row>
          
          <Row gutter={16}>
            <Col span={12}>
              <Text strong>Border color:</Text>
              <ColorPicker
                value={currentTemplate.settings.colors.border}
                onChange={(color) => updateTemplate(['colors', 'border'], color.toHexString())}
              />
            </Col>
            <Col span={12}>
              <Text strong>Heading color:</Text>
              <ColorPicker
                value={currentTemplate.settings.colors.heading}
                onChange={(color) => updateTemplate(['colors', 'heading'], color.toHexString())}
              />
            </Col>
          </Row>
        </Space>
      )
    },
    {
      key: 'headings',
      label: 'Headings',
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Row gutter={16}>
            <Col span={8}>
              <Text strong>H1 size:</Text>
              <InputNumber
                style={{ width: '100%' }}
                min={16}
                max={48}
                value={currentTemplate.settings.headings.h1Size}
                onChange={(value) => updateTemplate(['headings', 'h1Size'], value || 28)}
                addonAfter="px"
              />
            </Col>
            <Col span={8}>
              <Text strong>H2 size:</Text>
              <InputNumber
                style={{ width: '100%' }}
                min={14}
                max={36}
                value={currentTemplate.settings.headings.h2Size}
                onChange={(value) => updateTemplate(['headings', 'h2Size'], value || 24)}
                addonAfter="px"
              />
            </Col>
            <Col span={8}>
              <Text strong>H3 size:</Text>
              <InputNumber
                style={{ width: '100%' }}
                min={12}
                max={28}
                value={currentTemplate.settings.headings.h3Size}
                onChange={(value) => updateTemplate(['headings', 'h3Size'], value || 20)}
                addonAfter="px"
              />
            </Col>
          </Row>
          
          <Row gutter={16}>
            <Col span={12}>
              <Text strong>Font weight:</Text>
              <Select
                style={{ width: '100%' }}
                value={currentTemplate.settings.headings.fontWeight}
                onChange={(value) => updateTemplate(['headings', 'fontWeight'], value)}
                options={[
                  { label: 'Normal (400)', value: 400 },
                  { label: 'Medium (500)', value: 500 },
                  { label: 'Semi-bold (600)', value: 600 },
                  { label: 'Bold (700)', value: 700 }
                ]}
              />
            </Col>
          </Row>
        </Space>
      )
    },
    {
      key: 'custom',
      label: 'Custom CSS',
      children: (
        <Space direction="vertical" size="middle" style={{ width: '100%' }}>
          <Text strong>Custom CSS:</Text>
          <TextArea
            rows={10}
            value={currentTemplate.css}
            onChange={(e) => setCurrentTemplate(prev => ({ ...prev, css: e.target.value }))}
            placeholder="Thêm CSS tùy chỉnh..."
            style={{ fontFamily: 'monospace' }}
          />
        </Space>
      )
    }
  ];

  return (
    <Card title="Template Customizer">
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {/* Template selector */}
        <div>
          <Text strong>Chọn template:</Text>
          <Select
            style={{ width: '100%', marginTop: 8 }}
            value={currentTemplate.id}
            onChange={loadTemplate}
            options={templates.map(t => ({ label: t.name, value: t.id }))}
          />
        </div>

        <Divider />

        {/* Template settings */}
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />

        <Divider />

        {/* Controls */}
        <Row gutter={16}>
          <Col span={6}>
            <Button 
              type="primary" 
              icon={<EyeOutlined />}
              onClick={applyTemplate}
              block
            >
              Áp dụng
            </Button>
          </Col>
          <Col span={6}>
            <Button 
              icon={<SaveOutlined />}
              onClick={saveTemplate}
              block
            >
              Lưu
            </Button>
          </Col>
          <Col span={6}>
            <Button 
              icon={<UndoOutlined />}
              onClick={resetToDefault}
              block
            >
              Reset
            </Button>
          </Col>
          <Col span={6}>
            <Button 
              icon={<DownloadOutlined />}
              onClick={() => {
                const css = generateCSS(currentTemplate);
                const blob = new Blob([css], { type: 'text/css' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${currentTemplate.name.replace(/\s+/g, '_')}.css`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              block
            >
              Xuất CSS
            </Button>
          </Col>
        </Row>

        {/* Preview mode toggle */}
        <div style={{ textAlign: 'center' }}>
          <Switch
            checked={previewMode}
            onChange={setPreviewMode}
            checkedChildren="Preview ON"
            unCheckedChildren="Preview OFF"
          />
        </div>

        {/* Preview */}
        {previewMode && (
          <Card title="Preview" size="small">
            <div style={{ ...generateCSSObject(currentTemplate), padding: 16, minHeight: 200 }}>
              <h1>Heading 1 Example</h1>
              <h2>Heading 2 Example</h2>
              <h3>Heading 3 Example</h3>
              <p>This is a paragraph example with some <strong>bold text</strong> and <em>italic text</em>.</p>
              <table>
                <thead>
                  <tr>
                    <th>Header 1</th>
                    <th>Header 2</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Cell 1</td>
                    <td>Cell 2</td>
                  </tr>
                  <tr>
                    <td>Cell 3</td>
                    <td>Cell 4</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </Space>
    </Card>
  );
}

// Helper function to convert CSS string to React style object for preview
function generateCSSObject(template: CSSTemplate) {
  const { settings } = template;
  return {
    fontFamily: settings.fontFamily,
    fontSize: settings.fontSize,
    lineHeight: settings.lineHeight,
    color: settings.colors.text,
    backgroundColor: settings.colors.background,
  };
}