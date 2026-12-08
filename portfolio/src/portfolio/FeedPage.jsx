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

  return (
    <main className="min-h-screen bg-[#111613] px-[clamp(20px,6vw,92px)] text-[#edf2ed] [background-image:radial-gradient(ellipse_at_86%_0%,rgba(63,101,209,0.16),transparent_30%)] [font-family:'DM_Sans',sans-serif] max-[680px]:px-[22px] max-[430px]:px-[17px]" style={pageStyle}>
      <FeedHeader name={name} />
      <FeedIntro />
      <div className="mx-auto grid max-w-[980px] grid-cols-[minmax(280px,320px)_minmax(0,560px)] items-start justify-center gap-[clamp(28px,3vw,40px)] pb-[65px] pr-4 pt-[37px] max-[900px]:grid-cols-[260px_minmax(0,1fr)] max-[900px]:gap-6 max-[680px]:grid-cols-1 max-[680px]:gap-[15px] max-[680px]:pb-[42px] max-[680px]:pr-0 max-[680px]:pt-6">
        <FeedSidebar name={name} avatarUrl={avatarUrl} />
        <section className="min-w-0 scroll-mt-[105px]" id="journal" aria-label="Posts">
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
          {feed.session ? (
            <div className="mb-[18px] flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[#2b3730] bg-[#171d19] px-3 py-2.5 text-[10px]">
              <span className="text-[#a9b5ac]">Signed in as <strong className="text-[#edf2ed]">{feed.session.user.user_metadata?.full_name || feed.session.user.email?.split('@')[0] || 'Member'}</strong></span>
              <div className="flex items-center gap-3">
                {feed.authError && <span className="text-[#f0aaa1]" role="alert">{feed.authError}</span>}
                {feed.authNotice && <span className="text-[#c3cee6]" role="status">{feed.authNotice}</span>}
                <button className="text-[#9ab2ff] hover:text-white disabled:opacity-50" type="button" onClick={feed.signOut} disabled={feed.authBusy}>Sign out</button>
              </div>
            </div>
          ) : feed.sessionReady && (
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
      <footer className="mx-auto flex max-w-[980px] justify-between border-t border-[#2b3730] py-[19px] pr-4 text-[11px] text-[#859188]">
        <span>© {new Date().getFullYear()} {name}</span>
        <a className="text-[#a9b5ac] transition-colors hover:text-[#c1d0ff]" href={sitePath()}>Explore the portfolio <span className="ml-1">↗</span></a>
      </footer>
    </main>
  )
}
