// frontend/pages/teacher/dashboard.js
import React, { useMemo, useState } from "react";
import { useRouter } from 'next/router';
import dynamic from "next/dynamic";
import {
  LayoutDashboard, BarChart3, PlayCircle, StopCircle, Plus,
  MessageSquare, Search, Timer, Send, Puzzle, Cloud, ListChecks,
  AlignLeft, Sparkles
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

const activities = [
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      <footer className="mx-auto max-w-7xl px-4 py-6 text-xs text-slate-500">
        参考信息架构：Overview / 五类互动（Poll, Quiz, Word Cloud, Short Answer, Mini-game）/ Analytics / Settings
      </footer>
    </div>
  );
}
