import { checkMessage } from './scamCheck'

const ids = (text: string): string[] => checkMessage(text).findings.map((item) => item.id)

it.each([
  ['Kindly pay a refundable security deposit of Rs. 2,500 to confirm your seat.', 'fee'],
  ['This is not a fee, only a refundable security deposit of ₹2000.', 'fee'],
  ['Please transfer INR 1500 to the account below.', 'fee'],
  ['You must complete the security\ndeposit before joining.', 'fee'],
  ['Like YouTube videos and get paid ₹50 each.', 'task'],
  ['Earn Rs 5000 per day from home', 'task'],
  ['Share the OTP you receive with our HR team.', 'secret'],
  ['Install AnyDesk so we can set up your profile.', 'remote-app'],
  ['You are selected. No interview needed.', 'no-interview'],
  ['Write to hr@infosys-careers.in', 'lookalike'],
  ['Write to jobs@tcs.com.offer-desk.in', 'lookalike'],
])('flags %s', (text, id) => {
  const result = checkMessage(text)
  expect(result.findings.map((item) => item.id)).toContain(id)
  expect(result.level).toBe('stop')
})

it.each([
  'Infosys never charges any fee or security deposit at any stage of hiring.',
  'We do not ask candidates for money.',
  'We will pay you Rs 40000 per month as a stipend.',
  'Never share your OTP or card details with anyone.',
  'Your interview is on Monday at 11 am. Reply to priya@infosys.com with any questions.',
  'Apply at https://www.amazon.jobs/en/jobs/1 or https://careers.wipro.com',
  'You will build payment systems, review product code and work on fee calculation.',
])('does not flag ordinary text: %s', (text) => {
  expect(checkMessage(text)).toEqual({ level: 'clear', findings: [] })
})

it('grades weaker signs by how many appear and quotes the text', () => {
  expect(checkMessage('Message us on WhatsApp.').level).toBe('check')
  const result = checkMessage('Message us on WhatsApp. Send your CV to acme.hr@gmail.com')
  expect(result.level).toBe('careful')
  expect(result.findings.map((item) => item.quote)).toEqual([
    'Message us on WhatsApp',
    'acme.hr@gmail.com',
  ])
  expect(ids('Do not share your Aadhaar card with anyone')).toEqual([])
})
