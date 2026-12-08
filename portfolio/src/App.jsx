import Admin from './Admin.jsx'
import { getFeedPostIdFromPath, isSiteRoute } from './lib/sitePath.js'
import PortfolioPage from './portfolio/PortfolioPage.jsx'
import FeedPage from './portfolio/FeedPage.jsx'
import FeedPostPage from './portfolio/FeedPostPage.jsx'

export default function App() {
  const feedPostId = getFeedPostIdFromPath(window.location.pathname)
  if (isSiteRoute(window.location.pathname, 'admin')) return <Admin />
  if (feedPostId) return <FeedPostPage postId={feedPostId} />
  if (isSiteRoute(window.location.pathname, 'feed')) return <FeedPage />
  return <PortfolioPage />
}