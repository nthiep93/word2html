import React from 'react';
import { Layout, Menu, Button, Divider, Typography, Empty } from 'antd';
import { MenuOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { TableOfContentsItem } from '../types';

const { Sider } = Layout;
const { Title } = Typography;

interface TableOfContentsProps {
  tableOfContents: TableOfContentsItem[];
  visible: boolean;
  onToggleVisibility: () => void;
  onScrollToHeading: (headingId: string) => void;
  width?: number;
}

export function TableOfContents({ 
  tableOfContents, 
  visible, 
  onToggleVisibility, 
  onScrollToHeading,
  width = 300 
}: TableOfContentsProps) {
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
            fontWeight: heading.level === 1 ? 'bold' : 'normal',
            cursor: 'pointer'
          }}
          onClick={() => onScrollToHeading(heading.id)}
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

  if (tableOfContents.length === 0) {
    return null;
  }

  return (
    <Sider
      width={width}
      style={{
        background: '#fff',
        borderRight: '1px solid #f0f0f0',
        overflow: 'auto',
        height: '100vh',
        position: 'fixed',
        left: visible ? 0 : -width,
        transition: 'left 0.3s ease',
        zIndex: 1000
      }}
    >
      <div style={{ padding: '16px' }}>
        <div style={{ 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'space-between', 
          marginBottom: 16 
        }}>
          <Title level={4} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <UnorderedListOutlined />
            Mục lục
          </Title>
          <Button 
            type="text" 
            size="small"
            icon={<MenuOutlined />}
            onClick={onToggleVisibility}
          />
        </div>
        <Divider style={{ margin: '8px 0 16px 0' }} />
        {renderTableOfContents()}
      </div>
    </Sider>
  );
}