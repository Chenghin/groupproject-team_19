// frontend/pages/teacher/dashboard.js
import React, { useMemo, useState, useEffect } from "react";
import { useRouter } from 'next/router';
import dynamic from "next/dynamic";
import axios from "axios";
import {
  LayoutDashboard, BarChart3, PlayCircle, StopCircle, Plus,
  MessageSquare, Search, Timer, Send, Puzzle, Cloud, ListChecks,
  AlignLeft, Sparkles, Wand2, FileText, TrendingUp
} from "lucide-react";

// 使用你已有的零依赖图表组件；如果改成 Recharts 版本，把路径换成 "../../components/RealtimeArea"
const RealtimeArea = dynamic(() => import("../../components/RealtimeAreaLite"), { ssr: false });

// --- Mock 数据 ---
const trafficSeries = [
  { t: "09:00", responses: 10 },
  { t: "09:10", responses: 42 },
  { t: "09:20", responses: 68 },
    { t: "09:30", responses: 54 },
  { t: "09:40", responses: 77 },
  { t: "09:50", responses: 120 },
];

// Mock 数据作为默认值
const MOCK_ACTIVITIES = [
  { id: "A-1021", type: "Poll", title: "先验诊断：正则化偏好", state: "Closed", responses: 86, updated: "今天 09:52" },
  { id: "A-1022", type: "Quiz", title: "过拟合快问快答（10题）", state: "Live", responses: 61, updated: "09:55" },
  { id: "A-1023", type: "Word Cloud", title: "你对偏差-方差的困惑", state: "Draft", responses: 0, updated: "昨天 22:11" },
  { id: "A-1024", type: "Short Answer", title: "三句话说服：交叉验证", state: "Closed", responses: 74, updated: "周三 14:03" },
  { id: "A-1025", type: "Mini-game", title: "把 PERCLOS 六步排序", state: "Draft", responses: 0, updated: "周二 19:24" },
];

const TypeBadge = ({ type }) => {
  const style = {
    Poll: "bg-sky-100 text-sky-700",
    Quiz: "bg-violet-100 text-violet-700",
    "Word Cloud": "bg-emerald-100 text-emerald-700",
    "Short Answer": "bg-amber-100 text-amber-800",
    "Mini-game": "bg-rose-100 text-rose-700",
  }[type] || "bg-slate-100 text-slate-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${style}`}>{type}</span>;
};

const StateDot = ({ state }) => {
  const color = state === "Live" ? "bg-emerald-500" : state === "Draft" ? "bg-slate-400" : "bg-slate-300";
  return (
    <div className="flex items-center gap-2">
      <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="text-slate-600 text-sm">{state}</span>
    </div>
  );
};

export default function TeacherDashboard() {
  const [active, setActive] = useState("Overview");
  const [live, setLive] = useState(false);
  const [code] = useState("LF3U9");
  const router = useRouter();
  
  // 活动列表状态 - 使用 Mock 数据作为初始值
  const [activities, setActivities] = useState(MOCK_ACTIVITIES);
  const [loadingActivities, setLoadingActivities] = useState(false);
  
  // AI 功能状态
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiSource, setAiSource] = useState("");
  const [aiType, setAiType] = useState("POLL");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState(null);
  
  // AI 分析和报告状态
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [reportResult, setReportResult] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  
  // 获取活动列表（可选，如果API可用）
  const fetchActivities = async () => {
    try {
      setLoadingActivities(true);
      // 使用不依赖 courses 表的 API
      const res = await axios.get('http://localhost:4000/api/activities');
      if (res.data && Array.isArray(res.data)) {
        // 转换后端数据格式到前端格式
        const formattedActivities = res.data.map(act => ({
          id: act.id,
          type: formatActivityType(act.type),
          title: act.title,
          state: act.live ? 'Live' : 'Draft',
          responses: act.stats?.submissions || 0,
          updated: new Date(act.created_at).toLocaleString('zh-CN', { 
            month: 'numeric', 
            day: 'numeric', 
            hour: '2-digit', 
            minute: '2-digit' 
          })
        }));
        setActivities(formattedActivities);
        console.log('成功加载活动列表:', formattedActivities.length);
      }
    } catch (error) {
      console.error('获取活动列表失败，使用Mock数据:', error);
      // 失败时保持 Mock 数据
    } finally {
      setLoadingActivities(false);
    }
  };
  
  // 类型映射函数
  const formatActivityType = (type) => {
    const typeMap = {
      'POLL': 'Poll',
      'QUIZ': 'Quiz',
      'SHORT_ANSWER': 'Short Answer',
      'WORDCLOUD': 'Word Cloud',
      'MINIGAME': 'Mini-game'
    };
    return typeMap[type] || type;
  };
  
  // 初始加载（不阻塞页面显示）
  useEffect(() => {
    fetchActivities();
  }, []);

  const quickCreate = [
    { label: "新建 Poll", icon: Cloud, type: "Poll" },
    { label: "新建 Quiz", icon: ListChecks, type: "Quiz" },
    { label: "新建 Word Cloud", icon: Sparkles, type: "Word Cloud" },
    { label: "新建 Short Answer", icon: AlignLeft, type: "Short Answer" },
    { label: "新建 Mini-game", icon: Puzzle, type: "Mini-game" },
  ];

  const stats = useMemo(() => ([
    { title: "参与率", value: "87%", desc: "本节课实时" },
    { title: "平均得分", value: "78/100", desc: "Quiz（进行中）" },
    { title: "活跃学生", value: "63", desc: "过去 10 分钟" },
    { title: "响应中位时延", value: "2.4s", desc: "全部活动" },
  ]), []);
  
  // AI 生成活动
  const handleAIGenerate = async () => {
    if (!aiSource.trim()) {
      alert('请输入文本或网页链接');
      return;
    }
    
    setAiLoading(true);
    try {
      const res = await axios.post('http://localhost:4000/api/ai/generate-activity', {
        source: aiSource,
        type: aiType,
        courseContext: '互动系统设计课程'
      });
      
      if (res.data.success) {
        setAiResult(res.data.generated);
      } else {
        alert('AI生成失败');
      }
    } catch (error) {
      console.error(error);
      alert('AI服务错误：' + (error.response?.data?.error || error.message));
    } finally {
      setAiLoading(false);
    }
  };
  
  // 确认并创建活动
  const handleConfirmAI = async () => {
    if (!aiResult) return;
    
    try {
      const res = await axios.post('http://localhost:4000/api/activities', {
        title: aiResult.title,
        type: aiType,
        options: aiResult.options || [],
        course_id: 'c1'
      });
      
      // 创建成功，手动添加到列表顶部
      if (res.data && res.data.id) {
        const newActivity = {
          id: res.data.id,
          type: formatActivityType(aiType),
          title: aiResult.title,
          state: 'Draft',
          responses: 0,
          updated: '刚刚'
        };
        
        // 添加到列表开头
        setActivities(prev => [newActivity, ...prev]);
      }
      
      alert('活动创建成功！');
      setShowAIModal(false);
      setAiResult(null);
      setAiSource("");
      
      // 尝试刷新活动列表（不阻塞，如果成功会替换整个列表）
      fetchActivities().catch(() => {
        console.log('API刷新失败，已手动添加活动到列表');
      });
    } catch (error) {
      alert('创建失败：' + (error.response?.data?.error || error.message));
    }
  };
  
  // AI 分析答案
  const handleAnalyzeAnswers = async (activity) => {
    setSelectedActivity(activity);
    setShowAnalysisModal(true);
    setAnalysisLoading(true);
    setAnalysisResult(null);
    
    try {
      const res = await axios.post('http://localhost:4000/api/ai/analyze-answers', {
        activityId: activity.id
      });
      
      if (res.data.success) {
        setAnalysisResult(res.data.analysis);
      } else {
        alert('分析失败');
      }
    } catch (error) {
      console.error(error);
      alert('AI分析错误：' + (error.response?.data?.error || error.message));
    } finally {
      setAnalysisLoading(false);
    }
  };
  
  // AI 生成报告
  const handleGenerateReport = async (activity, language = '中文') => {
    setSelectedActivity(activity);
    setShowReportModal(true);
    setReportLoading(true);
    setReportResult(null);
    
    try {
      const res = await axios.post('http://localhost:4000/api/ai/generate-report', {
        activityId: activity.id,
        language: language
      });
      
      if (res.data.success) {
        setReportResult(res.data.report);
      } else {
        alert('报告生成失败');
      }
    } catch (error) {
      console.error(error);
      alert('报告生成错误：' + (error.response?.data?.error || error.message));
    } finally {
      setReportLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* 顶栏（你 _app.js 已有 Navbar，这里保留页面内工具） */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center gap-3">
          <div className="font-semibold">Interactive Learning · 教师端</div>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden md:block w-64">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-400" />
                <input className="pl-8 w-full border rounded-xl h-9 px-3 text-sm" placeholder="搜索活动、班级或学生…" />
              </div>
            </div>
            <button 
              onClick={() => setShowAIModal(true)}
              className="rounded-xl border border-slate-300 bg-white px-3 h-9 text-sm flex items-center gap-2 hover:bg-slate-50"
            >
              <Wand2 className="h-4 w-4" /> AI 创建
            </button>
            <button className="rounded-xl border px-3 h-9 text-sm flex items-center gap-2">
              新建活动 <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl grid grid-cols-12 gap-4 px-4 py-6">
        {/* 侧栏 */}
        <aside className="col-span-12 lg:col-span-3">
          <div className="rounded-2xl shadow-sm bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold flex items-center gap-2">
                <LayoutDashboard className="h-5 w-5" /> 导航
              </div>
              <div className="text-slate-500 text-sm mt-1">快速进入你常用的教学工具</div>
            </div>

            <div className="p-4 grid gap-2">
              {["Overview","Poll","Quiz","Word Cloud","Short Answer","Mini-game","Analytics","Settings"].map((name) => (
                <button
                  key={name}
                  onClick={() => {
                    // 如果是 Poll 或 Quiz，则跳转到对应的独立页面；其它仍然只是改变侧栏高亮
                    if (name === 'Poll' || name === 'Quiz') {
                      const page = name.toLowerCase(); // 'poll' 或 'quiz'
                      router.push(`/teacher/${page}`);
                      return;
                    }
                    setActive(name);
                  }}
                  className={`flex items-center gap-2 h-10 px-3 rounded-xl text-left ${
                    active === name ? "bg-slate-900 text-white" : "hover:bg-slate-100 text-slate-700"
                  }`}
                >
                  {name}
                </button>
              ))}

              {/* —— 直播课堂：滑动开关（input + peer + ::after） —— */}
              <div className="mt-4 rounded-xl bg-slate-100 p-3">
                <div className="text-xs text-slate-600 mb-2">直播课堂</div>

                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">课堂状态</span>

                  <label className="inline-flex items-center cursor-pointer">
                    {/* 受控表单（peer 源） */}
                    <input
                      type="checkbox"
                      className="sr-only peer"
                      checked={live}
                      onChange={(e) => setLive(e.target.checked)}
                      aria-label="切换课堂状态"
                    />
                    {/* 轨道 + after 伪元素做滑块 */}
                    <div
                      className="
                        relative w-11 h-6 rounded-full
                        ring-1 ring-slate-300 bg-slate-300
                        transition-colors duration-300 ease-in-out
                        peer-checked:bg-emerald-500 peer-checked:ring-emerald-500/50
                        peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-300

                        after:content-[''] after:absolute after:left-0.5 after:top-0.5
                        after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow
                        after:transform-gpu after:translate-x-0
                        after:transition-transform after:duration-300 after:ease-in-out
                        peer-checked:after:translate-x-5 peer-active:after:scale-95
                      "
                    />
                  </label>
                </div>

                <div className="mt-2 text-xs text-slate-600">
                  切换为{" "}
                  <span className={`font-mono ${live ? "text-emerald-600" : "text-slate-500"}`}>
                    {live ? "LIVE" : "OFF"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* 主区 */}
        <main className="col-span-12 lg:col-span-9 grid gap-4">
          {/* ====== Live Session Control（整行） ====== */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 rounded-2xl bg-white border">
              <div className="p-5 border-b">
                <div className="text-base font-semibold flex items-center gap-2">
                  <PlayCircle className="h-5 w-5" /> Live Session Control
                </div>
                <div className="text-slate-500 text-sm">投屏口令 / 一键发起 / 临时插入活动</div>
              </div>
              <div className="p-5 grid md:grid-cols-3 gap-4">
                {/* 课堂口令 */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500 mb-1">课堂口令</div>
                  <div className="text-3xl font-mono tracking-widest">{code}</div>
                  <div className="mt-3 flex items-center gap-2">
                    <button className="rounded-xl bg-slate-900 text-white text-sm h-9 px-3 flex items-center gap-2">
                      <Send className="h-4 w-4" /> 分享链接
                    </button>
                    <button className="rounded-xl border text-sm h-9 px-3 flex items-center gap-2">
                      <Timer className="h-4 w-4" /> 计时 00:00
                    </button>
                  </div>
                </div>
                {/* 课堂控制 */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500 mb-1">课堂控制</div>
                  <div className="flex gap-2">
                    <button className="rounded-xl bg-slate-900 text-white text-sm h-9 px-3 flex items-center gap-2">
                      <PlayCircle className="h-4 w-4" /> 开始
                    </button>
                    <button className="rounded-xl bg-slate-100 text-sm h-9 px-3 flex items-center gap-2">
                      <StopCircle className="h-4 w-4" /> 结束
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 mt-2">* 可在进行中插入 Poll/Quiz/词云/简答/小游戏</p>
                </div>
                {/* 正在进行 */}
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="text-xs text-slate-500 mb-2">正在进行</div>
                  <div className="text-sm flex items-center gap-2">
                    <TypeBadge type="Quiz" />
                    过拟合快问快答（题 3/10）
                  </div>
                  <div className="mt-3"><StateDot state="Live" /></div>
                </div>
              </div>
            </div>
          </div>

          {/* ====== 快速新建（放在 Live 下方） ====== */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-12 rounded-2xl bg-white border">
              <div className="p-5 border-b">
                <div className="text-base font-semibold flex items中心 gap-2">
                  <Plus className="h-5 w-5" /> 快速新建
                </div>
                <div className="text-slate-500 text-sm">一键创建并加入当前课堂</div>
              </div>
              <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-2">
                {quickCreate.map((q) => (
                  <button key={q.type} className="justify-start rounded-2xl h-12 border px-3 text-left text-sm hover:bg-slate-50 flex items-center">
                    <q.icon className="h-4 w-4 mr-2" /> {q.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 指标 + 走势 */}
          <div className="grid grid-cols-12 gap-4">
            {stats.map((s) => (
              <div key={s.title} className="col-span-6 lg:col-span-3 rounded-2xl bg-white border">
                <div className="p-5">
                  <div className="text-slate-500 text-sm">{s.title}</div>
                  <div className="text-2xl font-semibold mt-1">{s.value}</div>
                  <p className="text-xs text-slate-500 mt-1">{s.desc}</p>
                </div>
              </div>
            ))}
            <div className="col-span-12 rounded-2xl bg-white border">
              <div className="p-5 pb-0">
                <div className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" /> 实时响应走势
                </div>
              </div>
              <div className="h-60 p-5 pt-3">
                <RealtimeArea data={trafficSeries} />
              </div>
            </div>
          </div>

          {/* 最近活动表 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold flex items-center gap-2">
                <MessageSquare className="h-5 w-5" /> 最近活动
              </div>
              <div className="text-slate-500 text-sm">草稿、进行中与已结束的课堂互动</div>
            </div>
            <div className="p-5 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr>
                    <th className="py-2">类型</th>
                    <th className="py-2">标题</th>
                    <th className="py-2">状态</th>
                    <th className="py-2 text-right">响应数</th>
                    <th className="py-2">更新时间</th>
                    <th className="py-2 text-right">AI 操作</th>
                  </tr>
                </thead>
                <tbody>
                  {activities.map((a) => (
                    <tr key={a.id} className="border-t hover:bg-slate-50">
                      <td className="py-2 whitespace-nowrap"><TypeBadge type={a.type} /></td>
                      <td className="py-2 font-medium">{a.title}</td>
                      <td className="py-2"><StateDot state={a.state} /></td>
                      <td className="py-2 text-right">{a.responses}</td>
                      <td className="py-2 text-slate-500">{a.updated}</td>
                      <td className="py-2 text-right">
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => handleAnalyzeAnswers(a)}
                            className="px-3 py-1 text-xs rounded-lg border border-slate-300 hover:bg-slate-50 flex items-center gap-1"
                            title="AI 分析答案"
                          >
                            <TrendingUp className="h-3 w-3" /> 分析
                          </button>
                          <button
                            onClick={() => handleGenerateReport(a)}
                            className="px-3 py-1 text-xs rounded-lg border border-slate-300 hover:bg-slate-50 flex items-center gap-1"
                            title="生成报告"
                          >
                            <FileText className="h-3 w-3" /> 报告
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* AI Answer Analysis Modal */}
      {showAnalysisModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="p-6 border-b bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <TrendingUp className="h-6 w-6" /> AI 答案分析结果
                </h2>
                <button onClick={() => setShowAnalysisModal(false)} className="text-slate-300 hover:text-white">
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {analysisLoading ? (
                <div className="text-center py-12 text-slate-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mx-auto mb-4"></div>
                  <p>AI 正在分析答案...</p>
                </div>
              ) : analysisResult ? (
                <div className="space-y-4">
                  {analysisResult.clusters?.map((cluster, idx) => (
                    <div key={idx} className="border border-slate-200 rounded-xl p-5 bg-slate-50">
                      <div className="flex justify-between items-start mb-3">
                        <h4 className="font-semibold text-slate-900 text-lg">{cluster.theme}</h4>
                        <span className="px-3 py-1 bg-slate-200 text-slate-700 text-sm rounded-full">{cluster.count} 个回答</span>
                      </div>
                      <div className="space-y-2">
                        {cluster.examples?.map((ex, i) => (
                          <div key={i} className="pl-4 border-l-3 border-slate-300 text-sm text-slate-600 py-1">{ex}</div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">暂无分析结果</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Report Modal */}
      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[80vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="p-6 border-b bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <FileText className="h-6 w-6" /> 活动报告
                </h2>
                <button onClick={() => setShowReportModal(false)} className="text-slate-300 hover:text-white">
                  <X className="h-6 w-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              {reportLoading ? (
                <div className="text-center py-12 text-slate-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900 mx-auto mb-4"></div>
                  <p>AI 正在生成报告...</p>
                </div>
              ) : reportResult ? (
                <div className="prose prose-slate max-w-none">
                  <pre className="whitespace-pre-wrap text-sm bg-slate-50 p-6 rounded-xl border border-slate-200 font-mono">{reportResult}</pre>
                </div>
              ) : (
                <div className="text-center py-12 text-slate-500">暂无报告</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI 生成活动弹窗 */}
      {showAIModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200">
            <div className="p-6 border-b bg-slate-900">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Wand2 className="h-6 w-6" /> AI 智能创建活动
                </h2>
                <button 
                  onClick={() => { setShowAIModal(false); setAiResult(null); }}
                  className="text-white hover:bg-white/20 rounded-lg p-2"
                >
                  ✕
                </button>
              </div>
            </div>
            
            <div className="p-6 space-y-4">
              {!aiResult ? (
                <>
                  <div>
                    <label className="block text-sm font-semibold mb-2">活动类型</label>
                    <select 
                      value={aiType} 
                      onChange={(e) => setAiType(e.target.value)}
                      className="w-full border rounded-lg px-3 py-2"
                    >
                      <option value="POLL">投票 (Poll)</option>
                      <option value="QUIZ">测验 (Quiz)</option>
                      <option value="SHORT_ANSWER">简答题 (Short Answer)</option>
                      <option value="WORDCLOUD">词云 (Word Cloud)</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold mb-2">
                      输入课程材料（文本或网页链接）
                    </label>
                    <textarea
                      value={aiSource}
                      onChange={(e) => setAiSource(e.target.value)}
                      placeholder="粘贴课程文本、教材内容或输入网页链接（如 https://...）&#10;&#10;示例：机器学习的三种主要类型包括监督学习、无监督学习和强化学习..."
                      className="w-full border rounded-lg px-3 py-2 h-40 resize-none"
                    />
                  </div>
                  
                  <button
                    onClick={handleAIGenerate}
                    disabled={aiLoading}
                    className="w-full bg-slate-900 text-white py-3 rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {aiLoading ? (
                      <>
                        <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                        AI 生成中...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5" /> 生成活动内容
                      </>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                    <div className="flex items-center gap-2 text-slate-800 font-semibold mb-2">
                      <Sparkles className="h-5 w-5" /> AI 生成成功
                    </div>
                    <p className="text-sm text-slate-600">请检查并编辑以下内容，确认后即可创建活动</p>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-semibold mb-2">活动标题</label>
                    <input
                      type="text"
                      value={aiResult.title}
                      onChange={(e) => setAiResult({...aiResult, title: e.target.value})}
                      className="w-full border rounded-lg px-3 py-2"
                    />
                  </div>
                  
                  {aiResult.options && aiResult.options.length > 0 && (
                    <div>
                      <label className="block text-sm font-semibold mb-2">选项</label>
                      {aiResult.options.map((opt, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const newOpts = [...aiResult.options];
                            newOpts[idx] = e.target.value;
                            setAiResult({...aiResult, options: newOpts});
                          }}
                          className="w-full border rounded-lg px-3 py-2 mb-2"
                          placeholder={`选项 ${idx + 1}`}
                        />
                      ))}
                    </div>
                  )}
                  
                  {aiResult.description && (
                    <div>
                      <label className="block text-sm font-semibold mb-2">活动说明</label>
                      <textarea
                        value={aiResult.description}
                        onChange={(e) => setAiResult({...aiResult, description: e.target.value})}
                        className="w-full border rounded-lg px-3 py-2 h-24 resize-none"
                      />
                    </div>
                  )}
                  
                  <div className="flex gap-3">
                    <button
                      onClick={() => setAiResult(null)}
                      className="flex-1 border border-slate-300 py-2 rounded-lg font-semibold hover:bg-slate-50"
                    >
                      重新生成
                    </button>
                    <button
                      onClick={handleConfirmAI}
                      className="flex-1 bg-slate-900 text-white py-2 rounded-lg font-semibold hover:bg-slate-800"
                    >
                      确认创建活动
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <footer className="mx-auto max-w-7xl px-4 py-6 text-xs text-slate-500">
        参考信息架构：Overview / 五类互动（Poll, Quiz, Word Cloud, Short Answer, Mini-game）/ Analytics / Settings
      </footer>
    </div>
  );
}
