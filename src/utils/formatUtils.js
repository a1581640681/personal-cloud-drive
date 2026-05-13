export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + units[i];
}

export function formatDate(dateStr) {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('zh-CN', {
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit',
  });
}

export function getFileIcon(fileType) {
  if (!fileType) return '\u{1F4C4}';
  if (fileType.startsWith('image/')) return '\u{1F5BC}\u{FE0F}';
  if (fileType.includes('pdf')) return '\u{1F4D5}';
  if (fileType.includes('word') || fileType.includes('document')) return '\u{1F4DD}';
  if (fileType.includes('spreadsheet') || fileType.includes('excel')) return '\u{1F4CA}';
  if (fileType.includes('presentation') || fileType.includes('powerpoint')) return '\u{1F4FD}\u{FE0F}';
  if (fileType.startsWith('video/')) return '\u{1F3AC}';
  if (fileType.startsWith('audio/')) return '\u{1F3B5}';
  if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('tar')) return '\u{1F4E6}';
  if (fileType.startsWith('text/')) return '\u{1F4C3}';
  return '\u{1F4C4}';
}

export function isPreviewable(fileType) {
  return fileType && (fileType.startsWith('image/') || fileType.includes('pdf'));
}
