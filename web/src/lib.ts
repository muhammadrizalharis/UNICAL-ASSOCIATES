/** Jalur API milik jurnal dan naskah. */
import type {
  Article, AuthorManuscript, Candidate, DecisionKind, Draft, EditorManuscript, EditorSummary, Finding, Issue, IssueDetail, Journal,
  ManuscriptSummary, Person, Profile, ReviewAnswer, ReviewPaper, ReviewTask, SearchResult, Statistics,
} from '../../shared/api.ts'
import { request } from './base/api.ts'

export type JournalInput = Pick<Journal, 'name' | 'abbreviation' | 'issn' | 'scope'>

export const api = {
  journals: () => request<Journal[]>('/journals'),
  journal: (id: number) => request<Journal & { issues: Issue[] }>(`/journals/${id}`),
  issue: (id: number) => request<IssueDetail>(`/issues/${id}`),
  article: (id: number) => request<Article>(`/articles/${id}`),
  person: (id: number) => request<Person>(`/people/${id}`),
  search: (query: string) => request<SearchResult>(`/search?${query}`),
  statistics: () => request<Statistics>('/statistics'),

  profile: () => request<Profile>('/profile'),
  saveProfile: (profile: Profile) => request<Profile>('/profile', 'PUT', profile),

  manuscripts: () => request<ManuscriptSummary[]>('/manuscripts'),
  manuscript: (id: number) => request<AuthorManuscript>(`/manuscripts/${id}`),
  saveDraft: (id: number | null, draft: Draft) =>
    request<AuthorManuscript>(id === null ? '/manuscripts' : `/manuscripts/${id}`, id === null ? 'POST' : 'PUT', draft),
  deleteDraft: (id: number) => request(`/manuscripts/${id}`, 'DELETE'),
  checkDraft: (id: number) => request<Finding[]>(`/manuscripts/${id}/check`),
  submit: (id: number) => request<AuthorManuscript>(`/manuscripts/${id}/submit`, 'POST'),
  withdraw: (id: number) => request<AuthorManuscript>(`/manuscripts/${id}/withdraw`, 'POST'),

  reviews: () => request<ReviewTask[]>('/reviews'),
  review: (id: number) => request<ReviewPaper>(`/reviews/${id}`),
  sendReview: (id: number, answer: ReviewAnswer) => request(`/reviews/${id}`, 'POST', answer),
  declineReview: (id: number, reason: string) => request(`/reviews/${id}/decline`, 'POST', { reason }),

  desk: () => request<EditorSummary[]>('/editor/manuscripts'),
  deskManuscript: (id: number) => request<EditorManuscript>(`/editor/manuscripts/${id}`),
  candidates: (id: number) => request<Candidate[]>(`/editor/manuscripts/${id}/reviewers`),
  assign: (id: number, reviewer: number, days: number) =>
    request<EditorManuscript>(`/editor/manuscripts/${id}/reviews`, 'POST', { reviewer_id: reviewer, days }),
  cancelReview: (id: number) => request<EditorManuscript>(`/editor/reviews/${id}`, 'DELETE'),
  decide: (id: number, decision: DecisionKind, letter: string) =>
    request<EditorManuscript>(`/editor/manuscripts/${id}/decision`, 'POST', { decision, letter }),
  publish: (id: number, issue: number, first: number, last: number) =>
    request<{ article_id: number }>(`/editor/manuscripts/${id}/publish`, 'POST', { issue_id: issue, first_page: first, last_page: last }),
  addIssue: (issue: Omit<Issue, 'id' | 'articles'>) => request<Issue>('/editor/issues', 'POST', issue),

  saveJournal: (id: number | null, code: string, input: JournalInput) =>
    id === null ? request<Journal>('/manage/journals', 'POST', { code, ...input }) : request<Journal>(`/manage/journals/${id}`, 'PUT', input),
  removeJournal: (id: number) => request(`/manage/journals/${id}`, 'DELETE'),
}
