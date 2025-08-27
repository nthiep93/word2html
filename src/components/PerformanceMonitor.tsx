import React, { useEffect, useState } from 'react';
import { Card, Statistic, Row, Col, Typography, Progress } from 'antd';
import { ClockCircleOutlined, FileOutlined, WarningOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface PerformanceMetrics {
  convertTime: number;
  fileSize: number;
  memoryUsage: number;
  processingSpeed: number; // files per second
  errorCount: number;
}

interface PerformanceMonitorProps {
  visible: boolean;
  metrics: PerformanceMetrics;
}

export function PerformanceMonitor({ visible, metrics }: PerformanceMonitorProps) {
  const [navigationTiming, setNavigationTiming] = useState<any>(null);

  useEffect(() => {
    if (visible && window.performance) {
      const timing = window.performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      setNavigationTiming(timing);
    }
  }, [visible]);

  if (!visible) return null;

  const getPerformanceColor = (value: number, thresholds: { good: number; fair: number }): "success" | "normal" | "active" | "exception" => {
    if (value <= thresholds.good) return 'success';
    if (value <= thresholds.fair) return 'normal';
    return 'exception';
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <Card title="Performance Monitor" size="small" style={{ marginTop: 16 }}>
      <Row gutter={16}>
        <Col span={6}>
          <Statistic
            title="Convert Time"
            value={metrics.convertTime}
            suffix="ms"
            prefix={<ClockCircleOutlined />}
            valueStyle={{ 
              color: metrics.convertTime < 1000 ? '#3f8600' : 
                     metrics.convertTime < 3000 ? '#faad14' : '#cf1322' 
            }}
          />
        </Col>
        <Col span={6}>
          <Statistic
            title="File Size"
            value={formatFileSize(metrics.fileSize)}
            prefix={<FileOutlined />}
          />
        </Col>
        <Col span={6}>
          <Statistic
            title="Processing Speed"
            value={metrics.processingSpeed.toFixed(2)}
            suffix="files/s"
            valueStyle={{ 
              color: metrics.processingSpeed > 0.5 ? '#3f8600' : '#faad14' 
            }}
          />
        </Col>
        <Col span={6}>
          <Statistic
            title="Errors"
            value={metrics.errorCount}
            prefix={<WarningOutlined />}
            valueStyle={{ 
              color: metrics.errorCount === 0 ? '#3f8600' : '#cf1322' 
            }}
          />
        </Col>
      </Row>

      {navigationTiming && (
        <div style={{ marginTop: 16 }}>
          <Text strong>Page Load Performance:</Text>
          <Row gutter={16} style={{ marginTop: 8 }}>
            <Col span={8}>
              <div>
                <Text type="secondary">DOM Content Loaded:</Text>
                <Progress 
                  percent={Math.min((navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart) / 30, 100)}
                  size="small"
                  status={getPerformanceColor(
                    navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart,
                    { good: 1000, fair: 2000 }
                  )}
                />
                <Text code>{navigationTiming.domContentLoadedEventEnd - navigationTiming.navigationStart}ms</Text>
              </div>
            </Col>
            <Col span={8}>
              <div>
                <Text type="secondary">Load Complete:</Text>
                <Progress 
                  percent={Math.min((navigationTiming.loadEventEnd - navigationTiming.navigationStart) / 50, 100)}
                  size="small"
                  status={getPerformanceColor(
                    navigationTiming.loadEventEnd - navigationTiming.navigationStart,
                    { good: 2000, fair: 4000 }
                  )}
                />
                <Text code>{navigationTiming.loadEventEnd - navigationTiming.navigationStart}ms</Text>
              </div>
            </Col>
            <Col span={8}>
              <div>
                <Text type="secondary">Memory Usage:</Text>
                <Progress 
                  percent={Math.min(metrics.memoryUsage / 1000000, 100)} // Assuming max 100MB
                  size="small"
                  status={getPerformanceColor(metrics.memoryUsage, { good: 50000000, fair: 100000000 })}
                />
                <Text code>{formatFileSize(metrics.memoryUsage)}</Text>
              </div>
            </Col>
          </Row>
        </div>
      )}
    </Card>
  );
}