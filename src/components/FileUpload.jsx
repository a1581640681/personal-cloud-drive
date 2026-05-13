import { useState, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

const MAX_FILE_SIZE = 500 * 1024 * 1024;

export default function FileUpload({ onUploadComplete }) {
  const { user } = useAuth();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadQueue, setUploadQueue] = useState([]);
  const fileInputRef = useRef(null);

  const uploadSingleFile = async (file, index) => {
    const userId = user.id;
    const timestamp = Date.now();
    const safeName = file.name.replace(/[^a-zA-Z0-9._\-\u4e00-\u9fff]/g, '_');
    const storagePath = `${userId}/${timestamp}_${safeName}`;

    setUploadQueue(prev => prev.map((item, i) => i === index ? { ...item, status: 'uploading' } : item));

    const { error: uploadError } = await supabase.storage
      .from('user_documents').upload(storagePath, file, { cacheControl: '3600', upsert: false });
    if (uploadError) throw uploadError;

    const { error: dbError } = await supabase.from('user_files').insert({
      user_id: userId, file_name: safeName, file_size: file.size,
      file_type: file.type || 'application/octet-stream', storage_path: storagePath,
    });
    if (dbError) {
      await supabase.storage.from('user_documents').remove([storagePath]);
      throw dbError;
    }

    setUploadQueue(prev => prev.map((item, i) => i === index ? { ...item, status: 'done' } : item));
  };

  const handleFiles = useCallback(async (fileList) => {
    const files = Array.from(fileList);
    const oversized = files.filter(f => f.size > MAX_FILE_SIZE);
    if (oversized.length > 0) {
      alert('以下文件超过 500MB 限制：\n' + oversized.map(f => f.name).join('\n'));
      return;
    }

    const queue = files.map(f => ({ name: f.name, size: f.size, status: 'pending', errorMsg: '' }));
    setUploadQueue(queue);
    setUploading(true);

    for (let i = 0; i < files.length; i++) {
      try { await uploadSingleFile(files[i], i); }
      catch (err) {
        setUploadQueue(prev => prev.map((item, idx) =>
          idx === i ? { ...item, status: 'error', errorMsg: err.message } : item));
      }
    }

    setUploading(false);
    if (onUploadComplete) onUploadComplete();
    setTimeout(() => setUploadQueue([]), 5000);
  }, [user, onUploadComplete]);

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setDragOver(false);
    if (e.dataTransfer.files?.length > 0) handleFiles(e.dataTransfer.files);
  };

  return (
    <div className="mb-6">
      <div onClick={() => fileInputRef.current?.click()}
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={e => { e.preventDefault(); setDragOver(false); }}
        onDrop={handleDrop}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all duration-200 ${dragOver ? 'border-indigo-500 bg-indigo-50 scale-[1.01]' : 'border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50/50'}`}>
        <input ref={fileInputRef} type="file" multiple onChange={e => { if (e.target.files?.length > 0) { handleFiles(e.target.files); e.target.value = ''; } }} className="hidden" />
        <div className="text-4xl mb-3">{dragOver ? '📥' : '📤'}</div>
        <p className="text-sm font-medium text-gray-700">{dragOver ? '松开鼠标上传文件' : '点击选择文件 或 拖拽文件到此处'}</p>
        <p className="text-xs text-gray-400 mt-1">支持 PDF、Word、图片、视频等任意格式，单文件最大 500MB</p>
      </div>

      {uploadQueue.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-medium text-gray-500 mb-2">{uploading ? '上传中...' : '上传完毕'}</p>
          {uploadQueue.map((item, idx) => (
            <div key={idx} className="flex items-center gap-3 bg-white border border-gray-200 rounded-lg p-3">
              <div className="flex-shrink-0">
                {item.status === 'pending' && <div className="w-5 h-5 rounded-full border-2 border-gray-300"></div>}
                {item.status === 'uploading' && <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>}
                {item.status === 'done' && <span className="text-green-500 text-lg">✅</span>}
                {item.status === 'error' && <span className="text-red-500 text-lg">❌</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-700 truncate">{item.name}</p>
                {item.status === 'error' && <p className="text-xs text-red-500 truncate">{item.errorMsg}</p>}
              </div>
              {item.status === 'uploading' && (
                <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden flex-shrink-0">
                  <div className="h-full bg-indigo-500 rounded-full animate-pulse w-2/3"></div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
