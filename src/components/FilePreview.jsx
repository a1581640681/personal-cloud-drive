import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { formatFileSize } from '../utils/formatUtils';

export default function FilePreview({ file, onClose }) {
  const [signedUrl, setSignedUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!file) return;
    const fetchUrl = async () => {
      setLoading(true); setError(null);
      try {
        const { data, error: urlError } = await supabase.storage
          .from('user_documents').createSignedUrl(file.storage_path, 60);
        if (urlError) throw urlError;
        setSignedUrl(data.signedUrl);
      } catch (err) { setError(err.message); }
      finally { setLoading(false); }
    };
    fetchUrl();
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [file, onClose]);

  const isImage = file?.file_type?.startsWith('image/');
  const isPdf = file?.file_type?.includes('pdf');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="absolute inset-0" onClick={onClose}></div>
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-2xl">{isImage ? '\u{1F5BC}\u{FE0F}' : isPdf ? '\u{1F4D5}' : '\u{1F4C4}'}</span>
            <div className="min-w-0">
              <h3 className="text-sm font-medium text-gray-800 truncate">{file.file_name}</h3>
              <p className="text-xs text-gray-400">{formatFileSize(file.file_size)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {signedUrl && (
              <a href={signedUrl} target="_blank" rel="noopener noreferrer"
                className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition" title="新窗口打开">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}
            <button onClick={onClose}
              className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition" title="关闭">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-gray-100 flex items-center justify-center p-4">
          {loading && <div className="text-center"><div className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div><p className="mt-3 text-gray-500 text-sm">加载预览中...</p></div>}
          {error && <div className="text-center"><p className="text-red-500">加载失败: {error}</p></div>}

          {!loading && !error && signedUrl && (
            isImage ? (
              <img src={signedUrl} alt={file.file_name} className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg" />
            ) : isPdf ? (
              <iframe src={signedUrl} title={file.file_name} className="w-full h-[70vh] rounded-lg shadow-lg bg-white" />
            ) : (
              <div className="text-center py-16">
                <div className="text-5xl mb-3">{'\u{1F4C4}'}</div>
                <p className="text-gray-500">此文件类型暂不支持预览</p>
                <p className="text-gray-400 text-sm mt-1">请下载后使用本地应用打开</p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
