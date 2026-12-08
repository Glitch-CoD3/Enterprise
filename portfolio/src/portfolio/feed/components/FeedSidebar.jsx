import { sitePath } from '../../../lib/sitePath.js'
import { defaultFeedSettings } from '../feedUtils.js'
import FeedAvatar from './FeedAvatar.jsx'

export default function FeedSidebar({
  name,
  avatarUrl,
  settings = defaultFeedSettings,
  session,
  authBusy,
  onSignOut,
}) {
  return (
    <aside className="feed-sidebar max-[680px]:grid max-[680px]:grid-cols-2 max-[680px]:items-stretch max-[680px]:gap-2.5 max-[480px]:grid-cols-1">
      <section className="rounded-[14px] border border-[#2b3730] bg-[#171d19] p-6 transition-[border-color,box-shadow] duration-300 hover:border-[#3a4740] hover:shadow-[0_14px_32px_rgba(0,0,0,0.18)] max-[680px]:grid max-[680px]:grid-cols-[64px_minmax(0,1fr)] max-[680px]:items-center max-[680px]:gap-x-3 max-[680px]:gap-y-1.5 max-[680px]:p-4 max-[480px]:rounded-xl max-[480px]:p-4">
        <div className="mb-[13px] max-[680px]:row-span-3 max-[680px]:my-0 max-[680px]:mb-0 max-[680px]:self-center"><FeedAvatar name={name} imageUrl={avatarUrl} size="large" /></div>
        <h2 className="m-0 min-w-0 break-words font-[Manrope] text-[17px] font-bold max-[680px]:self-end max-[680px]:text-sm">{name}</h2>
        <p className="my-2 text-[13px] leading-[1.7] text-[#a9b5ac] max-[680px]:my-0 max-[680px]:self-start max-[680px]:text-[11px] max-[680px]:leading-[1.55]">{settings.sidebar_bio}</p>
        {session && (
          <button
            className="feed-signout"
            type="button"
            onClick={onSignOut}
            disabled={authBusy}
          >
            <span className="feed-signout-label">
              {authBusy ? 'Signing out…' : 'Sign out'}
            </span>
            <span className="feed-signout-icon" aria-hidden="true">↗</span>
          </button>
        )}
      </section>
      <section className="my-3 flex gap-2.5 rounded-xl border border-[#2d394c] bg-gradient-to-br from-[#1a211d] to-[#1b2030] p-[15px] max-[680px]:my-0 max-[680px]:items-center max-[480px]:hidden">
        <span className="text-base text-[#9ab2ff]" aria-hidden="true">✳</span>
        <p className="m-0 text-xs leading-[1.7] text-[#a9b5ac]">{settings.sidebar_note}</p>
      </section>
      <a className="inline-block px-0 py-2 text-xs text-[#859188] transition-colors hover:text-[#9ab2ff] max-[680px]:col-span-full max-[680px]:px-[3px] max-[680px]:py-0" href={sitePath('admin')}>Portfolio admin <span className="ml-1">↗</span></a>
    </aside>
  )
}
