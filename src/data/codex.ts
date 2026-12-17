import type { CodexEntry } from '@/domain/types'

/** 兵器谱图鉴：悟透对应残页后自动显影。 */
export const codex: CodexEntry[] = [
  {
    name: 'Pull 拉取',
    alias: '巡山点名 · 主动上门',
    desc: '按 scrape_interval 主动访问目标 /metrics 抓数，而非坐等上报；失联则记 up=0。',
    from: '1-1',
  },
  {
    name: 'Exporter',
    alias: '山头传话人 · 翻译指标',
    desc: '把系统或中间件的运行状态翻译成 Prometheus 文本格式的组件，如 node_exporter、mysqld_exporter。',
    from: '1-1',
  },
  {
    name: 'Pushgateway',
    alias: '驿站 · 短活中转',
    desc: '给不方便被定时拉取的短命任务用的中转站：任务把指标 push 进来，Prometheus 再来拉。',
    from: '1-1',
  },
  {
    name: 'Counter',
    alias: '流水账 · 只增不减',
    desc: '累计型计数器，可因进程重启归零。适合请求数、错误数；看增速要用 rate() / increase()。',
    from: '1-2',
  },
  {
    name: 'Gauge',
    alias: '温度计 · 可上可下',
    desc: '快照型数值，可增可减。温度、内存占用、在线人数、队列长度都用它。',
    from: '1-2',
  },
  {
    name: 'Histogram',
    alias: '分档香炉 · 按桶落灰',
    desc: '按 buckets 累计计数，暴露 _bucket / _sum / _count；服务端用 histogram_quantile() 算分位，可跨实例聚合。',
    from: '1-2',
  },
  {
    name: 'Summary',
    alias: '账房先生 · 自报分位',
    desc: '客户端直接算好 quantile 再暴露；不能跨实例聚合，计算开销也更大。',
    from: '1-2',
  },
  {
    name: 'Sample 样本',
    alias: '一瞬之数 · 时间戳加值',
    desc: '某条时间序列在某一时刻的（时间戳，浮点值）。',
    from: '1-3',
  },
  {
    name: 'Label 标签',
    alias: '名签 · 切分维度',
    desc: '键值对形式的维度；取值应有限可枚举，切忌塞进用户 ID、trace ID 这类高基数值。',
    from: '1-3',
  },
  {
    name: '__name__',
    alias: '隐名 · 指标名标签',
    desc: '保存指标名的保留标签；以 __ 开头的内部标签在抓取完成后会被丢弃。',
    from: '1-3',
  },
  {
    name: 'scrape_config',
    alias: '巡山名帖 · 抓取配置',
    desc: '定义 job_name、targets、scrape_interval / scrape_timeout 的配置块；默认抓目标 /metrics。',
    from: '2-1',
  },
  {
    name: 'job / instance',
    alias: '山头与营寨',
    desc: 'job 取自 job_name，instance 默认取自目标地址，是每个抓取目标自带的两个标签。',
    from: '2-1',
  },
  {
    name: 'Exposition 暴露格式',
    alias: '文书 · text/plain; version=0.0.4',
    desc: '# HELP 写说明，# TYPE 定类型，随后每行一个「指标{标签} 值」。',
    from: '2-2',
  },
  {
    name: 'relabel_configs',
    alias: '易容术 · 抓前改目标',
    desc: '抓取前对目标标签动手：可改 __address__、改写 instance，也可用 keep / drop 决定抓不抓。',
    from: '2-3',
  },
  {
    name: 'metric_relabel_configs',
    alias: '筛子 · 抓后改样本',
    desc: '抓取后对样本动手：丢弃昂贵指标、改写或删除标签。省的是存储，流量照样发生。',
    from: '2-3',
  },
]
