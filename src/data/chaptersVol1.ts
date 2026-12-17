import type { Chapter } from '@/domain/types'
import { fq, q } from './helpers'

/** 卷一「初入山门」：三页残页。 */
export const chaptersVol1: Record<string, Chapter> = {
  '1-1': {
    id: '1-1',
    vol: 1,
    idx: 1,
    tag: '第一式 · 山门三问',
    name: '何为 Prometheus',
    lesson: {
      title: '山门规矩',
      blocks: [
        {
          p: 'Prometheus 是开源监控系统，也是 CNCF 的毕业项目。它最鲜明的脾气是**拉取（pull）**：由自己按时辰去目标的 HTTP 接口上取数，而不是坐等别人来汇报。',
        },
        {
          p: '取数的地方默认是目标的 `/metrics` 路径；把系统指标翻译成 Prometheus 能读的格式的组件，叫 **Exporter**。取回来的每条数据，都是以「指标名 + 一组标签」为身份的时间序列，存进自带的时序数据库，用 **PromQL** 查询。',
        },
        {
          p: '江湖班底：Exporter 负责采，Prometheus 负责抓与存，**Alertmanager** 负责喊话（告警分组、静默、路由），Grafana 负责画图。短命任务不方便被定时拉取时，就用 **Pushgateway** 做中转驿站。',
        },
        {
          analogy:
            '把 Prometheus 想成巡山弟子：带着名册挨个山头点名（pull），没点到的就记一笔 `up=0`；Exporter 是各山头的传话人。',
        },
        {
          mantra: '不解剖业务，只管按时巡山；一指标、多标签，时序入库。',
        },
      ],
    },
    questions: [
      q(
        '1-1-q1',
        'single',
        'Prometheus 是怎么拿到监控数据的？',
        [
          '等着目标主动推送过来',
          '按 scrape_interval 主动访问目标的 /metrics 拉取',
          '从中心数据库同步',
          '由 Alertmanager 转交',
        ],
        1,
        '拉取（pull）是它最核心的脾气：Prometheus 按周期主动访问每个目标的 /metrics 接口，默认每 1 分钟一次。',
      ),
      q(
        '1-1-q2',
        'single',
        '一条时间序列，靠什么唯一确定身份？',
        ['只有指标名', '指标名 + 一组标签', '时间戳 + 数值', '主机名 + 端口'],
        1,
        '指标名说明「量什么」，标签说明「哪一份」；两者合起来才唯一定位一条时间序列。',
      ),
      q(
        '1-1-q3',
        'multi',
        '下列哪些是 Prometheus 江湖的班底？',
        [
          'Exporter —— 采指标',
          'Alertmanager —— 管告警',
          'Pushgateway —— 中转推送',
          'ZooKeeper —— 选主',
        ],
        [0, 1, 2],
        'Exporter 把系统指标翻译成 Prometheus 格式；Alertmanager 负责告警分组、静默与路由；Pushgateway 给不方便被拉取的短任务做中转。ZooKeeper 是分布式协调组件，不在这套班底里。',
      ),
      q(
        '1-1-q4',
        'single',
        '某个短命批处理任务不方便被定时拉到指标，江湖上常用哪座「驿站」中转？',
        ['Grafana', 'Pushgateway', 'Alertmanager', 'Prometheus TSDB'],
        1,
        '短任务来不及等 Prometheus 来拉，就先 push 到 Pushgateway，再由 Prometheus 照常来拉。',
      ),
    ],
  },

  '1-2': {
    id: '1-2',
    vol: 1,
    idx: 2,
    tag: '第二式 · 四象兵器',
    name: '四象兵器',
    lesson: {
      title: '四种指标，四件兵器',
      blocks: [
        {
          p: '四件兵器，对应四种指标类型（metric type）。选错兵器，后面的查询和告警都会别扭。',
        },
        {
          p: '**Counter（计数器）**：只增不减，可因进程重启归零。记「累计发生了多少次」——请求总数、错误总数。直接看总数没意义，要配 `rate()` / `increase()` 看增速。',
        },
        {
          p: '**Gauge（仪表盘）**：可上可下，记录「此刻是多少」——温度、内存占用、在线人数、队列长度。',
        },
        {
          p: '**Histogram（直方图）**：按预设的桶（bucket）累计计数，默认暴露 `_bucket`、`_sum`、`_count` 三族指标；能在查询时跨实例聚合后再算分位数。适合请求耗时、响应大小。',
        },
        {
          p: '**Summary（摘要）**：在客户端直接算好分位数（quantile）再暴露；不能跨实例聚合，计算开销也更贵。',
        },
        {
          analogy:
            '功德箱（Counter）只进不出；温度计（Gauge）随时读数；分格香炉（Histogram）按档位落灰；账房先生（Summary）自报分位。',
        },
        {
          mantra: '只增为计，可上可下为仪；分档成炉，自报分为账。',
        },
      ],
    },
    questions: [
      q(
        '1-2-q1',
        'single',
        '记录「HTTP 请求的累计总次数」，该请哪件兵器？',
        ['Counter', 'Gauge', 'Histogram', 'Summary'],
        0,
        '总次数只增不减，正是 Counter 的本分；要看每秒请求数，再配 rate() 即可。',
      ),
      q(
        '1-2-q2',
        'single',
        '记录「此刻的在线人数」，人可来可走，该请哪件兵器？',
        ['Counter', 'Gauge', 'Summary', 'Histogram'],
        1,
        '可升可降的即时读数归 Gauge 管；Counter 只增不减，用它记在线人数会越记越离谱。',
      ),
      q(
        '1-2-q3',
        'multi',
        '关于 Histogram，下列说法正确的有？',
        [
          '按 buckets 分档累计计数',
          '默认暴露 _bucket、_sum、_count 三族指标',
          '多个实例的数据可以先 sum 再算分位数',
          '分位数在客户端算好后才暴露',
        ],
        [0, 1, 2],
        '前三句都属 Histogram；「客户端算好分位数」是 Summary 的路数。Histogram 的分位数在查询时用 histogram_quantile() 现算，所以能跨实例聚合。',
      ),
      fq(
        '1-2-q4',
        'Counter 只增不减，要看它「每秒长得多快」，该请出函数 ____(http_requests_total[5m])。',
        ['rate', 'irate', 'rate()', 'irate()'],
        'rate() 取时间窗口内的平均每秒增长率，是 Counter 最常用的搭档；irate() 只看最后两个点，适合看瞬时突变。',
        '函数名，如 xxx',
      ),
    ],
  },

  '1-3': {
    id: '1-3',
    vol: 1,
    idx: 3,
    tag: '第三式 · 名与签',
    name: '样本与标签',
    lesson: {
      title: '名与签',
      blocks: [
        {
          p: '**样本（sample）** = 时间戳 + 一个浮点值。某条时间序列在某一刻的值，就是一个样本。',
        },
        {
          p: '**标签（label）** 是键值对，用来切分维度：method、status、instance…… 指标名和标签集合在一起，才是一条序列的身份。指标名本身也存在一个特殊标签 `__name__` 里。',
        },
        {
          p: '标签要「少而稳」：值应当是有限可枚举的。把用户 ID、完整 URL、请求 ID 写进标签，序列数量会失控——江湖人称**基数爆炸（cardinality explosion）**，轻则内存暴涨，重则抓取超时。',
        },
        {
          p: '以 `__` 开头的标签是内部用的，抓取完成后会被丢弃（`__name__` 除外），别在普通查询里依赖它们。',
        },
        {
          mantra: '名定其类，签分其流；同签同名，方为一路。',
        },
      ],
    },
    questions: [
      q(
        '1-3-q1',
        'single',
        '下面哪一组标签，最可能引发「基数爆炸」？',
        [
          'method="GET" 与 status="200"',
          'user_id="8848" 与 trace_id="a1b2c3"',
          'instance="10.0.0.5:9100"',
          'job="api" 与 env="prod"',
        ],
        1,
        '用户 ID、trace ID 几乎每个请求都不同，会生成海量序列。标签取值应当有限、可枚举。',
      ),
      q(
        '1-3-q4',
        'single',
        '「样本」在 Prometheus 里指的是？',
        ['一条告警记录', '某条序列在某一时刻的（时间戳，数值）', '一个 Exporter 实例', '一段 PromQL 查询'],
        1,
        '样本是最小数据点：时间戳加上当时的值。同一序列的样本按时间排开，就是「时间序列」。',
      ),
      q(
        '1-3-q2',
        'multi',
        '关于标签，哪些说法正确？',
        [
          '标签是有语义的键值对',
          '指标名 + 标签集唯一确定一条时间序列',
          '标签取值最好是有限、可枚举的',
          '标签可以随意放任意业务主键',
        ],
        [0, 1, 2],
        '前三条为真；把任意业务主键（用户 ID、订单号、trace ID）塞进标签是典型反模式。',
      ),
      fq(
        '1-3-q3',
        '在 http_requests_total{job="api", status="500"} 里，承载指标名的特殊标签键是 ____。',
        ['__name__'],
        '__name__ 是保存指标名的保留标签。日常写 PromQL 不必直接写它，但 relabel 与远程写里会时常照面。',
        '__name__ ？',
      ),
    ],
  },
}
