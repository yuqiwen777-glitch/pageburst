const $ = (id) => document.getElementById(id);
const names = ["逐本 FIFO", "预览优先", "短书优先"],
  fmt = (x) => Number(x.toFixed(2));
function fields(id, rows) {
  $(id).innerHTML = rows
    .map(
      ([key, title, val, min, max, step]) =>
        `<label>${title}<input id="${key}" type="number" required min="${min}" max="${max}" value="${val}" step="${step || 1}"></label>`,
    )
    .join("");
}
fields("gen", [
  ["books", "绘本数", 50, 1, 500],
  ["pages", "每本页数", 8, 1, 50],
  ["gap", "到达间隔", 0, 0, 120, 0.1],
  ["rate", "首轮失败 %", 10, 0, 100],
  ["seed", "随机种子", 42, 0, 999999],
]);
fields("opts", [
  ["slots", "并发槽位", 6, 1, 64],
  ["delay", "重试退避", 2, 0, 3600, 0.1],
  ["goal", "预览 P95 目标", 60, 0.1, 86400, 0.1],
  ["max", "扫描上限", 12, 1, 64],
]);
let imported = null;
function download(name, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(obj)]));
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function run() {
  const [n, p, gap, rate, seed, k, delay, goal, max] = [
    "books",
    "pages",
    "gap",
    "rate",
    "seed",
    "slots",
    "delay",
    "goal",
    "max",
  ].map((id) => +$(id).value);
  try {
    const work = imported || generate(n, p, rate, seed, gap);
    const results = policies.map((policy) => simulate(work, k, policy, delay));
    const [fifo, preview] = results;
    const largest = Math.max(...results.map((x) => x.done));
    $("msg").textContent = "";
    $("results").innerHTML =
      `<div class="stats"><div>预览优先 · 首张 P95<b>${fmt(preview.first)} s</b></div><div>较 FIFO 节省<b>${fmt(fifo.first - preview.first)} s</b></div><div>整本 P95 变化<b>${fmt(preview.done - fifo.done)} s</b></div><div>重试次数<b>${fifo.retries}</b></div></div>
 <section><div class="row"><h2>策略比较 · ${work.length} 本 / ${k} 槽位</h2><button id="save">导出负载与轨迹</button></div>
 <div class="scroll"><table><thead><tr><th>策略</th><th>首张 P95</th><th>整本 P50</th><th>整本 P95</th><th>总历时</th><th>利用率</th></tr></thead><tbody>${results.map((r, i) => `<tr><td>${names[i]}</td><td>${fmt(r.first)} ${r.first <= goal ? "✓" : ""}</td><td>${fmt(r.median)}</td><td>${fmt(r.done)}</td><td>${fmt(r.total)}</td><td>${fmt(100 * r.util)}%</td></tr>`).join("")}</tbody></table></div>
 <p>同一时间尺度下的 P95　<span style="color:#006d62">■ 首张</span>　<span style="color:#7488bd">■ 整本</span></p>
 ${results.map((r, i) => `<p>${names[i]}</p><div class="bar" style="width:${(100 * r.first) / largest}%"></div><div class="bar" style="margin-top:5px;background:#7488bd;width:${(100 * r.done) / largest}%"></div>`).join("")}</section>
 <section><div class="row"><h2>容量扫描</h2><button class="primary" id="scan">扫描 1–${max} 个槽位</button></div><p>枚举首次达到首张 P95 ≤ ${goal} 秒的并发数。预览优先按页码排序，短书优先按初始页数排序。</p><div id="curve"></div></section>
 <section><div class="row"><h2>槽位时间线</h2><select id="pick" aria-label="时间线策略">${names.map((x) => "<option>" + x + "</option>").join("")}</select></div><canvas id="time" class="timeline" width="1600" height="360"></canvas><small>从最早到达至全部完成。深绿为第一页，浅绿为其他页，橙色为重试，每行代表一个槽位。</small></section>`;
    let capacity = null;
    $("save").onclick = () =>
      download("experiment", { work, results, capacity, goal, delay });
    $("scan").onclick = () => {
      capacity = sweep(work, max, goal, delay);
      $("curve").innerHTML =
        capacity
          .map(
            (v, i) =>
              "<p>" +
              names[i] +
              "　<b>" +
              (v.min ?? "范围内未达到") +
              "</b></p>",
          )
          .join("") +
        '<details><summary>查看各槽位的首张 P95</summary><div class="scroll"><table><tr><th>槽位</th>' +
        names.map((x) => "<th>" + x + "</th>").join("") +
        "</tr>" +
        capacity[0].curve
          .map(
            (v, j) =>
              "<tr><td>" +
              v.slots +
              "</td>" +
              capacity
                .map((x) => "<td>" + fmt(x.curve[j].first) + "</td>")
                .join("") +
              "</tr>",
          )
          .join("") +
        "</table></div></details>";
    };
    function paint() {
      const r = results[$("pick").selectedIndex],
        ctx = $("time").getContext("2d"),
        origin = Math.min(...work.map((x) => x.arrival));
      ctx.clearRect(0, 0, 1600, 360);
      for (const t of r.trace) {
        ctx.fillStyle =
          t.attempt > 1 ? "#df7931" : t.page === 1 ? "#066154" : "#96d6c6";
        ctx.fillRect(
          ((t.start - origin) * 1600) / r.total,
          (t.slot * 360) / k,
          Math.max(0.4, ((t.end - t.start) * 1600) / r.total - 0.6),
          360 / k - 2,
        );
      }
    }
    $("pick").onchange = paint;
    paint();
  } catch (e) {
    $("msg").textContent = e.message;
    $("results").replaceChildren();
  }
}
$("sample").onclick = () =>
  download("sample", [
    { id: "A", arrival: 0, pages: [3, 5, [2, 3], 5] },
    { id: "B", arrival: 1, pages: [2, 3] },
  ]);
$("reset").onclick = () => {
  imported = null;
  $("title").textContent = "合成负载";
  $("gen").hidden = false;
  $("gen").style.display = "grid";
  $("upload").value = "";
  run();
};
$("upload").onchange = async (e) => {
  try {
    const f = e.target.files[0];
    if (!f) return;
    check(f.size < 30000000, "文件过大");
    const x = JSON.parse(await f.text());
    imported = validate(x.work ?? x);
    $("title").textContent = "回放 · " + f.name;
    $("gen").style.display = "none";
    run();
  } catch (err) {
    $("msg").textContent = "导入失败，保留上一实验。" + err.message;
  }
};
$("form").oninput = (e) => {
  if (e.target.type === "number")
    $("msg").textContent = "参数已更改，请重新运行。";
};
$("form").onsubmit = (e) => {
  e.preventDefault();
  run();
};
run();
