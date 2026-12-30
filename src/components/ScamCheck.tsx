import { useState } from 'react'
import { checkMessage, type ScamResult } from '../utils/scamCheck'
import { Button } from './Button'
import { Panel } from './Panel'

const verdicts = {
  stop: {
    title: 'Stop. This has strong warning signs.',
    text: 'Don’t pay, share codes or send documents until you have confirmed it with the company yourself.',
  },
  careful: {
    title: 'Be careful. Several things need checking.',
    text: 'None of these proves a scam, but together they are a reason to slow down.',
  },
  check: {
    title: 'Check one thing first.',
    text: 'This is common in genuine messages too. Confirm it before you go further.',
  },
  clear: {
    title: 'No known warning signs found.',
    text: 'That doesn’t prove it is genuine. A careful scam can read like a real offer, so do the checks below.',
  },
} as const

export function ScamCheck(): React.JSX.Element {
  const [text, setText] = useState('')
  const [result, setResult] = useState<ScamResult | null>(null)
  const ready = text.trim().length >= 20
  return (
    <div className="space-y-5">
      <Panel>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            if (ready) setResult(checkMessage(text))
          }}
        >
          <label className="text-sm font-medium text-ink-700" htmlFor="scam-text">
            Paste the message, email or offer letter
          </label>
          <textarea
            id="scam-text"
            className="mt-2 min-h-48 w-full rounded-lg border border-ink-300 p-3 text-sm leading-6"
            value={text}
            maxLength={30_000}
            aria-describedby="scam-privacy"
            onChange={(event) => {
              setText(event.target.value)
              setResult(null)
            }}
          />
          <p id="scam-privacy" className="mt-2 text-sm leading-6 text-ink-600">
            Checked on your device. The text is not sent or saved. Works with messages in English.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button type="submit" disabled={!ready}>
              Check this message
            </Button>
            {text && (
              <Button
                variant="ghost"
                onClick={() => {
                  setText('')
                  setResult(null)
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </form>
        <div role="status">
          {result && (
            <div className="scam-result" data-level={result.level}>
              <h2 className="panel-title">{verdicts[result.level].title}</h2>
              <p className="mt-2 text-sm leading-6">{verdicts[result.level].text}</p>
              {result.findings.length > 0 && (
                <ul className="scam-findings">
                  {result.findings.map((item) => (
                    <li key={item.id}>
                      <h3 className="font-medium text-ink-950">{item.title}</h3>
                      <blockquote>“{item.quote}”</blockquote>
                      <p>{item.why}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </Panel>
      <Panel title="Check it yourself">
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-ink-700">
          <li>
            Type the company’s web address yourself and find the role on its careers page. Don’t use
            the link in the message.
          </li>
          <li>Contact the company using details from its website, and ask if the offer is real.</li>
          <li>Read the sender’s address after the @ sign, letter by letter.</li>
          <li>Don’t pay to get a job, even if the money is called refundable.</li>
        </ul>
        <p className="mt-4 text-sm leading-6 text-ink-700">
          Already paid or shared bank details? In India, call{' '}
          <a className="underline" href="tel:1930">
            1930
          </a>{' '}
          straight away, tell your bank, and report it at{' '}
          <a className="underline" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">
            cybercrime.gov.in
          </a>
          . Keep screenshots and transaction numbers.
        </p>
      </Panel>
    </div>
  )
}
