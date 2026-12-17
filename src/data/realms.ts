import type { Realm } from '@/domain/types'

/** 六重境界，按修为从低到高排列。 */
export const realms: Realm[] = [
  { xp: 0, name: '初窥门径', note: '刚摸到山门的门槛' },
  { xp: 60, name: '略有小成', note: '记住了几件兵器的模样' },
  { xp: 150, name: '登堂入室', note: '能独自巡山抓数' },
  { xp: 270, name: '融会贯通', note: '看清了采样与标签的门道' },
  { xp: 420, name: '炉火纯青', note: '招式信手拈来' },
  { xp: 580, name: '一代宗师', note: '江湖上有了你的传说' },
]
