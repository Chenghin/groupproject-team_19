// pages/teacher/short-answer.js
// 纯客户端渲染，防止 SSR ↔ CSR 初始 DOM 不一致
import dynamic from "next/dynamic";
import React from "react";
import {
  PlayCircle, StopCircle, Send, Copy, Settings, Timer, Users, Eye, EyeOff,
  Search, Filter, Download, Star, Flag, Check, X, ThumbsUp, ChevronUp, ChevronDown
} from "lucide-react";

/* --------------------- 通用小组件 --------------------- */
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
      <span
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
const uid = () => Math.random().toString(36).slice(2, 9);

/* --------------------- 页面主体 --------------------- */
function ShortAnswerPageInner() {
  // 题目与设置
  const [question, setQuestion] = React.useState(() => ({
    title: "梯度消失产生的根因？如何缓解？",
    prompt:
      "请用 2–3 句话说明深层神经网络中的梯度消失现象的原因，并给出两种工程上可行的缓解策略。",
    modelAnswer:
      "根因可包括：饱和激活函数导致梯度趋零、深层连乘带来的梯度衰减、参数初始化不当等。缓解策略如：使用ReLU/LeakyReLU、残差连接、BatchNorm、合适初始化（He/Xavier）、合理学习率与归一化等。",
    keywords: "vanishing gradient,饱和,ReLU,残差,ResNet,BatchNorm,He 初始化,Xavier,归一化,学习率",
    points: 10,
    timeSec: 180,
    minChars: 30,
    maxChars: 400,
    allowResubmit: false,
    anonymousMode: true,
    showWordCount: true,
  }));
  const kwList = React.useMemo(
    () =>
      question.keywords
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [question.keywords]
  );

  // 课堂控制
  const [live, setLive] = React.useState(false);
  const [reveal, setReveal] = React.useState(false); // 公布参考答案与优秀作答
  const [showNames, setShowNames] = React.useState(!question.anonymousMode);

  // 回答流（示例为本地状态，接后端后替换）
  const [answers, setAnswers] = React.useState([]);
  const [filter, setFilter] = React.useState({ q: "", status: "all", sort: "time_desc" });

  // 计时（示意）
  const [secLeft, setSecLeft] = React.useState(question.timeSec);
  React.useEffect(() => {
    if (!live) return;
    setSecLeft(question.timeSec);
    const t = setInterval(() => {
      setSecLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  // 统计
  const gradedCount = answers.filter((a) => a.status === "graded").length;

  // 直播控制
  const start = () => {
    setAnswers([]); // 每次开始清空（也可保留历史）
    setReveal(false);
    setLive(true);
  };
  const end = () => {
    setLive(false);
  };
  const copyLink = () => {
    navigator.clipboard?.writeText("https://example.com/join/SHORT-ANSWER");
  };
  const sendToClass = () => {
    // 你的广播逻辑
  };

  // 模拟答案（无后端时用于演示）
  const simulateOne = () => {
    const demo = pickOne(DEMO_ANSWERS);
    pushAnswer(demo.name, demo.text);
  };
  const simulateBatch = (n = 3) => {
    for (let i = 0; i < n; i++) simulateOne();
  };
  const pushAnswer = (name, text) => {
    const fullName = question.anonymousMode ? "匿名同学" : name;
    const hit = matchKeywords(text, kwList);
    setAnswers((arr) => [
      ...arr,
      {
        id: uid(),
        name: fullName,
        rawName: name,
        text,
        time: Date.now(),
        status: "unreviewed", // unreviewed | graded | flagged
        score: null,
        feedback: "",
        hits: hit,
        len: text.length,
        starred: false,
      },
    ]);
  };

  // 自动评分（按关键词命中占比给分）
  const autoGrade = (onlyUnreviewed = true) => {
    setAnswers((arr) =>
      arr.map((a) => {
        if (onlyUnreviewed && a.status !== "unreviewed") return a;
        const ratio = kwList.length ? a.hits.length / kwList.length : 0;
        const score = Math.round(ratio * question.points);
        return { ...a, score, status: "graded" };
      })
    );
  };

  // 导出 CSV
  const exportCSV = () => {
    const header = [
      "id",
      "name",
      "time",
      "status",
      "score",
      "length",
      "hits",
      "text",
      "feedback",
    ];
    const rows = answers.map((a) => [
      a.id,
      a.name,
      new Date(a.time).toLocaleString(),
      a.status,
      a.score == null ? "" : a.score,
      a.len,
      a.hits.join("|"),
      a.text.replace(/\n/g, " "),
      a.feedback?.replace(/\n/g, " "),
    ]);
    const csv =
      header.join(",") +
      "\n" +
      rows.map((r) => r.map(escapeCSV).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `short_answer_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // 过滤/排序
  const shown = React.useMemo(() => {
    let arr = [...answers];
    const q = filter.q.trim().toLowerCase();
    if (q) {
      arr = arr.filter(
        (a) =>
          a.text.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.hits.join(",").toLowerCase().includes(q)
      );
    }
    if (filter.status !== "all") {
      arr = arr.filter((a) => a.status === filter.status);
    }
    switch (filter.sort) {
      case "time_desc":
        arr.sort((a, b) => b.time - a.time);
        break;
      case "time_asc":
        arr.sort((a, b) => a.time - b.time);
        break;
      case "score_desc":
        arr.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
        break;
      case "len_desc":
        arr.sort((a, b) => b.len - a.len);
        break;
      default:
        break;
    }
    return arr;
  }, [answers, filter]);

  // 优秀作答（公布时展示 Top-N）
  const topAnswers = React.useMemo(() => {
    const graded = answers.filter((a) => a.status === "graded" && a.score != null);
    return graded.sort((a, b) => (b.score ?? 0) - (a.score ?? 0)).slice(0, 3);
  }, [answers]);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-12 gap-4">
        {/* 左：题干与设置 */}
        <section className="col-span-12 lg:col-span-7 grid gap-4">
          {/* 题干编辑 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold">简答题 · 教师端</div>
              <div className="text-slate-500 text-sm">编辑题干 / 关键词（用于自动评分与高亮）/ 参考答案</div>
            </div>
            <div className="p-5 grid gap-3">
              <div>
                <div className="text-sm text-slate-600 mb-1">题目标题</div>
                <input
                  className="w-full h-11 px-3 rounded-xl border"
                  value={question.title}
                  onChange={(e) => setQuestion((q) => ({ ...q, title: e.target.value }))}
                />
              </div>
              <div>
                <div className="text-sm text-slate-600 mb-1">题干描述</div>
                <textarea
                  rows={3}
                  className="w-full px-3 py-2 rounded-xl border"
                  value={question.prompt}
                  onChange={(e) => setQuestion((q) => ({ ...q, prompt: e.target.value }))}
                />
              </div>

              <div className="grid md:grid-cols-2 gap-3">
                <div>
                  <div className="text-sm text-slate-600 mb-1">关键词（逗号分隔）</div>
                  <input
                    className="w-full h-11 px-3 rounded-xl border"
                    placeholder="例：vanishing gradient, ReLU, BatchNorm, 残差"
                    value={question.keywords}
                    onChange={(e) => setQuestion((q) => ({ ...q, keywords: e.target.value }))}
                  />
                  {!!kwList.length && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {kwList.map((k) => (
                        <span key={k} className="px-2 py-0.5 rounded-full bg-slate-100 text-xs border">
                          {k}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="text-sm text-slate-600 mb-1">满分（分）</div>
                    <input
                      type="number"
                      min={0}
                      className="w-full h-11 px-3 rounded-xl border"
                      value={question.points}
                      onChange={(e) => setQuestion((q) => ({ ...q, points: +e.target.value || 0 }))}
                    />
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">计时（秒）</div>
                    <input
                      type="number"
                      min={0}
                      className="w-full h-11 px-3 rounded-xl border"
                      value={question.timeSec}
                      onChange={(e) => setQuestion((q) => ({ ...q, timeSec: +e.target.value || 0 }))}
                    />
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">最少字数</div>
                    <input
                      type="number"
                      min={0}
                      className="w-full h-11 px-3 rounded-xl border"
                      value={question.minChars}
                      onChange={(e) => setQuestion((q) => ({ ...q, minChars: +e.target.value || 0 }))}
                    />
                  </div>
                  <div>
                    <div className="text-sm text-slate-600 mb-1">最多字数</div>
                    <input
                      type="number"
                      min={10}
                      className="w-full h-11 px-3 rounded-xl border"
                      value={question.maxChars}
                      onChange={(e) => setQuestion((q) => ({ ...q, maxChars: +e.target.value || 0 }))}
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="text-sm text-slate-600 mb-1">参考答案 / Rubric 提示</div>
                <textarea
                  rows={4}
                  className="w-full px-3 py-2 rounded-xl border"
                  value={question.modelAnswer}
                  onChange={(e) => setQuestion((q) => ({ ...q, modelAnswer: e.target.value }))}
                />
                <p className="text-xs text-slate-500 mt-1">
                  * 学生端不直接展示，只有在公布时刻或课后回看时显示。
                </p>
              </div>
            </div>
          </div>

          {/* 设置 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b">
              <div className="text-base font-semibold">显示与作答设置</div>
            </div>
            <div className="p-5 grid gap-4">
              <RowSwitch
                label="允许重交"
                icon={Settings}
                value={question.allowResubmit}
                onChange={(v) => setQuestion((q) => ({ ...q, allowResubmit: v }))}
              />
              <RowSwitch
                label="匿名模式（学生端隐藏姓名）"
                icon={EyeOff}
                value={question.anonymousMode}
                onChange={(v) => {
                  setQuestion((q) => ({ ...q, anonymousMode: v }));
                  setShowNames(!v);
                }}
              />
              <RowSwitch
                label="学生端显示字数"
                icon={Timer}
                value={question.showWordCount}
                onChange={(v) => setQuestion((q) => ({ ...q, showWordCount: v }))}
              />
            </div>
          </div>
        </section>

        {/* 右：直播控制 + 回答流 */}
        <section className="col-span-12 lg:col-span-5 grid gap-4">
          {/* 控制台 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <div className="text-base font-semibold">Live 控制</div>
                <div className="text-slate-500 text-sm">开始/结束 · 公布答案/优秀作答 · 分享入口</div>
              </div>
              <div className="flex gap-2">
                <button
                  className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2"
                  onClick={copyLink}
                >
                  <Copy className="h-4 w-4" /> 复制链接
                </button>
                <button
                  className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2"
                  onClick={sendToClass}
                >
                  <Send className="h-4 w-4" /> 发送到课堂
                </button>
              </div>
            </div>
            <div className="p-5 grid gap-3">
              <div className="flex flex-wrap gap-2">
                {!live ? (
                  <button
                    className="h-10 px-4 rounded-xl bg-emerald-600 text-white text-sm flex items-center gap-2"
                    onClick={start}
                  >
                    <PlayCircle className="h-5 w-5" /> 开始作答
                  </button>
                ) : (
                  <button
                    className="h-10 px-4 rounded-xl bg-slate-100 text-sm flex items-center gap-2"
                    onClick={end}
                  >
                    <StopCircle className="h-5 w-5" /> 结束作答
                  </button>
                )}

                {!reveal ? (
                  <button
                    className="h-10 px-4 rounded-xl bg-slate-900 text-white text-sm flex items-center gap-2"
                    onClick={() => setReveal(true)}
                  >
                    <Eye className="h-5 w-5" /> 公布参考答案/优秀作答
                  </button>
                ) : (
                  <button
                    className="h-10 px-4 rounded-xl bg-slate-100 text-sm flex items-center gap-2"
                    onClick={() => setReveal(false)}
                  >
                    <EyeOff className="h-5 w-5" /> 收起公布
                  </button>
                )}

                <button
                  className="h-10 px-4 rounded-xl border text-sm"
                  onClick={() => setShowNames((v) => !v)}
                >
                  {showNames ? "隐藏姓名" : "显示姓名"}
                </button>
              </div>

              <div className="flex items-center gap-6 text-sm text-slate-600">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" /> 已收回答：{answers.length}（已评 {gradedCount}）
                </div>
                <div className="flex items-center gap-2">
                  <Timer className="h-4 w-4" /> 倒计时：{secLeft}s
                </div>
              </div>

              {/* 公布区 */}
              {reveal && (
                <div className="rounded-xl border bg-emerald-50 p-3">
                  <div className="text-sm font-semibold text-emerald-700 mb-1">参考答案（节选）</div>
                  <p className="text-sm text-emerald-800">{question.modelAnswer}</p>
                  {topAnswers.length > 0 && (
                    <>
                      <div className="text-sm font-semibold text-emerald-700 mt-3 mb-1">优秀作答（Top 3）</div>
                      <div className="grid gap-2">
                        {topAnswers.map((a) => (
                          <div key={a.id} className="rounded-lg border bg-white p-2 text-sm">
                            <div className="flex items-center justify-between mb-1">
                              <div className="text-slate-600">
                                {showNames ? a.name : "匿名同学"} · {a.score} / {question.points}
                              </div>
                              <div className="flex gap-1">
                                {a.hits.map((h) => (
                                  <span
                                    key={h}
                                    className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs border border-emerald-200"
                                  >
                                    {h}
                                  </span>
                                ))}
                              </div>
                            </div>
                            <div className="text-slate-800">{a.text}</div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 回答流 & 批改台 */}
          <div className="rounded-2xl bg-white border">
            <div className="p-5 border-b flex items-center justify-between">
              <div className="text-base font-semibold">回答流 & 批改</div>
              <div className="flex gap-2">
                <button
                  className="h-9 px-3 rounded-xl border text-sm flex items-center gap-2"
                  onClick={() => simulateBatch(3)}
                >
                  <ChevronDown className="h-4 w-4" /> 模拟 3 条
                </button>
                <button
                  className="h-9 px-3 rounded-xl border text-sm"
                  onClick={() => autoGrade(true)}
                >
                  自动评分（仅未评）
                </button>
                <button className="h-9 px-3 rounded-xl border text-sm" onClick={exportCSV}>
                  <Download className="h-4 w-4 inline mr-1" />
                  导出 CSV
                </button>
              </div>
            </div>

            {/* 过滤条 */}
            <div className="px-5 py-3 border-b flex flex-wrap items-center gap-3">
              <div className="relative">
                <Search className="h-4 w-4 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
                <input
                  className="h-9 pl-8 pr-3 rounded-xl border text-sm"
                  placeholder="搜索姓名/文本/关键词"
                  value={filter.q}
                  onChange={(e) => setFilter((f) => ({ ...f, q: e.target.value }))}
                />
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  className="h-9 rounded-xl border px-2"
                  value={filter.status}
                  onChange={(e) => setFilter((f) => ({ ...f, status: e.target.value }))}
                >
                  <option value="all">全部</option>
                  <option value="unreviewed">未批改</option>
                  <option value="graded">已批改</option>
                  <option value="flagged">已标记</option>
                </select>
                <select
                  className="h-9 rounded-xl border px-2"
                  value={filter.sort}
                  onChange={(e) => setFilter((f) => ({ ...f, sort: e.target.value }))}
                >
                  <option value="time_desc">按时间（新→旧）</option>
                  <option value="time_asc">按时间（旧→新）</option>
                  <option value="score_desc">按分数（高→低）</option>
                  <option value="len_desc">按字数（多→少）</option>
                </select>
              </div>
            </div>

            {/* 列表 */}
            <div className="p-5 grid gap-3">
              {shown.length === 0 && (
                <div className="text-sm text-slate-500">暂无回答。你可以点击「模拟 3 条」查看效果。</div>
              )}
              {shown.map((a) => (
                <AnswerCard
                  key={a.id}
                  a={a}
                  showNames={showNames}
                  points={question.points}
                  kwList={kwList}
                  onUpdate={(patch) =>
                    setAnswers((arr) => arr.map((x) => (x.id === a.id ? { ...x, ...patch } : x)))
                  }
                />
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

/* --------------------- 子组件：回答卡片 --------------------- */
function AnswerCard({ a, showNames, points, kwList, onUpdate }) {
  const statusColor =
    a.status === "graded"
      ? "border-emerald-300 bg-emerald-50"
      : a.status === "flagged"
      ? "border-amber-300 bg-amber-50"
      : "border-slate-200 bg-white";
  return (
    <div className={`rounded-xl border ${statusColor} p-3`}>
      <div className="flex items-center justify-between">
        <div className="text-sm text-slate-600">
          {showNames ? a.name : "匿名同学"} · {new Date(a.time).toLocaleTimeString()}
          <span className="ml-2 text-slate-400">({a.len} 字)</span>
          {a.score != null && (
            <span className="ml-2 text-emerald-700 font-medium">
              得分 {a.score} / {points}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button
            className={`h-8 w-8 rounded-lg border hover:bg-slate-50 ${
              a.starred ? "text-amber-600" : ""
            }`}
            title="星标"
            onClick={() => onUpdate({ starred: !a.starred })}
          >
            <Star className="h-4 w-4 m-auto" />
          </button>
          <button
            className={`h-8 w-8 rounded-lg border hover:bg-slate-50 ${
              a.status === "flagged" ? "text-amber-700" : ""
            }`}
            title="标记复查"
            onClick={() =>
              onUpdate({ status: a.status === "flagged" ? "unreviewed" : "flagged" })
            }
          >
            <Flag className="h-4 w-4 m-auto" />
          </button>
        </div>
      </div>

      <div className="mt-2 text-slate-800 whitespace-pre-wrap">{a.text}</div>

      {/* 关键词命中 */}
      <div className="mt-2 flex flex-wrap gap-1">
        {kwList.length > 0 ? (
          a.hits.length > 0 ? (
            a.hits.map((h) => (
              <span
                key={h}
                className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs border border-emerald-200"
              >
                命中：{h}
              </span>
            ))
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs border">
              未命中关键词
            </span>
          )
        ) : null}
      </div>

      {/* 批改操作 */}
      <div className="mt-3 grid md:grid-cols-2 gap-2">
        <div className="flex items-center gap-2">
          <button
            className="h-9 px-3 rounded-xl border text-sm hover:bg-emerald-50 text-emerald-700"
            onClick={() => onUpdate({ score: points, status: "graded" })}
            title="满分"
          >
            <Check className="h-4 w-4 inline mr-1" />
            正确（满分）
          </button>
          <button
            className="h-9 px-3 rounded-xl border text-sm hover:bg-amber-50 text-amber-700"
            onClick={() => onUpdate({ score: Math.round(points * 0.6), status: "graded" })}
            title="部分正确"
          >
            <ThumbsUp className="h-4 w-4 inline mr-1" />
            部分正确
          </button>
          <button
            className="h-9 px-3 rounded-xl border text-sm hover:bg-rose-50 text-rose-700"
            onClick={() => onUpdate({ score: 0, status: "graded" })}
            title="不正确"
          >
            <X className="h-4 w-4 inline mr-1" />
            不正确
          </button>
        </div>
        <div className="flex items-center gap-2 justify-end">
          <span className="text-sm text-slate-600">自定义得分</span>
          <input
            type="number"
            className="h-9 w-24 rounded-xl border px-2 text-right"
            value={a.score ?? ""}
            onChange={(e) =>
              onUpdate({
                score: e.target.value === "" ? null : +e.target.value,
                status: "graded",
              })
            }
            min={0}
          />
        </div>
      </div>

      <div className="mt-2">
        <textarea
          rows={2}
          className="w-full px-3 py-2 rounded-xl border text-sm"
          placeholder="给出简短反馈（可选）"
          value={a.feedback}
          onChange={(e) => onUpdate({ feedback: e.target.value })}
        />
      </div>
    </div>
  );
}

/* --------------------- 工具函数 & 演示数据 --------------------- */
function matchKeywords(text, kws) {
  const t = (text || "").toLowerCase();
  const hit = [];
  kws.forEach((k) => {
    const kk = k.toLowerCase();
    if (!kk) return;
    if (t.includes(kk)) hit.push(k);
  });
  return [...new Set(hit)];
}
function escapeCSV(s) {
  const str = String(s ?? "");
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}
function pickOne(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
const DEMO_ANSWERS = [
  {
    name: "Alice",
    text:
      "深层网络中饱和激活（如 sigmoid/tanh）会让梯度变小，连乘后在前层几乎为零。可用 ReLU 系列、BatchNorm、合理初始化（He/Xavier）与残差连接缓解。",
  },
  {
    name: "Bob",
    text:
      "梯度消失来自链式求导的梯度衰减以及不当初始化。工程上可以使用 ResNet 的残差结构和 Batch Normalization，同时配合较小学习率与良好初始化。",
  },
  {
    name: "Cindy",
    text:
      "因为 sigmoid 饱和区导数接近 0，深层连乘后前层拿不到有效梯度。建议换 ReLU/LeakyReLU，引入残差/跳连，或采用 He 初始化与BN稳定分布。",
  },
  {
    name: "David",
    text:
      "本质是链式法则导致的梯度衰减。解决：使用非饱和激活（ReLU）、标准化（BN）、残差结构，以及合理的参数初始化方法如 Xavier/He。",
  },
];

/* 关闭 SSR 导出 */
export default dynamic(() => Promise.resolve(ShortAnswerPageInner), { ssr: false });
