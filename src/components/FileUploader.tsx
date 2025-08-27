import React from 'react';
import { Card, Upload, Space, Tag, Typography, message } from 'antd';
import { InboxOutlined, FileWordOutlined } from '@ant-design/icons';
import { SUPPORTED_FILE_TYPES, FILE_EXTENSIONS, MAX_FILE_SIZE } from '../constants';

const { Dragger } = Upload;
const { Text } = Typography;

interface FileUploaderProps {
  selectedFiles: File[];
  onFilesChange: (files: File[]) => void;
  multiple?: boolean;
  loading?: boolean;
}

export function FileUploader({ 
  selectedFiles, 
  onFilesChange, 
  multiple = false,
  loading = false 
}: FileUploaderProps) {
  const uploadProps = {
    name: 'file',
    multiple,
    accept: FILE_EXTENSIONS.join(','),
    beforeUpload: (file: File) => {
      const isWordFile = file.type === SUPPORTED_FILE_TYPES.WORD_DOCX || 
                         file.type === SUPPORTED_FILE_TYPES.WORD_DOC;
      
      if (!isWordFile) {
        message.error('Chỉ chấp nhận file Word (.doc, .docx)!');
        return false;
      }
      
      if (file.size > MAX_FILE_SIZE) {
        message.error('File quá lớn! Vui lòng chọn file nhỏ hơn 50MB.');
        return false;
      }
      
      if (multiple) {
        onFilesChange([...selectedFiles, file]);
      } else {
        onFilesChange([file]);
      }
      
      return false; // Prevent auto upload
    },
    onRemove: (file: any) => {
      const newFiles = selectedFiles.filter(f => f.name !== file.name);
      onFilesChange(newFiles);
    },
    fileList: selectedFiles.map(file => ({
      uid: file.name,
      name: file.name,
      status: 'done' as const,
      size: file.size
    })),
    disabled: loading
  };

  return (
    <Card>
      <Dragger {...uploadProps} style={{ padding: '20px 0' }}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined style={{ fontSize: 48, color: '#1890ff' }} />
        </p>
        <p className="ant-upload-text">
          {multiple 
            ? 'Kéo thả nhiều file Word vào đây hoặc click để chọn files' 
            : 'Kéa thả file Word vào đây hoặc click để chọn file'
          }
        </p>
        <p className="ant-upload-hint">
          Hỗ trợ định dạng: .doc, .docx (tối đa {Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB)
        </p>
      </Dragger>

      {selectedFiles.length > 0 && (
        <div style={{ marginTop: 16 }}>
          {selectedFiles.map((file, index) => (
            <div key={file.name + index} style={{ 
              marginBottom: 8, 
              padding: 16, 
              backgroundColor: '#f6f6f6', 
              borderRadius: 6 
            }}>
              <Space>
                <FileWordOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                <Text strong>{file.name}</Text>
                <Tag color="blue">{(file.size / 1024).toFixed(2)} KB</Tag>
              </Space>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}