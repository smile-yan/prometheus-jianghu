import type { Chapter } from '@/domain/types'
import { chaptersVol1 } from './chaptersVol1'
import { chaptersVol2 } from './chaptersVol2'

/** 全章节索引。新增卷章时在这里汇总即可。 */
export const chapters: Record<string, Chapter> = {
  ...chaptersVol1,
  ...chaptersVol2,
}
