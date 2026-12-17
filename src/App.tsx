import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { NotFoundView } from '@/components/ui/NotFoundView'
import { BossPage } from '@/pages/BossPage'
import { ChapterPage } from '@/pages/ChapterPage'
import { CodexPage } from '@/pages/CodexPage'
import { HomePage } from '@/pages/HomePage'
import { PracticePage } from '@/pages/PracticePage'
import { VolumePage } from '@/pages/VolumePage'
import { WrongBookPage } from '@/pages/WrongBookPage'
import { paths } from '@/routes/paths'
import { LegacyHashRedirect } from '@/routes/LegacyHashRedirect'
import { ScrollToTop } from '@/routes/ScrollToTop'

/**
 * 路由表：
 *   /                            山门
 *   /volumes/:volumeId           卷
 *   /chapters/:chapterId         修炼室（拆招）
 *   /volumes/:volumeId/boss      论剑台
 *   /codex                       兵器谱
 *   /wrong                       错题簿
 *   /practice                    闭关重修
 *   *                            404
 */
export function App() {
  return (
    <>
      <LegacyHashRedirect />
      <ScrollToTop />
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="home" element={<Navigate to={paths.home} replace />} />
          <Route path="volumes/:volumeId" element={<VolumePage />} />
          <Route path="chapters/:chapterId" element={<ChapterPage />} />
          <Route path="volumes/:volumeId/boss" element={<BossPage />} />
          <Route path="codex" element={<CodexPage />} />
          <Route path="wrong" element={<WrongBookPage />} />
          <Route path="practice" element={<PracticePage />} />
          <Route path="*" element={<NotFoundView />} />
        </Route>
      </Routes>
    </>
  )
}
