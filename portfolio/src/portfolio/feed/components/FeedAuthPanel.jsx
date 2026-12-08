import { useState } from 'react'

const fieldClass = 'w-full rounded-lg border border-[#344139] bg-[#111613] px-[11px] py-2.5 text-[11px] text-[#edf2ed] outline-none placeholder:text-[#748178] focus:border-[#9ab2ff] focus:ring-[3px] focus:ring-[#9ab2ff]/[.12]'

export default function FeedAuthPanel({ busy, error, notice, onSignIn, onSignUp }) {
  const [mode, setMode] = useState('signin')
  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const isSignUp = mode === 'signup'

  async function submit(event) {
    event.preventDefault()
    if (isSignUp) await onSignUp({ displayName, email, password })
    else await onSignIn(email, password)
  }

  return (
    <section className="mb-[30px] rounded-[14px] border border-[#2b3730] bg-[#171d19] p-[17px] shadow-lg shadow-black/10" aria-label="Comment account" data-feed-reveal>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <strong className="text-sm">Join the conversation</strong>
          <p className="mb-0 mt-1 text-[10px] text-[#a9b5ac]">Sign in to comment on posts. Comments appear immediately.</p>
        </div>
        <div className="flex rounded-lg border border-[#344139] p-1 text-[10px]">
          <button className={`rounded px-2.5 py-1.5 ${!isSignUp ? 'bg-[#202a41] text-[#c3cee6]' : 'text-[#859188]'}`} type="button" onClick={() => setMode('signin')} aria-pressed={!isSignUp}>Sign in</button>
          <button className={`rounded px-2.5 py-1.5 ${isSignUp ? 'bg-[#202a41] text-[#c3cee6]' : 'text-[#859188]'}`} type="button" onClick={() => setMode('signup')} aria-pressed={isSignUp}>Create account</button>
        </div>
      </div>
      <form className="grid gap-2.5 sm:grid-cols-2" onSubmit={submit}>
        {isSignUp && (
          <label className="grid gap-1.5 text-[10px] text-[#a9b5ac] sm:col-span-2" htmlFor="feed-account-name">Display name
            <input className={fieldClass} id="feed-account-name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} autoComplete="name" required />
          </label>
        )}
        <label className="grid gap-1.5 text-[10px] text-[#a9b5ac]" htmlFor="feed-account-email">Email
          <input className={fieldClass} id="feed-account-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
        </label>
        <label className="grid gap-1.5 text-[10px] text-[#a9b5ac]" htmlFor="feed-account-password">Password
          <input className={fieldClass} id="feed-account-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignUp ? 'new-password' : 'current-password'} minLength={isSignUp ? 8 : undefined} required />
        </label>
        {error && <p className="m-0 rounded-md border border-[#603c36] bg-[#2a1e1b] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#f0aaa1] sm:col-span-2" role="alert">{error}</p>}
        {notice && <p className="m-0 rounded-md border border-[#34456f] bg-[#202a41] px-2.5 py-[9px] text-[10px] leading-relaxed text-[#c3cee6] sm:col-span-2" role="status">{notice}</p>}
        <button className="min-h-[36px] justify-self-start rounded-[7px] border border-[#3158c8] bg-[#3158c8] px-[13px] text-[10px] font-bold text-white transition-[color,background-color,transform] duration-250 hover:-translate-y-px hover:bg-transparent hover:text-[#9ab2ff] disabled:cursor-wait disabled:opacity-65 sm:col-span-2" type="submit" disabled={busy}>
          {busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'} <span className="ml-1.5">↗</span>
        </button>
      </form>
    </section>
  )
}
