import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';
import { formatFileSize } from '../utils/formatUtils';
import Navbar from './Navbar';
import FileUpload from './FileUpload';
import FileList from './FileList';

const TOTAL_STORAGE = 1 * 1024 * 1024 * 1024;

export default function Dashboard() {
  const { user } = useAuth();
  const [usedStorage, setUsedStorage] = useState(0);
  const [fileCount, setFileCount] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  const fetchStats = useCallback(async () => {
    if (!user) return;
    try {
      const { data, error } = await supabase.from('user_files').select('file_size').eq('user_id', user.id);
      if (error) throw error;
      const total = (data || []).reduce((sum, f) => sum + (f.file_size || 0), 0);
      setUsedStorage(total);
      setFileCount(data?.length || 0);
    } catch (err) { console.error('获取统计失败:', err); }
  }, [user]);

  useEffect(() => { fetchStats(); }, [fetchStats, refreshKey]);

  const handleUpload = () => { setRefreshKey(prev => prev + 1); fetchStats(); };

  const usagePercent = Math.min((usedStorage / TOTAL_STORAGE) * 100, 100);

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 text-lg">{'\u{1F4C1}'}</div>
              <div><p className="text-2xl font-bold text-gray-800">{fileCount}</p><p className="text-xs text-gray-500">文件总数</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 text-lg">{'\u{1F4BE}'}</div>
              <div><p className="text-2xl font-bold text-gray-800">{formatFileSize(usedStorage)}</p><p className="text-xs text-gray-500">已用空间</p></div>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center text-purple-600 text-lg">{'\u2601\uFE0F'}</div>
              <div><p className="text-2xl font-bold text-gray-800">{formatFileSize(TOTAL_STORAGE)}</p><p className="text-xs text-gray-500">总容量</p></div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">存储空间</span>
            <span className="text-xs text-gray-400">{formatFileSize(usedStorage)} / {formatFileSize(TOTAL_STORAGE)}</span>
          </div>
          <div className="w-full h-3 bg-gray-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${usagePercent > 90 ? 'bg-red-500' : usagePercent > 70 ? 'bg-yellow-500' : 'bg-indigo-500'}`}
              style={{ width: usagePercent + '%' }}></div>
          </div>
          <p className="text-xs text-gray-400 mt-1.5">
            {usagePercent > 90 ? '存储空间即将用尽' : '已使用 ' + usagePercent.toFixed(1) + '%'}
          </p>
        </div>

        <FileUpload onUploadComplete={handleUpload} />
        <FileList refreshTrigger={refreshKey} />
      </main>
    </div>
  );
}
