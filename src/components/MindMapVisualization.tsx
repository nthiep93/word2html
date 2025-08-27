import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button, Space, Typography, Slider, Switch, Select, Row, Col, Tooltip } from 'antd';
import { 
  ExpandOutlined, 
  CompressOutlined, 
  DownloadOutlined,
  ReloadOutlined,
  SettingOutlined,
  CameraOutlined
} from '@ant-design/icons';
import ForceGraph2D from 'react-force-graph-2d';
import ContentAnalyzer, { MindMapData } from '../utils/contentAnalyzer';

const { Title, Text } = Typography;
const { Option } = Select;

interface MindMapVisualizationProps {
  htmlContent: string;
  tableOfContents: any[];
  fileName: string;
  contentSummary?: any;
}

export function MindMapVisualization({ 
  htmlContent, 
  tableOfContents, 
  fileName,
  contentSummary 
}: MindMapVisualizationProps) {
  const [mindMapData, setMindMapData] = useState<MindMapData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [nodeSize, setNodeSize] = useState<number>(1);
  const [linkStrength, setLinkStrength] = useState<number>(0.2);
  const [chargeStrength, setChargeStrength] = useState<number>(-30);
  const [layoutMode, setLayoutMode] = useState<string>('force');
  
  const graphRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [analyzer] = useState(() => new ContentAnalyzer());

  useEffect(() => {
    const generateMindMap = async () => {
      setLoading(true);
      try {
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // If we don't have content summary, generate a simple analysis
        let summary = contentSummary;
        if (!summary) {
          summary = analyzer.analyzeContent(htmlContent, tableOfContents);
        }
        
        const mindMapData = analyzer.generateMindMap(htmlContent, tableOfContents, summary);
        setMindMapData(mindMapData);
      } catch (error) {
        console.error('Error generating mind map:', error);
      } finally {
        setLoading(false);
      }
    };

    if (htmlContent) {
      generateMindMap();
    }
  }, [htmlContent, tableOfContents, contentSummary, analyzer]);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({
          width: rect.width - 32,
          height: isFullscreen ? window.innerHeight - 200 : 600
        });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, [isFullscreen]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const resetGraph = () => {
    if (graphRef.current) {
      graphRef.current.zoomToFit(400);
    }
  };

  const exportAsImage = useCallback(() => {
    if (graphRef.current) {
      const canvas = graphRef.current.canvas();
      const link = document.createElement('a');
      link.download = `${fileName.replace(/\.[^/.]+$/, '')}_mindmap.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  }, [fileName]);

  const exportAsJSON = () => {
    if (mindMapData) {
      const blob = new Blob([JSON.stringify(mindMapData, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fileName.replace(/\.[^/.]+$/, '')}_mindmap.json`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };

  const getNodeColor = (node: any) => {
    switch (node.type) {
      case 'root': return '#1890ff';
      case 'heading': return '#52c41a';
      case 'concept': return '#faad14';
      case 'keyword': return '#f5222d';
      default: return '#d9d9d9';
    }
  };

  const handleNodeClick = (node: any) => {
    // Zoom to node
    if (graphRef.current) {
      graphRef.current.centerAt(node.x, node.y, 1000);
      graphRef.current.zoom(3, 2000);
    }
  };

  const handleNodeHover = (node: any) => {
    if (node) {
      // Highlight connected nodes
      if (graphRef.current) {
        const connectedNodes = new Set();
        mindMapData?.links.forEach(link => {
          if (link.source === node.id) connectedNodes.add(link.target);
          if (link.target === node.id) connectedNodes.add(link.source);
        });
        
        // Update node colors for highlighting
        mindMapData?.nodes.forEach(n => {
          n.color = connectedNodes.has(n.id) || n.id === node.id 
            ? getNodeColor(n) 
            : '#d9d9d9';
        });
      }
    }
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: '48px', marginBottom: 16 }}>🧠</div>
          <Text>Đang tạo mind map...</Text>
        </div>
      </Card>
    );
  }

  if (!mindMapData) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Text type="secondary">Không thể tạo mind map</Text>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {/* Header Controls */}
      <div style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col flex="auto">
            <Title level={4} style={{ margin: 0 }}>🧠 Mind Map Visualization</Title>
            <Text type="secondary">
              {mindMapData.nodes.length} nodes, {mindMapData.links.length} connections
            </Text>
          </Col>
          <Col>
            <Space>
              <Button 
                icon={isFullscreen ? <CompressOutlined /> : <ExpandOutlined />} 
                onClick={toggleFullscreen}
                size="small"
              >
                {isFullscreen ? 'Exit' : 'Fullscreen'}
              </Button>
              <Button icon={<ReloadOutlined />} onClick={resetGraph} size="small">
                Reset View
              </Button>
              <Button icon={<CameraOutlined />} onClick={exportAsImage} size="small">
                Export PNG
              </Button>
              <Button icon={<DownloadOutlined />} onClick={exportAsJSON} size="small">
                Export JSON
              </Button>
            </Space>
          </Col>
        </Row>
      </div>

      {/* Settings Panel */}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col span={4}>
            <div>
              <Text strong>Node Size:</Text>
              <Slider
                min={0.5}
                max={3}
                step={0.1}
                value={nodeSize}
                onChange={setNodeSize}
                tooltip={{ formatter: (value) => `${value}x` }}
              />
            </div>
          </Col>
          <Col span={4}>
            <div>
              <Text strong>Link Strength:</Text>
              <Slider
                min={0.1}
                max={1}
                step={0.1}
                value={linkStrength}
                onChange={setLinkStrength}
                tooltip={{ formatter: (value) => `${value}` }}
              />
            </div>
          </Col>
          <Col span={4}>
            <div>
              <Text strong>Repulsion:</Text>
              <Slider
                min={-100}
                max={-10}
                step={5}
                value={chargeStrength}
                onChange={setChargeStrength}
                tooltip={{ formatter: (value) => `${value}` }}
              />
            </div>
          </Col>
          <Col span={4}>
            <Space direction="vertical">
              <Text strong>Show Labels:</Text>
              <Switch checked={showLabels} onChange={setShowLabels} size="small" />
            </Space>
          </Col>
          <Col span={4}>
            <Space direction="vertical">
              <Text strong>Layout:</Text>
              <Select value={layoutMode} onChange={setLayoutMode} size="small" style={{ width: '100%' }}>
                <Option value="force">Force Directed</Option>
                <Option value="radial">Radial</Option>
                <Option value="hierarchical">Hierarchical</Option>
              </Select>
            </Space>
          </Col>
          <Col span={4}>
            <div style={{ textAlign: 'right' }}>
              <Space direction="vertical" size="small">
                <div><span style={{ color: '#1890ff', fontSize: '12px' }}>●</span> Root</div>
                <div><span style={{ color: '#52c41a', fontSize: '12px' }}>●</span> Headings</div>
                <div><span style={{ color: '#faad14', fontSize: '12px' }}>●</span> Concepts</div>
                <div><span style={{ color: '#f5222d', fontSize: '12px' }}>●</span> Keywords</div>
              </Space>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Mind Map Canvas */}
      <Card 
        style={{ 
          height: isFullscreen ? 'calc(100vh - 250px)' : '650px',
          overflow: 'hidden'
        }}
        bodyStyle={{ padding: 8 }}
        ref={containerRef}
      >
        <ForceGraph2D
          ref={graphRef}
          graphData={mindMapData}
          width={dimensions.width}
          height={dimensions.height}
          nodeLabel={(node: any) => `
            <div style="background: rgba(0,0,0,0.8); color: white; padding: 8px; border-radius: 4px; font-size: 12px; max-width: 200px;">
              <strong>${node.name}</strong><br/>
              Type: ${node.type}<br/>
              Value: ${node.val}
            </div>
          `}
          nodeVal={(node: any) => node.val * nodeSize}
          nodeColor={getNodeColor}
          nodeCanvasObject={(node: any, ctx: CanvasRenderingContext2D, globalScale: number) => {
            if (!showLabels || globalScale < 0.5) return;
            
            const label = node.name;
            const fontSize = Math.min(12 / globalScale, 8);
            ctx.font = `${fontSize}px Arial`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#333';
            
            // Background for text
            const textWidth = ctx.measureText(label).width;
            const textHeight = fontSize;
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillRect(
              node.x - textWidth / 2 - 2,
              node.y + node.val * nodeSize + 2,
              textWidth + 4,
              textHeight + 4
            );
            
            // Text
            ctx.fillStyle = '#333';
            ctx.fillText(label, node.x, node.y + node.val * nodeSize + fontSize / 2 + 4);
          }}
          linkDirectionalArrowLength={3.5}
          linkDirectionalArrowRelPos={1}
          linkWidth={(link: any) => Math.sqrt(link.value)}
          linkColor={() => '#999'}
          onNodeClick={handleNodeClick}
          onNodeHover={handleNodeHover}
          d3AlphaDecay={0.02}
          d3VelocityDecay={0.3}
          cooldownTicks={100}
          onEngineStop={() => graphRef.current?.zoomToFit(400)}
        />
      </Card>

      {/* Node Statistics */}
      <Card title="📊 Mind Map Statistics" size="small" style={{ marginTop: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <div>
              <Text strong>Total Nodes:</Text>
              <div style={{ fontSize: '24px', color: '#1890ff' }}>
                {mindMapData.nodes.length}
              </div>
            </div>
          </Col>
          <Col span={6}>
            <div>
              <Text strong>Total Links:</Text>
              <div style={{ fontSize: '24px', color: '#52c41a' }}>
                {mindMapData.links.length}
              </div>
            </div>
          </Col>
          <Col span={6}>
            <div>
              <Text strong>Headings:</Text>
              <div style={{ fontSize: '24px', color: '#faad14' }}>
                {mindMapData.nodes.filter(n => n.type === 'heading').length}
              </div>
            </div>
          </Col>
          <Col span={6}>
            <div>
              <Text strong>Keywords:</Text>
              <div style={{ fontSize: '24px', color: '#f5222d' }}>
                {mindMapData.nodes.filter(n => n.type === 'keyword').length}
              </div>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Instructions */}
      <Card title="💡 How to Use" size="small" style={{ marginTop: 16 }}>
        <Space direction="vertical">
          <Text>• <strong>Click nodes</strong> to zoom and center on them</Text>
          <Text>• <strong>Drag nodes</strong> to rearrange the layout</Text>
          <Text>• <strong>Scroll</strong> to zoom in/out</Text>
          <Text>• <strong>Hover nodes</strong> to see details and highlight connections</Text>
          <Text>• Use controls above to adjust visualization settings</Text>
        </Space>
      </Card>
    </div>
  );
}