import type { Chapter } from '@/domain/types'
import { fq, q } from './helpers'

/** 卷二「巡山采药」：三页残页。 */
export const chaptersVol2: Record<string, Chapter> = {
  '2-1': {
    id: '2-1',
    vol: 2,
    idx: 1,
    tag: '第一式 · 巡山名帖',
    name: '抓取之道',
    lesson: {
      title: '抓取之道',
      blocks: [
        {
          p: '在 `prometheus.yml` 的 `scrape_configs` 下，每个 `job_name` 是一路「巡山名帖」。`static_configs` 里的 `targets` 列出具体营寨（host:port），Prometheus 默认去 `http://<target>/metrics` 取数。',
        },
        {
          code: [
            'scrape_configs:',
            '  - job_name: "node"',
            '    scrape_interval: 15s',
            '    scrape_timeout: 10s',
            '    static_configs:',
            '      - targets: ["127.0.0.1:9100"]',
          ].join('\n'),
        },
        {
          p: '抓一次完整流程：等到 `scrape_interval` → 发出 HTTP GET → 最多等 `scrape_timeout`（应不大于 interval）→ 解析文本 → 入库。成功记 `up=1`，失败或超时记 `up=0`，历史数据不会被删。',
        },
        {
          p: '抓取成功后，目标会自带两个标签：`job`（取自 job_name）和 `instance`（默认取自目标地址）。上面这段配置抓到的样本形如 `node_load1{job="node", instance="127.0.0.1:9100"}`。',
        },
        {
          analogy:
            '`job_name` 是山头名号，`targets` 是具体营寨地址；`scrape_interval` 是几时几分巡到哪座山，`scrape_timeout` 是敲门最多等多久。',
        },
        {
          mantra: '定名分，列山头，按时辰登门；名分即 job，山头即 instance。',
        },
      ],
    },
    questions: [
      q(
        '2-1-q1',
        'single',
        '默认情况下，Prometheus 抓取目标的哪个路径？',
        ['/metrics', '/healthz', '/prometheus', '/scrape'],
        0,
        'Exporter 默认把指标暴露在 /metrics；路径可以用 __metrics_path__ 或 metrics_path 改写。',
      ),
      fq(
        '2-1-q2',
        'static_configs 里写 targets: ["127.0.0.1:9100"]，自动生成的 instance 标签值就是 ____。',
        ['127.0.0.1:9100'],
        'instance 默认取自目标地址 __address__。写的是 host:port，值就是 127.0.0.1:9100。',
        'ip:port',
      ),
      q(
        '2-1-q4',
        'single',
        '要改 `scrape_interval` 与 `scrape_timeout` 的关系，哪条守得住规矩？',
        ['timeout 应当不大于 interval', 'timeout 必须大于 interval', '两者必须相等', 'timeout 设 0 表示无限等'],
        0,
        'timeout 大于 interval 时，上一次抓取还没完下一次就开始了，配置会被判为非法。默认 interval 1m、timeout 10s。',
      ),
      q(
        '2-1-q3',
        'multi',
        '关于抓取产生的标签与 up 指标，哪些说法对？',
        [
          '目标默认带有 job 标签，来自 job_name',
          '目标默认带有 instance 标签，默认来自目标地址',
          '抓取失败时 up 为 0，目标在页面上标红',
          '抓取失败会把该目标的历史样本全部删掉',
        ],
        [0, 1, 2],
        '失败只意味着这一次没抓到：up 记 0、页面标红，历史数据仍留在库里。',
      ),
    ],
  },

  '2-2': {
    id: '2-2',
    vol: 2,
    idx: 2,
    tag: '第二式 · 暴露格式',
    name: '暴露格式',
    lesson: {
      title: '暴露格式：Exporter 的文书',
      blocks: [
        {
          p: 'Exporter 暴露给 Prometheus 的是一段文本，默认 Content-Type 为 `text/plain; version=0.0.4`。结构很简单：`# HELP` 写说明，`# TYPE` 定类型，余下每行一个样本：指标名{标签} 值，时间戳可以省略。',
        },
        {
          code: [
            '# HELP http_requests_total Total HTTP requests.',
            '# TYPE http_requests_total counter',
            'http_requests_total{method="get",code="200"} 1027',
            'http_requests_total{method="post",code="500"} 3',
          ].join('\n'),
        },
        {
          p: '命名有讲究：指标名要匹配 `[a-zA-Z_:][a-zA-Z0-9_:]*`，标签名要匹配 `[a-zA-Z_][a-zA-Z0-9_]*` —— 连字符 `-` 不能出现在指标名里，只能出现在标签**值**里。标签值必须加双引号，里面可以含逗号、空格，引号要转义。',
        },
        {
          p: '时间戳可省略：不写就默认当作抓取时刻；一般都不写，统一交给 Prometheus 打时间戳。',
        },
        {
          analogy:
            '一份合格的文书：先报名号（HELP），再定兵器（TYPE），最后逐条列样本。名无连字，值有引号。',
        },
        {
          mantra: '先报名号，再定兵器，逐条列样本；名无连字，值有引号。',
        },
      ],
    },
    questions: [
      q(
        '2-2-q1',
        'single',
        '`# TYPE http_requests_total counter` 这一行起什么作用？',
        ['声明这个指标的类型是计数器', '声明一个名叫 TYPE 的指标', '给指标加一个 counter 标签', '只是普通注释，写不写都行'],
        0,
        'TYPE 注释告诉解析器这个指标属于哪种类型；它还会把类型信息带进时序库，方便后续处理。',
      ),
      q(
        '2-2-q2',
        'single',
        '下面哪一行是合法的样本行？',
        [
          'node_memory_MemFree_bytes 1.2e+09',
          'node memory free 12',
          '{job="node"} 42',
          'node_load1{instance=127.0.0.1:9100} 0.5',
        ],
        0,
        '第一行合法；第二行指标名里夹了空格；第三行缺指标名；第四行标签值没加引号。',
      ),
      fq(
        '2-2-q3',
        'Prometheus 默认文本暴露格式的 Content-Type 是 `text/plain; version=____`。',
        ['0.0.4'],
        '0.0.4 是最通用的文本暴露格式版本；OpenMetrics 则是 application/openmetrics-text，多用于新式 Exporter。',
        '形如 x.y.z',
      ),
      q(
        '2-2-q4',
        'multi',
        '关于命名与格式，哪些说法对？',
        [
          '指标名可以包含下划线',
          '标签名不能以数字开头',
          '标签值必须加双引号，值内可以有空格',
          '指标名可以包含连字符 -',
        ],
        [0, 1, 2],
        '指标名允许字母、数字、下划线和冒号，不允许连字符；连字符只在标签值里出现。',
      ),
    ],
  },

  '2-3': {
    id: '2-3',
    vol: 2,
    idx: 3,
    tag: '第三式 · 易容术',
    name: '易容术 relabel',
    lesson: {
      title: '易容术：relabel',
      blocks: [
        {
          p: '抓回来的数据未必称手：目标地址要改、无关目标要剔、昂贵指标要丢、标签要统一。这类「易容改标」的活儿，全靠 relabel。',
        },
        {
          p: '分两处下手：`relabel_configs` 在**抓取前**对目标动手，可改写 `__address__` 决定去抓谁，也能把整个目标丢掉；`metric_relabel_configs` 在**抓取后**对样本动手，用来丢指标、改标签。',
        },
        {
          p: '常用 action：`replace`（默认，正则命中后改写或新增标签）、`keep`（只留匹配）、`drop`（丢弃匹配）、`hashmod`（取模分片）、`labelmap`、`labeldrop`。',
        },
        {
          p: '只有抓取前存在的、以 `__` 开头的内部标签才能在 `relabel_configs` 里被引用（如 `__address__`、服务发现带来的 `__meta_*`）；抓取完成后它们已经被丢弃。',
        },
        {
          code: [
            'relabel_configs:',
            '  - source_labels: [__address__]',
            "    regex: '([^:]+):\\d+'",
            '    target_label: instance',
            "    replacement: '${1}'",
          ].join('\n'),
        },
        {
          mantra: '抓前改目标，抓后改样本；双下划线，只在抓前见。',
        },
      ],
    },
    questions: [
      q(
        '2-3-q1',
        'single',
        '想丢掉 go_gc_duration_seconds 这类昂贵指标，该写在哪？',
        ['metric_relabel_configs', 'relabel_configs', 'static_configs', 'scrape_configs'],
        0,
        '指标已经抓回来后才丢，属于样本级动作，用 metric_relabel_configs。注意它省的是存储和查询压力，抓取流量照样发生。',
      ),
      q(
        '2-3-q2',
        'single',
        'relabel 规则里不写 action 时，默认是哪一种？',
        ['replace', 'keep', 'drop', 'hashmod'],
        0,
        'replace 是默认动作：用 regex 匹配 source_labels 拼起来的值，命中后把 target_label 改写成 replacement。',
      ),
      q(
        '2-3-q3',
        'multi',
        '关于两类 relabel，哪些说法正确？',
        [
          'relabel_configs 在抓取前生效',
          'metric_relabel_configs 在抓取后生效',
          'relabel_configs 可以改写 __address__ 决定去抓谁',
          'metric_relabel_configs 可以决定抓不抓某个目标',
        ],
        [0, 1, 2],
        '「抓不抓这个目标」是抓取前的决定，只能在 relabel_configs 里做（常用 keep / drop）。metric_relabel_configs 面对的是已经落进来的样本。',
      ),
      fq(
        '2-3-q4',
        '想只保留匹配 regex 的目标或样本、其余全部丢掉，action 应写为 ____。',
        ['keep'],
        'keep 只留匹配；drop 正好相反，是丢掉匹配。两者在 relabel_configs 里常用来做目标筛选。',
        'keep 还是 drop？',
      ),
    ],
  },
}
