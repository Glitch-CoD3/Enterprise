import { useState } from 'react'
import { submitPortfolioInquiry } from '../lib/supabase.js'
import { getInquiryErrorMessage } from './content.js'

function createHiddenToken() {
  const bytes = window.crypto.getRandomValues(new Uint8Array(32))
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')
}

export default function usePortfolioInquiry() {
  const [inquiryBusy, setInquiryBusy] = useState(false)
  const [inquiryError, setInquiryError] = useState('')
  const [inquiryNotice, setInquiryNotice] = useState('')
  const [sent, setSent] = useState(false)
  const [questionName, setQuestionName] = useState('')
  const [questionEmail, setQuestionEmail] = useState('')
  const [questionBody, setQuestionBody] = useState('')

  async function sendQuestion(event) {
    event.preventDefault()
    setInquiryBusy(true)
    setInquiryError('')
    setInquiryNotice('')
    try {
      await submitPortfolioInquiry({
        name: questionName,
        email: questionEmail,
        body: questionBody,
        accessToken: createHiddenToken(),
      })
      setQuestionBody('')
      setSent(true)
      setInquiryNotice('Thanks! Your question was sent. I’ll reply to your email.')
    } catch (submitError) {
      setInquiryError(getInquiryErrorMessage(submitError, 'Could not send your question.'))
    } finally {
      setInquiryBusy(false)
    }
  }

  function startNewQuestion() {
    setSent(false)
    setInquiryError('')
    setInquiryNotice('')
  }

  return {
    inquiryBusy,
    inquiryError,
    inquiryNotice,
    sent,
    questionName,
    setQuestionName,
    questionEmail,
    setQuestionEmail,
    questionBody,
    setQuestionBody,
    sendQuestion,
    startNewQuestion,
  }
}
