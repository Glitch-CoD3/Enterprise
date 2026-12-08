import { useEffect, useState } from 'react'

export default function InquiryInbox({ inquiries, messages, error, onRefresh }) {
  const [selectedId, setSelectedId] = useState(() => inquiries[0]?.id ?? null)
  const selectedInquiry = inquiries.find((inquiry) => inquiry.id === selectedId)
  const selectedMessages = messages.filter((message) => message.inquiry_id === selectedId)
  const visitorMessage = selectedMessages.find((message) => message.sender === 'visitor')
    || selectedMessages[0]

  useEffect(() => {
    if (!inquiries.some((inquiry) => inquiry.id === selectedId)) {
      setSelectedId(inquiries[0]?.id ?? null)
    }
  }, [inquiries, selectedId])

  const mailtoHref = selectedInquiry
    ? `mailto:${encodeURIComponent(selectedInquiry.email)}?subject=${encodeURIComponent(`Re: your question`)}&body=${encodeURIComponent(`Hi ${selectedInquiry.name},\n\n`)}`
    : ''

  return (
    <div className="editor-layout inquiry-admin-layout">
      <aside className="record-list">
        <div className="record-list-heading">
          <div><span className="admin-eyebrow">Visitor messages</span><h2>Inbox · {inquiries.length}</h2></div>
          <button type="button" className="admin-button button-quiet" onClick={onRefresh}>Refresh</button>
        </div>
        {error ? (
          <p className="record-empty">Inbox unavailable. Apply the portfolio inquiries migration, then refresh. {error}</p>
        ) : (
          <div className="record-items">
            {inquiries.map((inquiry) => (
              <button
                type="button"
                className={`record-item ${selectedId === inquiry.id ? 'record-item-active' : ''}`}
                key={inquiry.id}
                onClick={() => setSelectedId(inquiry.id)}
              >
                <span className="record-mark">{inquiry.name.slice(0, 1).toUpperCase()}</span>
                <span className="record-item-copy">
                  <span className="record-item-title">{inquiry.name}</span>
                  <small>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(new Date(inquiry.created_at))}</small>
                </span>
              </button>
            ))}
            {!inquiries.length && <p className="record-empty">No questions yet. New messages will appear here.</p>}
          </div>
        )}
      </aside>

      <section className="editor-form inquiry-admin-form">
        <div className="editor-form-heading">
          <div><span className="admin-eyebrow">Question</span><h2>{selectedInquiry?.name || 'Select a question'}</h2></div>
        </div>
        {error ? (
          <div className="admin-alert alert-error" role="alert">Apply <code>20261114030000_portfolio_inquiries.sql</code> in Supabase to enable the inbox. {error}</div>
        ) : selectedInquiry ? (
          <>
            <div className="inquiry-admin-contact">
              <a href={`mailto:${selectedInquiry.email}`}>{selectedInquiry.email}</a>
              <span>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(selectedInquiry.created_at))}</span>
            </div>
            <div className="inquiry-admin-messages">
              {visitorMessage ? (
                <article className="inquiry-admin-message">
                  <div>
                    <strong>{selectedInquiry.name}</strong>
                    <time dateTime={visitorMessage.created_at}>
                      {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(visitorMessage.created_at))}
                    </time>
                  </div>
                  <p>{visitorMessage.body}</p>
                </article>
              ) : (
                <p className="record-empty">No message body found.</p>
              )}
            </div>
            <div className="editor-actions">
              <a className="admin-button button-accent" href={mailtoHref}>
                Reply by email
              </a>
            </div>
            <p className="field-hint">Open your email app and reply directly to this visitor.</p>
          </>
        ) : !error ? (
          <p className="record-empty">Choose a question to read it.</p>
        ) : null}
      </section>
    </div>
  )
}
