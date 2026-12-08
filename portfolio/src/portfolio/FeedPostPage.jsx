import '../App.css'
import './feed/Feed.css'
import { sitePath } from '../lib/sitePath.js'
import FeedAuthPanel from './feed/components/FeedAuthPanel.jsx'
import FeedHeader from './feed/components/FeedHeader.jsx'
import FeedPost from './feed/components/FeedPost.jsx'
import useFeedPostDetail from './feed/hooks/useFeedPostDetail.js'

export default function FeedPostPage({ postId }) {
  const feed = useFeedPostDetail(postId)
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
    <main className="feed-page-shell" style={pageStyle}>
      <FeedHeader name={name} settings={feed.feedSettings} />

      <div className="feed-detail-shell">
        <a className="feed-detail-back" href={sitePath('feed')}>
          <span aria-hidden="true">←</span> Back to feed
        </a>

        {feed.loading && (
          <div className="flex items-center justify-center gap-2.5 py-[48px] text-xs text-[#a9b5ac]">
            <span className="h-[17px] w-[17px] animate-spin rounded-full border-2 border-white/15 border-t-[#9ab2ff]" />
            Loading post…
          </div>
        )}

        {!feed.loading && feed.pageError && (
          <div className="rounded-[14px] border border-[#603c36] bg-[#2a1e1b] p-5 text-[12px] leading-[1.7] text-[#f0aaa1]" role="alert">
            <strong>Couldn’t open this post.</strong>
            <p className="mb-0 mt-2">{feed.pageError}</p>
          </div>
        )}

        {!feed.loading && !feed.pageError && feed.post && (
          <>
            {!feed.session && feed.sessionReady && (
              <FeedAuthPanel
                busy={feed.authBusy}
                error={feed.authError}
                notice={feed.authNotice}
                onSignIn={feed.signIn}
                onSignUp={feed.signUp}
              />
            )}

            {feed.commentError && (
              <div className="mb-[15px] break-words rounded-[9px] border border-[#603c36] bg-[#2a1e1b] p-[12px] text-[10px] leading-[1.7] text-[#f0aaa1]" role="alert">
                {feed.commentError}
              </div>
            )}

            <FeedPost
              post={feed.post}
              name={name}
              avatarUrl={avatarUrl}
              isAdmin={feed.isAdmin}
              busy={feed.busy}
              session={feed.session}
              comments={feed.comments}
              commentBusy={feed.commentBusy}
              postFooter={feed.feedSettings.post_footer}
              detail
              onDelete={async (post) => {
                const removed = await feed.deletePost(post)
                if (removed) window.location.href = sitePath('feed')
              }}
              onAddComment={feed.addComment}
              onReply={feed.replyToComment}
              onDeleteComment={feed.deleteComment}
            />
          </>
        )}
      </div>
    </main>
  )
}
