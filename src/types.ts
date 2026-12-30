export type ApplicationStage = 'saved' | 'applied' | 'interview' | 'offer' | 'closed'

export interface Job {
  id: number
  title: string
  company: string
  location: string
  source_url: string
  description: string
  extraction_method: string
  content_hash: string
  version: number
  archived: boolean
  created_at: string
  updated_at: string
}

export interface Dimension {
  key: string
  label: string
  score: number
  definition: string
  evidence: string[]
  confidence: number | null
}

export interface GapAction {
  keyword: string
  importance: 'high' | 'medium' | 'low'
  action: 'add' | 'clarify' | 'learn' | 'leave_unchanged'
  jd_evidence: string
  resume_evidence: string | null
  suggestion: string
  confidence: number | null
}

export interface Analysis {
  id?: number
  score: number
  verdict: string
  dimensions: Dimension[]
  gap_plan: GapAction[]
  methodology_version: string
  input_fingerprint: string
  methodology: {
    label: string
    weights: Record<string, number>
    repeatable: boolean
    limitations: string[]
  }
}

export interface AnalysisHistory extends Omit<Analysis, 'verdict'> {
  id: number
  job_id: number | null
  document_id: number | null
  created_at: string
}

export interface TailorResult {
  original: string
  tailored: string
  added_phrases: string[]
  warnings: string[]
  citations?: Array<{ evidence_id: number; source_id: number; url: string; statement: string }>
}

export interface DocumentVersion {
  id: number
  logical_id: string
  job_id: number | null
  kind: 'resume' | 'cover_letter'
  title: string
  original_text: string
  content: string
  template: string
  version: number
  approved: boolean
  content_hash: string
  evidence_snapshot: Array<{ evidence_id: number; hash: string }>
  created_at: string
}

export interface ResumeBase {
  job_id: number
  source_document_id: number
  source_title: string
  source_version: number
  content: string
  evidence_ids: number[]
  approved: false
  logical_id: null
  warnings: string[]
}

export interface WorkQueue {
  items: Array<{
    key: string
    kind: string
    title: string
    detail: string
    href: string
    due_at: string | null
    overdue: boolean
  }>
  has_more: boolean
  generated_at: string
  scope: string
}

export interface Application {
  id: number
  job_id: number | null
  company: string
  role: string
  source_url: string
  stage: ApplicationStage
  deadline: string | null
  notes: string
  resume_document_id: number | null
  cover_letter_document_id: number | null
  created_at: string
  updated_at: string
  outcome: '' | 'rejected' | 'withdrawn' | 'expired' | 'accepted'
}

export interface InterviewFeedback {
  score: number
  dimensions: Record<string, number>
  feedback: string
  matched_terms: string[]
  stronger_answer_outline: string
  evidence?: string[]
  limitations?: string
  follow_up?: string
}

export interface InterviewSession {
  id: number
  job_id: number | null
  document_id: number | null
  interview_type: string
  questions: Array<{ id: number; type: string; question: string }>
  answers: Array<{ question_index: number; answer: string; feedback: InterviewFeedback }>
  prep_brief: {
    competencies: string[]
    talking_points: string[]
    risk_areas: string[]
    questions_to_ask: string[]
    estimated_minutes: number
    evidence_reminder: string
  }
  status: string
  created_at: string
  updated_at: string
}

export interface OutreachKit {
  id: number
  job_id: number | null
  recipient_name: string
  recipient_role: string
  company: string
  tone: string
  variants: {
    subjects: string[]
    recruiter_email: string
    hiring_manager_note: string
    referral_request: string
    linkedin_message: string
    follow_ups: string[]
    evidence: string[]
  }
  created_at: string
  contact_id: number | null
  status: 'draft' | 'sent' | 'replied' | 'closed'
  revision: number
  updated_at: string
}

export interface SearchResult {
  title: string
  fit_score: number | null
  reason: string
  links: Record<string, string>
}

export interface SavedSearch {
  id: number
  name: string
  preferences: Record<string, unknown>
  results: SearchResult[]
  created_at: string
  updated_at: string
}

export interface CareerEvidence {
  id: number
  category: 'achievement' | 'skill' | 'project' | 'education' | 'certification' | 'story'
  title: string
  statement: string
  source: string
  verified: boolean
  tags: string[]
  created_at: string
  updated_at: string
}

export interface FollowUpTask {
  id: number
  application_id: number
  task_type: 'follow_up' | 'interview' | 'deadline' | 'networking' | 'thank_you' | 'custom'
  title: string
  due_at: string
  notes: string
  completed_at: string | null
  created_at: string
  updated_at: string
}

export interface ApplicationPackage {
  application_id: number
  readiness_score: number
  ready_count: number
  total_count: number
  checklist: Array<{ key: string; label: string; ready: boolean; detail: string }>
  resume: DocumentVersion | null
  cover_letter: DocumentVersion | null
}

export interface AnalyticsSummary {
  applications_by_stage: Record<ApplicationStage, number>
  average_match_score: number | null
  score_trend: Array<{ date: string; score: number; analysis_id: number }>
  recurring_gaps: Array<{ keyword: string; count: number }>
  interview_conversion_rate: number | null
  sample_size: number
}

export interface InsightRow {
  label: string
  decided: number
  interviews: number
  waiting: number
  rate: number | null
}

export interface Insights {
  applied: number
  interviews: number
  waiting: number
  wait_days: number
  min_group: number
  groups: Array<{ key: 'source' | 'resume' | 'age'; rows: InsightRow[] }>
}

export interface AuthSession {
  uid: string
  email: string
  displayName: string
  isDevelopment: boolean
}

export interface PortfolioSource {
  id: number
  repository: string
  commit_sha: string
  source_url: string
  description: string
  is_fork: boolean
  is_private: boolean
  status: string
  relationship: string
  contribution: string
  files: Array<{ path: string; bytes: number; excerpt: string }>
}

export interface ProjectEvidence {
  id: number
  source_id: number
  path: string
  start_line: number
  end_line: number
  content: string
  source_url: string
  kind: string
  review_status: 'observed' | 'approved' | 'rejected'
  approved_statement: string
}

export interface Citation {
  evidence_id: number
  source_id: number
  repository: string
  url: string
  excerpt: string
  statement: string
  review_status: string
  path: string
  start_line: number
  end_line: number
}

export interface ProjectRecommendation {
  run_id: number
  job_id: number
  requirements: Array<{
    id: string
    text: string
    priority: string
    status: 'supported' | 'partial' | 'missing'
    citations: Citation[]
  }>
  projects: Array<{
    source_id: number
    repository: string
    reason: string
    requirement_ids: string[]
  }>
  excluded_projects: Array<{ source_id: number; repository: string; reason: string }>
  bullets: Array<{ text: string; requirement_id: string; citation: Citation }>
  warnings: string[]
  method: string
  embedding_version: string
  input_fingerprint: string
  latency_ms: number
}

export interface WorkspaceData {
  resume_text: string
  jd_text: string
  selected_job_id: number | null
  tailored_text: string
  cover_letter: string
  evidence_ids: number[]
  resume_logical_id: string | null
  cover_logical_id: string | null
  target_title: string
  target_company: string
  target_url: string
}

export interface Contact {
  id: number
  job_id: number | null
  name: string
  role: string
  company: string
  linkedin_url: string
  relationship: string
  hiring_signal: string
  signal_url: string
  signal_observed_at: string | null
  status: 'saved' | 'contacted' | 'replied' | 'closed'
  follow_up_at: string | null
  stop_follow_up: boolean
}

export interface FeedPreferences {
  titles: string[]
  skills: string[]
  locations: string[]
  include_remote: boolean
  experience: 'entry' | 'mid' | 'any'
  max_age_days: 0 | 7 | 30 | 90
}

export interface MatchedRole {
  key: string
  name: string
  match: number
  strength: 'strong' | 'partial' | 'low'
  needs_met: number
  skills_used: number
  postings: number
  have: string[]
  missing: Array<{ skill: string; percent: number }>
  essential_missing: string[]
  open_count: number
  openings: Array<{
    id: number
    title: string
    company: string
    location: string
    url: string
    age_days: number | null
    remote_unconfirmed: boolean
  }>
  feed_titles: string[]
}

export interface RoleMatches {
  roles: MatchedRole[]
  postings: number
  fresh_days: number
  skills: string[]
  last_checked_at: string | null
}

export type FeedCall = 'apply' | 'stretch' | 'skip'

export interface FeedItem {
  id: number
  title: string
  company: string
  location: string
  url: string
  remote_unconfirmed: boolean
  level: 'intern' | 'entry' | 'mid' | 'senior' | 'unknown'
  min_years: number | null
  posted_at: string | null
  age_days: number | null
  reposted_from: string | null
  last_seen_at: string
  is_new: boolean
  verdict?: { call: FeedCall; reasons: Array<{ good: boolean; text: string }> } | null
  shown_skills: Array<{
    skill: string
    kind: 'project' | 'achievement' | 'resume' | 'listed'
    label: string
    url: string
  }>
  missing_skills: string[]
  saved_job_id: number | null
}

export interface JobFeed {
  items: FeedItem[]
  /** Missing until the API that computes verdicts is deployed. */
  calls?: Record<FeedCall, number>
  total: number
  new_count: number
  too_old_count: number
  hidden_count: number
  known_skills: string[]
  generated_at: string
  preferences: FeedPreferences
  configured: boolean
  cities: string[]
  sync: {
    refreshing: boolean
    enabled: boolean
    boards_total: number
    boards_checked: number
    boards_failing: number
    last_checked_at: string | null
  }
}
