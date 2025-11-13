// frontend/pages/teacher/quiz.js
// 纯客户端渲染，避免 SSR ↔ CSR 初始 DOM 不一致导致的 hydration 报错
import dynamic from "next/dynamic";
import React from "react";
import {
  PlayCircle, StopCircle, StepBack, StepForward, Plus, Trash2, Copy, Send, Settings,
  ChevronUp, ChevronDown, Shuffle, ListChecks, CheckSquare, Square, Timer, Users, Trophy
} from "lucide-react";

/* ============ 小组件 ============ */
function Switch({ checked, onChange, ariaLabel = "toggle" }) {
  return (
    <label className="inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        className="sr-only peer"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-label={ariaLabel}
      />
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
  );
}

function RowSwitch({ label, desc, icon: Icon, value, onChange }) {
  return (
    <div className="flex items-center justify-between">
      <div className="text-sm">
        <div className="font-medium flex items-center gap-2">
          {Icon && <Icon className="h-4 w-4 text-slate-500" />} {label}
        </div>
        {desc && <div className="text-slate-500">{desc}</div>}
      </div>
      <Switch checked={value} onChange={onChange} ariaLabel={label} />
    </div>
  );
}

function Bars({ labels, values, colors }) {
  const total = Math.max(1, values.reduce((a, b) => a + b, 0));
  return (
    <div className="grid gap-2">
      {labels.map((lab, i) => {
        const pct = Math.round((values[i] / total) * 100);
        return (
          <div key={i}>
            <div className="flex justify-between text-sm">
              <span className="text-slate-700">{lab}</span>
              <span className="text-slate-500">{values[i]}（{pct}%）</span>
            </div>
            <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${pct}%`, background: colors?.[i] || "#10b981" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

const palette = ["#10b981","#6366f1","#f59e0b","#ef4444","#06b6d4","#a855f7"];

/* ============ 主页面（客户端） ============ */
function QuizPageInner() {
  // 初始题目（注意使用函数式初始化，避免每次渲染都重新创建）
  const [questions, setQuestions] = React.useState(() => ([
    qSingle("感知机可解的决策边界是？", ["线性可分", "非线性可分"], 0, 10, 30),
    qTF("交叉熵常用于分类任务。", true, 5, 20),
  ]));
  const [currentIdx, setCurrentIdx] = React.useState(0);
  const [live, setLive] = React.useState(false);
  const [reveal, setReveal] = React.useState(false);
  const [settings, setSettings] = React.useState({
    shuffleQuestions: false,
    shuffleOptions: true,
    showExplanation: true,
    allowRetake: false,
    totalTimeSec: 600,
  });

  const [counts, setCounts] = React.useState(() => questions.map(q => Array(q.options.length).fill(0)));
  const [board, setBoard] = React.useState([
    { name: "Alice", score: 18 },
    { name: "Bob", score: 15 },
    { name: "Cindy", score: 12 },
  ]);
  const sortedBoard = React.useMemo(() => [...board].sort((a,b)=>b.score-a.score), [board]);

  // 同步结果长度
  React.useEffect(() => {
    setCounts(prev => {
      const next = [...prev];
      next.length = questions.length;
      for (let i = 0; i < questions.length; i++) {
        const len = questions[i].options.length;
        next[i] = next[i]?.slice(0, len) || Array(len).fill(0);
        while (next[i].length < len) next[i].push(0);
      }
      return next;
    });
  }, [questions]);

  const cur = questions[currentIdx];
  const disabled = live && !reveal;

  const addQ = (q) => setQuestions(arr => [...arr, q]);
  const removeQ = (i) => { setQuestions(arr => arr.filter((_, idx) => idx !== i)); setCurrentIdx(i > 0 ? i - 1 : 0); };
  const moveQ = (i, dir) => {
    const j = i + dir; if (j < 0 || j >= questions.length) return;
    setQuestions(arr => swap(arr, i, j));
    setCounts(arr => swap(arr, i, j));
    setCurrentIdx(j);
  };

  const setChoiceText = (qi, ci, text) =>
    setQuestions(arr => {
      const n = [...arr];
      n[qi] = { ...n[qi], options: n[qi].options.map((t, idx) => (idx === ci ? text : t)) };
      return n;
    });

  const toggleCorrect = (qi, ci) =>
    setQuestions(arr => {
      const q = arr[qi];
      if (q.type === "single" || q.type === "tf") {
        const answers = q.options.map((_, idx) => idx === ci);
        return arr.map((qq, idx) => (idx === qi ? { ...qq, answers } : qq));
      }
      const answers = q.answers.map((v, idx) => (idx === ci ? !v : v));
      return arr.map((qq, idx) => (idx === qi ? { ...qq, answers } : qq));
    });

  const addChoice = (qi) =>
    setQuestions(arr => {
      const n = [...arr];
      n[qi] = {
        ...n[qi],
        options: [...n[qi].options, `选项 ${n[qi].options.length + 1}`],
        answers: [...n[qi].answers, false],
      };
      return n;
    });

  const removeChoice = (qi, ci) =>
    setQuestions(arr => {
      const n = [...arr];
      if (n[qi].options.length <= 2) return n;
      n[qi] = {
        ...n[qi],
        options: n[qi].options.filter((_, i) => i !== ci),
        answers: n[qi].answers.filter((_, i) => i !== ci),
      };
      return n;
    });

  const moveChoice = (qi, ci, dir) =>
    setQuestions(arr => {
      const n = [...arr];
      const q = n[qi];
      const j = ci + dir;
      if (j < 0 || j >= q.options.length) return n;
      n[qi] = { ...q, options: swap(q.options, ci, j), answers: swap(q.answers, ci, j) };
      return n;
    });

  // 直播控制
  const startQuiz = () => {
    let next = [...questions];
    if (settings.shuffleQuestions) next = shuffle(next);
    if (settings.shuffleOptions) next = next.map(q => ({ ...q, ...shuffleOptions(q) }));
    setQuestions(next);
    setCounts(next.map(q => Array(q.options.length).fill(0)));
    setCurrentIdx(0);
    setReveal(false);
    setLive(true);
  };
  const endQuiz = () => { setLive(false); setReveal(false); };
  const prevQ = () => { setCurrentIdx(i => Math.max(0, i - 1)); setReveal(false); };
  const nextQ = () => { setCurrentIdx(i => Math.min(questions.length - 1, i + 1)); setReveal(false); };
  const doReveal = () => setReveal(true);

  // 结果模拟（无后端）
  const simulateVote = (ci) =>
    setCounts(v => v.map((arr, qi) => (qi === currentIdx ? arr.map((x, i) => (i === ci ? x + 1 : x)) : arr)));
  const awardPointTo = (name, pts = cur?.points || 1) =>
    setBoard(b => b.map(s => (s.name === name ? { ...s, score: s.score + pts } : s)));

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-12 gap-4">
        {/* 左：题库编辑 */}
        <section className="col-span-12 lg:col-span-7 grid gap-4">
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <div className="text-base font-semibold">Quiz 题库</div>
                <div className="text-slate-500 text-sm">单选 / 多选 / 判断；支持上移下移、正确答案、分值和解析</div>
              </div>
              <div className="flex gap-2">
                <button onClick={()=>addQ(qSingle("新建单选题", ["A","B","C","D"], 0))}
                        className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50 flex items-center gap-2">
                  <ListChecks className="h-4 w-4" /> 单选
                </button>
                <button onClick={()=>addQ(qMulti("新建多选题", ["A","B","C","D"], [0,2]))}
                        className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50 flex items-center gap-2">
                  <CheckSquare className="h-4 w-4" /> 多选
                </button>
                <button onClick={()=>addQ(qTF("新建判断题", true))}
                        className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50 flex items-center gap-2">
                  <Square className="h-4 w-4" /> 判断
                </button>
              </div>
            </div>

            <div className="p-5 grid gap-3">
              {/* 题目列表 */}
              <div className="grid gap-2">
                {questions.map((q, i) => (
                  <button
                    key={q.id}
                    onClick={()=>setCurrentIdx(i)}
                    className={`w-full text-left rounded-xl border px-3 py-2 flex items-center justify-between
                      ${i===currentIdx ? "border-slate-900 bg-slate-50" : "hover:bg-slate-50"}`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-500 w-6">{i+1}</span>
                      <span className="text-sm">{q.title}</span>
                      <span className="text-xs text-slate-500">· {labelType(q.type)} · {q.points ?? 1}分</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        className="h-8 w-8 rounded-lg border hover:bg-slate-100 disabled:opacity-40"
                        disabled={i===0}
                        onClick={(e)=>{e.stopPropagation(); moveQ(i,-1);}}
                        title="上移"
                      >
                        <ChevronUp className="h-4 w-4 m-auto" />
                      </button>
                      <button
                        className="h-8 w-8 rounded-lg border hover:bg-slate-100 disabled:opacity-40"
                        disabled={i===questions.length-1}
                        onClick={(e)=>{e.stopPropagation(); moveQ(i,1);}}
                        title="下移"
                      >
                        <ChevronDown className="h-4 w-4 m-auto" />
                      </button>
                      <button
                        className="h-8 w-8 rounded-lg border hover:bg-rose-50 text-rose-600"
                        onClick={(e)=>{e.stopPropagation(); removeQ(i);}}
                        title="删除"
                      >
                        <Trash2 className="h-4 w-4 m-auto" />
                      </button>
                    </div>
                  </button>
                ))}
              </div>

              {/* 当前题编辑 */}
              {cur && (
                <div className="rounded-xl border p-4">
                  <div className="text-sm text-slate-600 mb-1">题干</div>
                  <input
                    className="w-full h-11 px-3 rounded-xl border"
                    value={cur.title}
                    disabled={disabled}
                    onChange={(e)=>editQ(currentIdx, { title: e.target.value }, setQuestions)}
                  />
                  <div className="grid md:grid-cols-2 gap-3 mt-3">
                    <div>
                      <div className="text-sm text-slate-600 mb-1">分值</div>
                      <input type="number" min={0} className="w-full h-10 px-3 rounded-xl border"
                             value={cur.points ?? 1}
                             disabled={disabled}
                             onChange={(e)=>editQ(currentIdx, { points: +e.target.value }, setQuestions)} />
                    </div>
                    <div>
                      <div className="text-sm text-slate-600 mb-1">单题时长（秒）</div>
                      <input type="number" min={0} className="w-full h-10 px-3 rounded-xl border"
                             value={cur.time ?? 30}
                             disabled={disabled}
                             onChange={(e)=>editQ(currentIdx, { time: +e.target.value }, setQuestions)} />
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="text-sm text-slate-600 mb-2">选项与正确答案</div>
                    <div className="grid gap-2">
                      {cur.options.map((opt, ci) => (
                        <div key={ci} className="flex items-center gap-2">
                          <button
                            className={`h-9 w-9 rounded-lg border ${cur.answers[ci] ? "bg-emerald-50 text-emerald-600" : "hover:bg-slate-50"}`}
                            onClick={()=>toggleCorrect(currentIdx, ci)}
                            disabled={disabled}
                            title="切换是否正确"
                          >
                            {cur.answers[ci] ? <CheckSquare className="h-4 w-4 m-auto" /> : <Square className="h-4 w-4 m-auto" />}
                          </button>
                          <input
                            className="flex-1 h-10 px-3 rounded-xl border"
                            value={opt}
                            disabled={disabled}
                            onChange={(e)=>setChoiceText(currentIdx, ci, e.target.value)}
                          />
                          <div className="flex gap-1">
                            <button className="h-9 w-9 rounded-lg border hover:bg-slate-50 disabled:opacity-40"
                                    disabled={disabled || ci===0}
                                    onClick={()=>moveChoice(currentIdx, ci, -1)} title="上移">
                              <ChevronUp className="h-4 w-4 m-auto" />
                            </button>
                            <button className="h-9 w-9 rounded-lg border hover:bg-slate-50 disabled:opacity-40"
                                    disabled={disabled || ci===cur.options.length-1}
                                    onClick={()=>moveChoice(currentIdx, ci, 1)} title="下移">
                              <ChevronDown className="h-4 w-4 m-auto" />
                            </button>
                            <button className="h-9 w-9 rounded-lg border hover:bg-rose-50 text-rose-600 disabled:opacity-40"
                                    disabled={disabled || cur.options.length<=2}
                                    onClick={()=>removeChoice(currentIdx, ci)} title="删除">
                              <Trash2 className="h-4 w-4 m-auto" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2">
                      <button className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50 disabled:opacity-40"
                              disabled={disabled || cur.options.length>=8}
                              onClick={()=>addChoice(currentIdx)}>
                        <Plus className="h-4 w-4 inline mr-2" /> 新增选项
                      </button>
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="text-sm text-slate-600 mb-1">解析/点评（公布答案后显示）</div>
                    <textarea
                      rows={3}
                      className="w-full px-3 py-2 rounded-xl border"
                      value={cur.explain || ""}
                      disabled={disabled}
                      onChange={(e)=>editQ(currentIdx, { explain: e.target.value }, setQuestions)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Quiz 全局设置 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold">设置</div>
            </div>
            <div className="p-5 grid gap-4">
              <RowSwitch label="随机题目顺序" icon={Shuffle} value={settings.shuffleQuestions}
                         onChange={(v)=>setSettings(s=>({...s, shuffleQuestions:v}))} />
              <RowSwitch label="随机选项顺序" icon={Shuffle} value={settings.shuffleOptions}
                         onChange={(v)=>setSettings(s=>({...s, shuffleOptions:v}))} />
              <RowSwitch label="公布答案后显示解析" icon={ListChecks} value={settings.showExplanation}
                         onChange={(v)=>setSettings(s=>({...s, showExplanation:v}))} />
              <RowSwitch label="允许重做" icon={Settings} value={settings.allowRetake}
                         onChange={(v)=>setSettings(s=>({...s, allowRetake:v}))} />
              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <div className="font-medium">总时长</div>
                  <div className="text-slate-500">单位：秒</div>
                </div>
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4 text-slate-500" />
                  <input type="number" min={0} className="w-28 h-10 px-3 rounded-xl border text-right"
                         value={settings.totalTimeSec}
                         onChange={(e)=>setSettings(s=>({...s, totalTimeSec:+e.target.value}))} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 右：直播控制 + 结果预览 */}
        <section className="col-span-12 lg:col-span-5 grid gap-4">
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <div className="text-base font-semibold">Live 控制</div>
                <div className="text-slate-500 text-sm">开始/切题/公布答案/结束 · 分享入口</div>
              </div>
              <div className="flex gap-2">
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2"
                        onClick={()=>navigator.clipboard?.writeText("https://example.com/join/QUIZ-ROOM")}>
                  <Copy className="h-4 w-4" /> 复制链接
                </button>
                <button className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2">
                  <Send className="h-4 w-4" /> 发送到课堂
                </button>
              </div>
            </div>
            <div className="p-5 grid gap-3">
              <div className="flex flex-wrap gap-2">
                {!live ? (
                  <button className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm flex items-center gap-2"
                          onClick={startQuiz}>
                    <PlayCircle className="h-5 w-5" /> 开始
                  </button>
                ) : (
                  <>
                    <button className="h-10 px-4 rounded-xl border text-sm flex items-center gap-2"
                            onClick={prevQ} disabled={currentIdx===0}>
                      <StepBack className="h-5 w-5" /> 上一题
                    </button>
                    <button className="h-10 px-4 rounded-xl border text-sm flex items-center gap-2"
                            onClick={nextQ} disabled={currentIdx===questions.length-1}>
                      <StepForward className="h-5 w-5" /> 下一题
                    </button>
                    {!reveal ? (
                      <button className="h-10 px-4 rounded-xl bg-slate-900 text-white text-sm flex items-center gap-2"
                              onClick={doReveal}>
                        <ListChecks className="h-5 w-5" /> 公布答案
                      </button>
                    ) : (
                      <button className="h-10 px-4 rounded-xl bg-slate-100 text-sm" onClick={()=>setReveal(false)}>
                        取消公布
                      </button>
                    )}
                    <button className="h-10 px-4 rounded-xl bg-slate-100 text-sm flex items-center gap-2"
                            onClick={endQuiz}>
                      <StopCircle className="h-5 w-5" /> 结束
                    </button>
                  </>
                )}
              </div>
              <div className="flex items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2"><Users className="h-4 w-4" /> 在线：— 人</div>
                <div className="flex items-center gap-2"><Timer className="h-4 w-4" /> 当前题：{currentIdx+1}/{questions.length}</div>
              </div>
            </div>
          </div>

          {/* 当前题结果 + 模拟按钮 */}
          {cur && (
            <div className="rounded-2xl bg-white border">
              <div className="p-5 border-b">
                <div className="text-base font-semibold">当前题 · 结果预览</div>
                <div className="text-slate-500 text-sm">{labelType(cur.type)} · {cur.points ?? 1}分</div>
              </div>
              <div className="p-5 grid gap-3">
                <div className="text-sm font-medium">{cur.title}</div>
                <Bars labels={cur.options} values={counts[currentIdx]} colors={palette} />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t">
                  {cur.options.map((t, i) => (
                    <button key={i} onClick={()=>simulateVote(i)}
                            className="h-9 px-3 rounded-xl border text-sm hover:bg-slate-50">
                      模拟 +1「{t}」
                    </button>
                  ))}
                </div>

                {reveal && (
                  <div className="mt-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-sm">
                    <div className="font-medium text-emerald-700">✅ 正确答案：</div>
                    <div className="text-emerald-700">
                      {cur.options.map((t,i)=>cur.answers[i] ? <span key={i} className="mr-2">{t}</span> : null)}
                    </div>
                    {cur.explain && <div className="text-slate-700 mt-2">{cur.explain}</div>}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 排行榜（演示） */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b flex items-center justify-between">
              <div className="text-base font-semibold flex items-center gap-2">
                <Trophy className="h-5 w-5" /> 排行榜（示意）
              </div>
              <button className="h-9 px-3 rounded-xl border text-sm"
                      onClick={()=>awardPointTo("Alice", cur?.points ?? 1)}>
                给 Alice 奖励当前题分
              </button>
            </div>
            <div className="p-5">
              <table className="w-full text-sm">
                <thead className="text-left text-slate-500">
                  <tr><th className="py-2">学生</th><th className="py-2 text-right">得分</th></tr>
                </thead>
                <tbody>
                  {sortedBoard.map(s=>(
                    <tr key={s.name} className="border-t">
                      <td className="py-2">{s.name}</td>
                      <td className="py-2 text-right">{s.score}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="text-xs text-slate-500 mt-2">* 演示数据。接入后端后以真实成绩替换。</p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/* ============ 工具 & 模板函数 ============ */
const uid = () => Math.random().toString(36).slice(2, 9);
const labelType = (t) => t === "single" ? "单选" : t === "multi" ? "多选" : "判断";

function qSingle(title, options, correctIndex = 0, points = 10, time = 30) {
  const opts = options || ["A","B","C","D"];
  const answers = opts.map((_, i) => i === correctIndex);
  return { id: uid(), type: "single", title, options: opts, answers, points, time, explain: "" };
}
function qMulti(title, options, correctIdxArr = [0,1], points = 10, time = 30) {
  const opts = options || ["A","B","C","D"];
  const answers = opts.map((_, i) => correctIdxArr.includes(i));
  return { id: uid(), type: "multi", title, options: opts, answers, points, time, explain: "" };
}
function qTF(title, isTrue = true, points = 5, time = 20) {
  const opts = ["正确", "错误"];
  const answers = isTrue ? [true, false] : [false, true];
  return { id: uid(), type: "tf", title, options: opts, answers, points, time, explain: "" };
}
function editQ(qi, patch, setQuestions) {
  setQuestions(arr => arr.map((q, idx) => (idx === qi ? { ...q, ...patch } : q)));
}
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function swap(arr, i, j) {
  const a = [...arr];
  [a[i], a[j]] = [a[j], a[i]];
  return a;
}
function shuffleOptions(q) {
  const idx = q.options.map((_, i) => i);
  const order = shuffle(idx);
  return {
    options: order.map(i => q.options[i]),
    answers: order.map(i => q.answers[i]),
  };
}

/* 关键：关闭 SSR，避免首屏 DOM 不一致 */
export default dynamic(() => Promise.resolve(QuizPageInner), { ssr: false });
    