import { useEffect } from 'react'
import '../App.css'
import './feed/Feed.css'
import { sitePath } from '../lib/sitePath.js'
import FeedCategoryTabs from './feed/components/FeedCategoryTabs.jsx'
import FeedComposer from './feed/components/FeedComposer.jsx'
import FeedEmptyState from './feed/components/FeedEmptyState.jsx'
import FeedHeader from './feed/components/FeedHeader.jsx'
import FeedIntro from './feed/components/FeedIntro.jsx'
import FeedPageError from './feed/components/FeedPageError.jsx'
import FeedPost from './feed/components/FeedPost.jsx'
import FeedResultsHeading from './feed/components/FeedResultsHeading.jsx'
import FeedSidebar from './feed/components/FeedSidebar.jsx'
import FeedAuthPanel from './feed/components/FeedAuthPanel.jsx'
import usePortfolioFeed from './feed/hooks/usePortfolioFeed.js'

export default function FeedPage() {
  const feed = usePortfolioFeed()
  const name = feed.profile?.full_name || 'MD Juel Rana'
  const avatarUrl = feed.profile?.avatar_url || ''
  const pageStyle = {
    '--accent': '#3158c8',
    '--ink': '#edf2ed',
    '--muted': '#a9b5ac',
    '--subtle': '#859188',
    '--line': '#2b3730',
  }

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll('[data-feed-reveal]')).filter(
      (node) => node.tagName !== 'ARTICLE',
    )
    if (!nodes.length) return undefined

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      nodes.forEach((node) => node.classList.add('is-revealed'))
      return undefined
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        })
      },
      { rootMargin: '0px 0px -6% 0px', threshold: 0.1 },
    )

    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [feed.loading, feed.filteredPosts.length, feed.filter, feed.session, feed.isAdmin])

  return (
    <main className="feed-page-shell" style={pageStyle}>
      <FeedHeader name={name} settings={feed.feedSettings} />
      <FeedIntro settings={feed.feedSettings} />

      <div className="feed-workspace">
        <FeedSidebar
          name={name}
          avatarUrl={avatarUrl}
          settings={feed.feedSettings}
          session={feed.session}
          authBusy={feed.authBusy}
          onSignOut={feed.signOut}
        />

        <section className="feed-posts" id="journal" aria-label="Posts">
          <FeedCategoryTabs filter={feed.filter} onChange={feed.setFilter} postCount={feed.posts.length} />
          {feed.isAdmin && (
            <FeedComposer
              name={name}
              avatarUrl={avatarUrl}
              category={feed.category}
              mediaType={feed.mediaType}
              title={feed.title}
              body={feed.body}
              mediaUrl={feed.mediaUrl}
              mediaFiles={feed.mediaFiles}
              formError={feed.formError}
              notice={feed.notice}
              busy={feed.busy}
              onSubmit={feed.publishPost}
              onCategoryChange={feed.changeCategory}
              onMediaTypeChange={feed.changeMediaType}
              onTitleChange={feed.setTitle}
              onBodyChange={feed.setBody}
              onMediaUrlChange={(value) => {
                feed.setMediaUrl(value)
                feed.setMediaFiles([])
              }}
              onMediaFileChange={feed.selectMediaFiles}
            />
          )}
          {!feed.session && feed.sessionReady && (
            <FeedAuthPanel
              busy={feed.authBusy}
              error={feed.authError}
              notice={feed.authNotice}
              onSignIn={feed.signIn}
              onSignUp={feed.signUp}
            />
          )}
          <FeedResultsHeading filter={feed.filter} count={feed.filteredPosts.length} loading={feed.loading} />
          <FeedPageError message={feed.pageError} />
          {feed.commentError && <div className="my-[15px] break-words rounded-[9px] border border-[#603c36] bg-[#2a1e1b] p-[12px] text-[10px] leading-[1.7] text-[#f0aaa1]" role="alert">Couldn’t load comments. Apply <code className="text-[#edf2ed]">portfolio/supabase/migrations/20261208010000_portfolio_feed_comments.sql</code>, then <code className="text-[#edf2ed]">portfolio/supabase/migrations/20261208020000_portfolio_feed_comment_replies.sql</code> in Supabase. {feed.commentError}</div>}
          {feed.loading && (
            <div className="flex items-center justify-center gap-2.5 py-[38px] text-xs text-[#a9b5ac]">
              <span className="h-[17px] w-[17px] animate-spin rounded-full border-2 border-white/15 border-t-[#9ab2ff]" />
              Loading the feed…
            </div>
          )}
          {!feed.loading && !feed.pageError && feed.filteredPosts.length === 0 && <FeedEmptyState filter={feed.filter} />}
          {!feed.loading && !feed.pageError && feed.filteredPosts.length > 0 && (
            <div className="grid gap-[13px]">
              {feed.filteredPosts.map((post) => (
                <FeedPost
                  key={post.id}
                  post={post}
                  name={name}
                  avatarUrl={avatarUrl}
                  isAdmin={feed.isAdmin}
                  busy={feed.busy}
                  session={feed.session}
                  comments={feed.commentsByPost[post.id] || []}
                  commentBusy={feed.commentBusy}
                  postFooter={feed.feedSettings.post_footer}
                  onUpdate={feed.updatePost}
                  onDelete={feed.deletePost}
                  onAddComment={feed.addComment}
                  onReply={feed.replyToComment}
                  onDeleteComment={feed.deleteComment}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      <footer className="feed-page-footer">
        <span>© {new Date().getFullYear()} {name}</span>
        <a href={sitePath()}>Explore the portfolio <span aria-hidden="true">↗</span></a>
      </footer>
    </main>
  )
}
