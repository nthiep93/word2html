import React, { useState, useEffect } from 'react';
import { 
  Card, 
  Row, 
  Col, 
  Statistic, 
  Tag, 
  Typography, 
  List, 
  Progress, 
  Space,
  Collapse,
  Divider,
  Button,
  Tooltip,
  Badge
} from 'antd';
import { 
  FileTextOutlined,
  ClockCircleOutlined,
  EyeOutlined,
  HeartOutlined,
  BookOutlined,
  UserOutlined,
  EnvironmentOutlined,
  BankOutlined,
  CalendarOutlined,
  NumberOutlined,
  TagOutlined,
  DownloadOutlined,
  CopyOutlined
} from '@ant-design/icons';
import ContentAnalyzer, { ContentSummary as ContentSummaryType } from '../utils/contentAnalyzer';

const { Title, Text, Paragraph } = Typography;
const { Panel } = Collapse;

interface ContentSummaryProps {
  htmlContent: string;
  tableOfContents: any[];
  fileName: string;
}

export function ContentSummary({ htmlContent, tableOfContents, fileName }: ContentSummaryProps) {
  const [summary, setSummary] = useState<ContentSummaryType | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [analyzer] = useState(() => new ContentAnalyzer());

  useEffect(() => {
    const generateSummary = async () => {
      setLoading(true);
      try {
        // Add small delay to show loading state
        await new Promise(resolve => setTimeout(resolve, 500));
        
        const result = analyzer.analyzeContent(htmlContent, tableOfContents);
        setSummary(result);
      } catch (error) {
        console.error('Error generating summary:', error);
      } finally {
        setLoading(false);
      }
    };

    if (htmlContent) {
      generateSummary();
    }
  }, [htmlContent, tableOfContents, analyzer]);

  const exportSummary = () => {
    if (!summary) return;
    
    const summaryText = `
# Content Summary - ${fileName}

## Statistics
- Word Count: ${summary.statistics.wordCount}
- Reading Time: ${summary.statistics.readingTime} minutes
- Reading Level: ${summary.statistics.readingLevel}
- Sentiment: ${summary.sentiment.label} (${summary.sentiment.score})

## Main Points
${summary.mainPoints.map(point => `- ${point}`).join('\n')}

## Key Topics
${summary.keyTopics.map(topic => `- ${topic}`).join('\n')}

## Top Keywords
${summary.keywords.slice(0, 10).map(kw => `- ${kw.word} (${kw.frequency} times)`).join('\n')}

## Entities
- People: ${summary.entities.people.join(', ')}
- Places: ${summary.entities.places.join(', ')}
- Organizations: ${summary.entities.organizations.join(', ')}
`;

    const blob = new Blob([summaryText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName.replace(/\.[^/.]+$/, '')}_summary.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copySummary = () => {
    if (!summary) return;
    
    const summaryText = `Main Points:\n${summary.mainPoints.join('\n')}\n\nKey Topics:\n${summary.keyTopics.join(', ')}`;
    navigator.clipboard.writeText(summaryText);
  };

  const getSentimentColor = (label: string) => {
    switch (label) {
      case 'positive': return '#52c41a';
      case 'negative': return '#f5222d';
      default: return '#faad14';
    }
  };

  const getReadingLevelColor = (level: string) => {
    if (level.includes('Easy')) return '#52c41a';
    if (level.includes('Standard') || level.includes('Fairly')) return '#faad14';
    return '#f5222d';
  };

  if (loading) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Progress type="circle" percent={75} />
          <div style={{ marginTop: 16 }}>
            <Text>Đang phân tích nội dung...</Text>
          </div>
        </div>
      </Card>
    );
  }

  if (!summary) {
    return (
      <Card>
        <div style={{ textAlign: 'center', padding: '40px 0' }}>
          <Text type="secondary">Không thể tạo summary</Text>
        </div>
      </Card>
    );
  }

  return (
    <div>
      {/* Header with export buttons */}
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Title level={4} style={{ margin: 0 }}>📋 Content Summary</Title>
        <Space>
          <Button icon={<CopyOutlined />} onClick={copySummary} size="small">
            Copy Summary
          </Button>
          <Button icon={<DownloadOutlined />} onClick={exportSummary} size="small">
            Export Summary
          </Button>
        </Space>
      </div>

      {/* Statistics Overview */}
      <Card title="📊 Document Statistics" size="small" style={{ marginBottom: 16 }}>
        <Row gutter={16}>
          <Col span={6}>
            <Statistic
              title="Word Count"
              value={summary.statistics.wordCount}
              prefix={<FileTextOutlined />}
            />
          </Col>
          <Col span={6}>
            <Statistic
              title="Reading Time"
              value={summary.statistics.readingTime}
              suffix="min"
              prefix={<ClockCircleOutlined />}
            />
          </Col>
          <Col span={6}>
            <div>
              <Text type="secondary">Reading Level</Text>
              <div>
                <Tag color={getReadingLevelColor(summary.statistics.readingLevel)}>
                  {summary.statistics.readingLevel}
                </Tag>
              </div>
            </div>
          </Col>
          <Col span={6}>
            <div>
              <Text type="secondary">Sentiment</Text>
              <div>
                <Badge 
                  color={getSentimentColor(summary.sentiment.label)}
                  text={`${summary.sentiment.label} (${summary.sentiment.score})`}
                />
              </div>
            </div>
          </Col>
        </Row>
      </Card>

      {/* Main Points */}
      <Card title="🎯 Main Points" size="small" style={{ marginBottom: 16 }}>
        <List
          dataSource={summary.mainPoints}
          renderItem={(point, index) => (
            <List.Item>
              <div style={{ width: '100%' }}>
                <Badge count={index + 1} style={{ backgroundColor: '#1890ff' }} />
                <span style={{ marginLeft: 8 }}>{point}</span>
              </div>
            </List.Item>
          )}
        />
      </Card>

      {/* Key Topics */}
      <Card title="🏷️ Key Topics" size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          {summary.keyTopics.map((topic, index) => (
            <Tag 
              key={index} 
              color="blue" 
              style={{ margin: '2px' }}
            >
              {topic}
            </Tag>
          ))}
        </Space>
      </Card>

      {/* Collapsible Sections */}
      <Collapse ghost>
        {/* Keywords */}
        <Panel header="🔑 Top Keywords" key="keywords">
          <Row gutter={[16, 16]}>
            {summary.keywords.slice(0, 20).map((keyword, index) => (
              <Col span={8} key={index}>
                <Card size="small" bodyStyle={{ padding: '8px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text strong>{keyword.word}</Text>
                    <Space>
                      <Tag color="green">{keyword.frequency}</Tag>
                      <Progress 
                        percent={Math.round(keyword.importance * 100)} 
                        size="small" 
                        showInfo={false}
                        strokeColor="#1890ff"
                      />
                    </Space>
                  </div>
                </Card>
              </Col>
            ))}
          </Row>
        </Panel>

        {/* Entities */}
        <Panel header="👥 Named Entities" key="entities">
          <Row gutter={16}>
            <Col span={6}>
              <Card size="small" title={<><UserOutlined /> People</>}>
                <Space direction="vertical" size="small">
                  {summary.entities.people.slice(0, 10).map((person, index) => (
                    <Tag key={index} color="blue">{person}</Tag>
                  ))}
                  {summary.entities.people.length === 0 && <Text type="secondary">None found</Text>}
                </Space>
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small" title={<><EnvironmentOutlined /> Places</>}>
                <Space direction="vertical" size="small">
                  {summary.entities.places.slice(0, 10).map((place, index) => (
                    <Tag key={index} color="green">{place}</Tag>
                  ))}
                  {summary.entities.places.length === 0 && <Text type="secondary">None found</Text>}
                </Space>
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small" title={<><BankOutlined /> Organizations</>}>
                <Space direction="vertical" size="small">
                  {summary.entities.organizations.slice(0, 10).map((org, index) => (
                    <Tag key={index} color="orange">{org}</Tag>
                  ))}
                  {summary.entities.organizations.length === 0 && <Text type="secondary">None found</Text>}
                </Space>
              </Card>
            </Col>
            <Col span={6}>
              <Card size="small" title={<><CalendarOutlined /> Dates</>}>
                <Space direction="vertical" size="small">
                  {summary.entities.dates.slice(0, 10).map((date, index) => (
                    <Tag key={index} color="purple">{date}</Tag>
                  ))}
                  {summary.entities.dates.length === 0 && <Text type="secondary">None found</Text>}
                </Space>
              </Card>
            </Col>
          </Row>
        </Panel>

        {/* Document Structure */}
        <Panel header="📖 Document Structure" key="structure">
          <List
            dataSource={summary.structure.headings}
            renderItem={(heading, index) => (
              <List.Item>
                <List.Item.Meta
                  title={
                    <Space>
                      <Tag color={heading.level === 1 ? 'red' : heading.level === 2 ? 'orange' : 'blue'}>
                        H{heading.level}
                      </Tag>
                      {heading.text}
                    </Space>
                  }
                  description={heading.summary}
                />
              </List.Item>
            )}
          />
        </Panel>

        {/* Detailed Statistics */}
        <Panel header="📈 Detailed Statistics" key="detailed-stats">
          <Row gutter={16}>
            <Col span={12}>
              <List size="small">
                <List.Item>
                  <Text strong>Paragraphs:</Text> <Text>{summary.statistics.paragraphCount}</Text>
                </List.Item>
                <List.Item>
                  <Text strong>Sentences:</Text> <Text>{summary.statistics.sentenceCount}</Text>
                </List.Item>
                <List.Item>
                  <Text strong>Average words per sentence:</Text> 
                  <Text> {Math.round(summary.statistics.wordCount / summary.statistics.sentenceCount)}</Text>
                </List.Item>
                <List.Item>
                  <Text strong>Sentiment Score:</Text> 
                  <Text> {summary.sentiment.score} ({summary.sentiment.confidence.toFixed(2)} confidence)</Text>
                </List.Item>
              </List>
            </Col>
            <Col span={12}>
              <div>
                <Text strong>Readability Analysis:</Text>
                <div style={{ marginTop: 8 }}>
                  <Progress 
                    percent={summary.sentiment.label === 'positive' ? 80 : summary.sentiment.label === 'neutral' ? 60 : 40}
                    strokeColor={getSentimentColor(summary.sentiment.label)}
                    format={() => `${summary.sentiment.label}`}
                  />
                </div>
              </div>
            </Col>
          </Row>
        </Panel>
      </Collapse>
    </div>
  );
}