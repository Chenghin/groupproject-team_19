// frontend/pages/teacher/ai-analysis.js
import { useState } from 'react';
import axios from 'axios';
import { TrendingUp, FileText, Download, Sparkles } from 'lucide-react';

export default function AIAnalysis() {
  const [activityId, setActivityId] = useState('');
  const [analysisType, setAnalysisType] = useState('cluster');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleAnalyze = async () => {
    if (!activityId) {
      alert('请输入活动ID');
      return;
    }

    setLoading(true);
    try {
      const endpoint = analysisType === 'cluster' 
        ? '/api/ai/analyze-answers'
        : '/api/ai/generate-report';
      
      const res = await axios.post(`http://localhost:4000${endpoint}`, {
        activityId,
        language: 'zh'
      });

      setResult(res.data);
    } catch (error) {
      alert('分析失败：' + (error.response?.data?.error || error.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-5xl mx-auto">
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-purple-500 to-indigo-600 p-6">
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <TrendingUp className="h-7 w-7" /> AI 智能分析
            </h1>
            <p className="text-purple-100 mt-2">自动聚类学生答案并生成深度分析报告</p>
          </div>

          <div className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold mb-2">活动ID</label>
                <input
                  type="text"
                  value={activityId}
                  onChange={(e) => setActivityId(e.target.value)}
                  placeholder="例如: a1, a2, a3..."
                  className="w-full border rounded-lg px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">分析类型</label>
                <select
                  value={analysisType}
                  onChange={(e) => setAnalysisType(e.target.value)}
                  className="w-full border rounded-lg px-3 py-2"
                >
                  <option value="cluster">答案聚类分析</option>
                  <option value="report">生成完整报告</option>
                </select>
              </div>
            </div>

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-500 to-indigo-600 text-white py-3 rounded-lg font-semibold hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                  AI 分析中...
                </>
              ) : (
                <>
                  <Sparkles className="h-5 w-5" /> 开始分析
                </>
              )}
            </button>

            {result && (
              <div className="mt-6 space-y-4">
                {result.analysis && (
                  <div className="bg-slate-50 rounded-lg p-6">
                    <h3 className="font-bold text-lg mb-4 flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" /> 聚类分析结果
                    </h3>
                    
                    <div className="space-y-4">
                      {result.analysis.clusters?.map((cluster, idx) => (
                        <div key={idx} className="bg-white rounded-lg p-4 border">
                          <div className="flex justify-between items-start mb-2">
                            <h4 className="font-semibold text-purple-700">{cluster.theme}</h4>
                            <span className="bg-purple-100 text-purple-800 px-3 py-1 rounded-full text-sm font-medium">
                              {cluster.count} 人
                            </span>
                          </div>
                          <div className="text-sm text-slate-600">
                            <strong>示例：</strong> {cluster.examples?.join('、')}
                          </div>
                        </div>
                      ))}
                    </div>

                    {result.analysis.summary && (
                      <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-4">
                        <h4 className="font-semibold text-blue-900 mb-2">总结</h4>
                        <p className="text-blue-800">{result.analysis.summary}</p>
                      </div>
                    )}

                    {result.analysis.insights && (
                      <div className="mt-4">
                        <h4 className="font-semibold mb-2">关键洞察</h4>
                        <ul className="list-disc list-inside space-y-1 text-sm text-slate-700">
                          {result.analysis.insights.map((insight, idx) => (
                            <li key={idx}>{insight}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {result.report && (
                  <div className="bg-slate-50 rounded-lg p-6">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="font-bold text-lg flex items-center gap-2">
                        <FileText className="h-5 w-5" /> 完整报告
                      </h3>
                      <button className="flex items-center gap-2 px-4 py-2 bg-white border rounded-lg hover:bg-slate-50">
                        <Download className="h-4 w-4" /> 导出
                      </button>
                    </div>
                    
                    <div className="bg-white rounded-lg p-6 border prose max-w-none">
                      <div style={{ whiteSpace: 'pre-wrap' }}>{result.report}</div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
