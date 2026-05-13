import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { formatFileSize, formatDate, getFileIcon, isPreviewable } from '../utils/formatUtils';
import FilePreview from './FilePreview';

export default function FileList({ refreshTrigger }) {
  const { user } = useAuth();
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('grid');
  const [previewFile, setPreviewFile] = useState(null);
  const [downloading, setDownloading] = useState({});
  const [deleting, setDeleting] = useState({});
  const [search, setSearch] = useState('');

  const fetchFiles = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError(null);
    try {
      const { data, error: e } = await supabase
        .from('user_files').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (e) throw e;
      setFiles(data || []);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { fetchFiles(); }, [fetchFiles, refreshTrigger]);

  const handleDownload = async (file) => {
    setDownloading(p => ({ ...p, [file.id]: true }));
    try {
      const { data, error } = await supabase.storage.from('user_documents').createSignedUrl(file.storage_path, 60);
      if (error) throw error;
      const a = document.createElement('a');
      a.href = data.signedUrl; a.download = file.file_name;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
    } catch (err) { alert('下载失败: ' + err.message); }
    finally { setDownloading(p => ({ ...p, [file.id]: false })); }
  };

  const handleDelete = async (file) => {
    if (!confirm('确认删除 "' + file.file_name + '"？不可恢复。')) return;
    setDeleting(p => ({ ...p, [file.id]: true }));
    try {
      const { error: e1 } = await supabase.storage.from('user_documents').remove([file.storage_path]);
      if (e1) throw e1;
      const { error: e2 } = await supabase.from('user_files').delete().eq('id', file.id);
      if (e2) throw e2;
      setFiles(p => p.filter(f => f.id !== file.id));
    } catch (err) { alert('删除失败: ' + err.message); }
    finally { setDeleting(p => ({ ...p, [file.id]: false })); }
  };

  const filtered = files.filter(f => f.file_name.toLowerCase().includes(search.toLowerCase()));

  function GridFileCard({ file }) {
    const p = isPreviewable(file.file_type);
    return (
      <div className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md hover:border-indigo-200 transition group">
        <div className="text-4xl text-center mb-3 cursor-pointer select-none" onClick={() => p && setPreviewFile(file)} title={p ? '点击预览' : ''}>{getFileIcon(file.file_type)}</div>
        <p className="text-sm text-gray-700 font-medium truncate mb-1" title={file.file_name}>{file.file_name}</p>
        <p className="text-xs text-gray-400 mb-3">{formatFileSize(file.file_size)}</p>
        <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition">
          {p && <Btn title="预览" cls="hover:text-indigo-600 hover:bg-indigo-50" onClick={() => setPreviewFile(file)} icon="eye" />}
          <Btn title="下载" cls="hover:text-green-600 hover:bg-green-50" onClick={() => handleDownload(file)} disabled={downloading[file.id]} icon="down" />
          <Btn title="删除" cls="hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(file)} disabled={deleting[file.id]} icon="del" />
        </div>
      </div>
    );
  }

  function Btn({ title, cls, onClick, disabled, icon }) {
    const icons = {
      eye: (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>),
      down: (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>),
      del: (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>),
    };
    return (
      <button onClick={onClick} disabled={disabled} className={'p-1.5 text-gray-400 rounded-lg transition disabled:opacity-50 ' + cls} title={title}>
        {icons[icon]}
      </button>
    );
  }

  function ListFileRow({ file }) {
    const p = isPreviewable(file.file_type);
    return (
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 px-6 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition items-center">
        <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
          <span className="text-xl flex-shrink-0">{getFileIcon(file.file_type)}</span>
          <span className="text-sm text-gray-700 font-medium truncate cursor-pointer hover:text-indigo-600" onClick={() => p && setPreviewFile(file)} title={file.file_name}>{file.file_name}</span>
        </div>
        <div className="sm:col-span-2 text-sm text-gray-500">{formatFileSize(file.file_size)}</div>
        <div className="sm:col-span-3 text-sm text-gray-500">{formatDate(file.created_at)}</div>
        <div className="sm:col-span-2 flex items-center justify-start sm:justify-end gap-1">
          {p && <Btn title="预览" cls="hover:text-indigo-600 hover:bg-indigo-50" onClick={() => setPreviewFile(file)} icon="eye" />}
          <Btn title="下载" cls="hover:text-green-600 hover:bg-green-50" onClick={() => handleDownload(file)} disabled={downloading[file.id]} icon="down" />
          <Btn title="删除" cls="hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(file)} disabled={deleting[file.id]} icon="del" />
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
        <div className="relative w-full sm:w-64">
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索文件名..."
            className="w-full pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none" />
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-0.5">
          <button onClick={() => setViewMode('grid')} className={'px-3 py-1.5 rounded-md text-sm transition ' + (viewMode === 'grid' ? 'bg-white shadow text-indigo-600 font-medium' : 'text-gray-500 hover:text-gray-700')}>网格</button>
          <button onClick={() => setViewMode('list')} className={'px-3 py-1.5 rounded-md text-sm transition ' + (viewMode === 'list' ? 'bg-white shadow text-indigo-600 font-medium' : 'text-gray-500 hover:text-gray-700')}>列表</button>
        </div>
      </div>

      {loading && (<div className="text-center py-16"><div className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div><p className="mt-3 text-gray-500 text-sm">加载文件中...</p></div>)}
      {error && (<div className="text-center py-16"><p className="text-red-500">加载失败: {error}</p><button onClick={fetchFiles} className="mt-3 text-sm text-indigo-600 hover:text-indigo-800">点击重试</button></div>)}
      {!loading && !error && filtered.length === 0 && (
        <div className="text-center py-16"><div className="text-5xl mb-3">{search ? '\u{1F50D}' : '\u{1F4ED}'}</div><p className="text-gray-500">{search ? '没有匹配的文件' : '还没有上传过文件'}</p><p className="text-gray-400 text-sm mt-1">{search ? '试试其他关键词' : '拖拽文件到上方区域开始上传'}</p></div>
      )}

      {!loading && !error && viewMode === 'grid' && filtered.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {filtered.map(file => <GridFileCard key={file.id} file={file} />)}
        </div>
      )}

      {!loading && !error && viewMode === 'list' && filtered.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 bg-gray-50 border-b border-gray-200 text-xs font-medium text-gray-500">
            <div className="col-span-5">文件名</div><div className="col-span-2">大小</div><div className="col-span-3">上传时间</div><div className="col-span-2 text-right">操作</div>
          </div>
          {filtered.map(file => <ListFileRow key={file.id} file={file} />)}
        </div>
      )}

      {previewFile && <FilePreview file={previewFile} onClose={() => setPreviewFile(null)} />}
    </div>
  );
}
