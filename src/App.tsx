import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { TabBar } from './components/TabBar'
import { UpdatePrompt } from './components/UpdatePrompt'
import { ListPage } from './pages/ListPage'
import { TagsPage } from './pages/TagsPage'
import { SettingsPage } from './pages/SettingsPage'
import { LabPage } from './pages/LabPage'
import { ItemEditPage } from './pages/ItemEditPage'

/** タブバーを出す画面（作品の登録・編集画面では隠す） */
const TABBAR_PATHS = ['/', '/tags', '/settings', '/lab']

function Shell() {
  const { pathname } = useLocation()
  const showTabBar = TABBAR_PATHS.includes(pathname)
  return (
    <>
      <Routes>
        <Route path="/" element={<ListPage />} />
        <Route path="/items/new" element={<ItemEditPage key="new" />} />
        <Route path="/items/:id" element={<ItemEditPage />} />
        <Route path="/tags" element={<TagsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/lab" element={<LabPage />} />
        <Route path="*" element={<ListPage />} />
      </Routes>
      {showTabBar && <TabBar />}
      <UpdatePrompt />
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <Shell />
    </HashRouter>
  )
}
