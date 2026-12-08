import { defaultFeedSettings } from '../feedUtils.js'

export default function FeedIntro({ settings = defaultFeedSettings }) {
  return (
    <section className="feed-intro-animate">
      <span className="feed-intro-item text-[11px] font-semibold uppercase tracking-[.13em] text-[#a9b5ac]" style={{ '--feed-delay': '.18s' }}>
        <span className="feed-eyebrow-mark mr-[7px] inline-block h-[7px] w-[7px] rounded-full bg-[#9ab2ff] align-[1px]" />
        {settings.intro_eyebrow}
      </span>
      <h1 className="feed-intro-item mb-[18px] mt-[22px] max-w-[780px] font-[Manrope] text-[clamp(34px,7vw,68px)] font-bold leading-[1.07] tracking-[-.075em]" style={{ '--feed-delay': '.28s' }}>
        {settings.intro_title} <span className="text-[#9ab2ff]">{settings.intro_title_accent}</span>
      </h1>
      <p className="feed-intro-item mb-0 max-w-[570px] text-[clamp(13px,2.5vw,15px)] leading-[1.8] text-[#a9b5ac]" style={{ '--feed-delay': '.4s' }}>
        {settings.intro_body}
      </p>
    </section>
  )
}
