import type { Volume } from '@/domain/types'

/** 四卷残页；卷三、卷四为后续篇章占位。 */
export const volumes: Volume[] = [
  {
    id: 1,
    numeral: '壹',
    title: '初入山门',
    epigraph: '「不识山门路，休谈江湖事。」',
    desc: '搞清楚 Prometheus 是什么、数据长什么样、四件兵器各管什么。',
    chapters: ['1-1', '1-2', '1-3'],
    boss: '1',
  },
  {
    id: 2,
    numeral: '贰',
    title: '巡山采药',
    epigraph: '「名帖写错一字，山头走偏百里。」',
    desc: '配置抓取、读懂暴露格式、用 relabel 易容改标。',
    chapters: ['2-1', '2-2', '2-3'],
    boss: '2',
  },
  {
    id: 3,
    numeral: '叁',
    title: '内功心法',
    epigraph: '「招式有形，心法无形。」',
    desc: 'PromQL 选择器与聚合、速率与分位、告警规则 —— 残页尚在封存中。',
    chapters: [],
    boss: '3',
    coming: true,
  },
  {
    id: 4,
    numeral: '肆',
    title: '开宗立派',
    epigraph: '「一人成招，众人成派。」',
    desc: 'Recording rules、Alertmanager、联邦与高可用、TSDB 与保留 —— 残页尚在封存中。',
    chapters: [],
    boss: '4',
    coming: true,
  },
]
