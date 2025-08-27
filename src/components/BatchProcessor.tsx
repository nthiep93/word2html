import React, { useState } from 'react';
import { Card, List, Progress, Button, Space, Typography, Tag } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, DownloadOutlined } from '@ant-design/icons';
import { ConvertedFile } from '../types';
import { useWordConverter } from '../hooks/useWordConverter';
import { useFileExport } from '../hooks/useFileExport';

const { Title, Text } = Typography;

interface BatchProcessorProps {
  files: File[];
  onFilesProcessed: (files: ConvertedFile[]) => void;
}

interface ProcessingStatus {
  [key: string]: 'pending' | 'processing' | 'completed' | 'error';
}

export function BatchProcessor({ files, onFilesProcessed }: BatchProcessorProps) {
  const [processing, setProcessing] = useState(false);
  const [processedFiles, setProcessedFiles] = useState<ConvertedFile[]>([]);
  const [processingStatus, setProcessingStatus] = useState<ProcessingStatus>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const { convertFile } = useWordConverter();
  const { downloadHtml, downloadPDF } = useFileExport();

  const startBatchProcessing = async () => {
    setProcessing(true);
    setCurrentIndex(0);
    const results: ConvertedFile[] = [];
    
    // Initialize status
    const initialStatus: ProcessingStatus = {};
    files.forEach(file => {
      initialStatus[file.name] = 'pending';
    });
    setProcessingStatus(initialStatus);

    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setCurrentIndex(i);
      
      // Update status to processing
      setProcessingStatus(prev => ({
        ...prev,
        [file.name]: 'processing'
      }));

      try {
        const result = await convertFile(file);
        
        if (result) {
          results.push(result);
          setProcessingStatus(prev => ({
            ...prev,
            [file.name]: 'completed'
          }));
        } else {
          setProcessingStatus(prev => ({
            ...prev,
            [file.name]: 'error'
          }));
        }
      } catch (error) {
        setProcessingStatus(prev => ({
          ...prev,
          [file.name]: 'error'
        }));
      }
    }
    
    setProcessedFiles(results);
    onFilesProcessed(results);
    setProcessing(false);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'default';
      case 'processing': return 'processing';
      case 'completed': return 'success';
      case 'error': return 'error';
      default: return 'default';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return 'Chờ xử lý';
      case 'processing': return 'Đang xử lý...';
      case 'completed': return 'Hoàn thành';
      case 'error': return 'Lỗi';
      default: return 'Không rõ';
    }
  };

  const downloadAllAsZip = async () => {
    // This would require additional library like jszip
    // For now, download each file individually
    for (const file of processedFiles) {
      await new Promise(resolve => setTimeout(resolve, 100)); // Small delay
      downloadHtml(file);
    }
  };

  const progressPercent = files.length > 0 ? Math.round((currentIndex / files.length) * 100) : 0;

  return (
    <Card title={`Xử lý hàng loạt (${files.length} files)`}>
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {/* Progress */}
        {processing && (
          <div>
            <Progress 
              percent={progressPercent}
              status={processing ? 'active' : 'success'}
              format={() => `${currentIndex}/${files.length}`}
            />
            <Text type="secondary">
              Đang xử lý: {files[currentIndex]?.name || 'Hoàn thành'}
            </Text>
          </div>
        )}

        {/* Controls */}
        <Space>
          <Button
            type="primary"
            icon={processing ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
            onClick={startBatchProcessing}
            disabled={processing || files.length === 0}
            loading={processing}
          >
            {processing ? 'Đang xử lý...' : 'Bắt đầu xử lý'}
          </Button>
          
          {processedFiles.length > 0 && (
            <Button
              icon={<DownloadOutlined />}
              onClick={downloadAllAsZip}
            >
              Tải tất cả HTML ({processedFiles.length})
            </Button>
          )}
        </Space>

        {/* File list */}
        <List
          size="small"
          dataSource={files}
          renderItem={(file, index) => {
            const status = processingStatus[file.name] || 'pending';
            const processedFile = processedFiles.find(pf => pf.name === file.name);
            
            return (
              <List.Item
                actions={processedFile ? [
                  <Button 
                    size="small" 
                    onClick={() => downloadHtml(processedFile)}
                  >
                    HTML
                  </Button>,
                  <Button 
                    size="small" 
                    onClick={() => downloadPDF(processedFile)}
                  >
                    PDF
                  </Button>
                ] : []}
              >
                <List.Item.Meta
                  title={
                    <Space>
                      <span>{file.name}</span>
                      <Tag color={getStatusColor(status)}>
                        {getStatusText(status)}
                      </Tag>
                    </Space>
                  }
                  description={`${(file.size / 1024).toFixed(2)} KB`}
                />
              </List.Item>
            );
          }}
        />
      </Space>
    </Card>
  );
}