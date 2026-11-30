export type AppTab = 'home' | 'reader' | 'editor' | 'converter' | 'scanner' | 'organizer';

export type ViewMode = 'pageflow' | 'showcase' | 'app';

export type ExportFormat = 'docx' | 'xlsx' | 'pptx' | 'txt' | 'md' | 'images' | 'pdf';

export interface DrawPoint {
  x: number;
  y: number;
}

export interface DrawStroke {
  id: string;
  points: DrawPoint[];
  color: string;
  width: number;
  isHighlighter?: boolean;
  pageNumber: number;
}

export interface TextAnnotation {
  id: string;
  text: string;
  x: number;
  y: number;
  fontSize: number;
  color: string;
  pageNumber: number;
}

export interface SignatureAnnotation {
  id: string;
  dataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber: number;
}

export interface RedactionBlock {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  pageNumber: number;
}

export interface DocumentMetadata {
  name: string;
  size: number;
  numPages: number;
  lastModified: number;
  arrayBuffer: ArrayBuffer;
}

export interface PageInfo {
  pageNumber: number;
  rotation: number;
  isDeleted?: boolean;
}

export interface ConversionResult {
  format: ExportFormat;
  fileName: string;
  blob: Blob;
  size: number;
}
