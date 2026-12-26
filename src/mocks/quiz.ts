import type { RawQuizProgress, RawQuizQuestion, RawQuizResult } from '@/lib/api/contract'
import type { MockResponse } from './types'

// The investor quiz (E01; backend answer of 2026-12-23 § 5.6, specs/investor-quiz § 9): the example
// content of `dev` (read from GET /quiz?locale= on 2026-12-26, with its ids) and each person's
// answers in memory, scored with the backend's formula so the numbers move as in `dev`. The real
// questions, investors and photos are the PO's: this is for CI and for working without a backend.

type QuizLocale = 'es' | 'en' | 'pt'

const languageOf = (locale: string | undefined): QuizLocale =>
  locale === 'en' || locale === 'pt' ? locale : 'es'

/** `dev` marks every text of the example content, in its language. */
const EXAMPLE: Record<QuizLocale, string> = { es: '[ejemplo]', en: '[example]', pt: '[exemplo]' }

type Localized = Record<QuizLocale, string>

const DIMENSIONS: { slug: string; name: Localized; left: Localized; right: Localized }[] = [
  {
    slug: 'risk',
    name: { es: 'Riesgo', en: 'Risk', pt: 'Risco' },
    left: { es: 'Prudente', en: 'Cautious', pt: 'Prudente' },
    right: { es: 'Audaz', en: 'Bold', pt: 'Ousado' },
  },
  {
    slug: 'horizon',
    name: { es: 'Horizonte', en: 'Horizon', pt: 'Horizonte' },
    left: { es: 'Corto plazo', en: 'Short term', pt: 'Curto prazo' },
    right: { es: 'Largo plazo', en: 'Long term', pt: 'Longo prazo' },
  },
  {
    slug: 'style',
    name: { es: 'Estilo', en: 'Style', pt: 'Estilo' },
    left: { es: 'Valor', en: 'Value', pt: 'Valor' },
    right: { es: 'Crecimiento', en: 'Growth', pt: 'Crescimento' },
  },
  {
    slug: 'conviction',
    name: { es: 'Convicción', en: 'Conviction', pt: 'Convicção' },
    left: { es: 'Diversificado', en: 'Diversified', pt: 'Diversificado' },
    right: { es: 'Concentrado', en: 'Concentrated', pt: 'Concentrado' },
  },
]

/** The five-step scale every example question uses, worth 0, 0.25 … 1 (the backend hides it). */
const SCALE: Record<QuizLocale, string[]> = {
  es: ['Nada de acuerdo', 'Poco de acuerdo', 'Neutral', 'De acuerdo', 'Muy de acuerdo'],
  en: ['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'],
  pt: ['Discordo totalmente', 'Discordo', 'Neutro', 'Concordo', 'Concordo totalmente'],
}

/** `dev` keeps the question's Spanish text in every language, with that language's mark. */
const QUESTIONS: { id: string; dimension: string; text: string; options: string[] }[] = [
  {
    id: 'd7f523f7-0639-47a0-9460-d30ef0cce61f',
    dimension: 'risk',
    text: 'Una caída del 30% no me haría vender.',
    options: [
      'e9d690a6-d6cf-4b8b-ae12-aa3cfe99b1d2',
      '4f981d62-78c1-4af5-9088-160e5732ae39',
      '10cd802d-e536-4761-90d5-0ccba0c0f2ca',
      '7e199d5d-bc6f-42d7-b641-94b87fbae31f',
      'dda35522-5b8d-4b2b-bc1d-39249c0e519e',
    ],
  },
  {
    id: '3c1dc366-cfc9-4bed-9a24-0a6f80b4ce85',
    dimension: 'risk',
    text: 'Prefiero ganar mucho aunque pueda perder mucho.',
    options: [
      '5b79eaea-972d-4c62-872f-fc0d503e758f',
      '7da56e4e-adc9-4464-82fa-d4a82718d94f',
      '0b97b971-638e-4f65-8d1d-7401cb694d17',
      'b5ba64f8-ebca-4a3e-a436-ea9df9f1a05b',
      '3b3309a3-85a2-44ef-a8df-864b1499d6b9',
    ],
  },
  {
    id: '305e63f7-b1d2-48e4-b188-13a3eb222301',
    dimension: 'risk',
    text: 'Pondría plata en una empresa que recién arranca.',
    options: [
      '2f6ad684-d565-42f9-84e9-09e200682dba',
      '26ada197-b01e-48a5-bef5-beeddd62b2c4',
      '92d6fe1b-93e9-48e4-9578-02b30f17e949',
      '67ca2092-d12e-4a69-9c54-9ef13d8154a7',
      'fb2d862e-784f-4b90-9e43-538024e1866e',
    ],
  },
  {
    id: '00c98708-1e56-4e6f-81e4-099379084357',
    dimension: 'horizon',
    text: 'Compro pensando en diez años o más.',
    options: [
      '6ac569ae-2b59-4ca3-93ed-6d1f58429d60',
      'f0149b2c-893a-45bf-a015-4f2e262abc00',
      'c44c96c3-eb49-48ac-a110-03bf808223f2',
      'c2b25838-2801-4a68-999e-ccd8c2c2b5b0',
      '6a4bb422-b453-48bc-b40c-11c660458dc4',
    ],
  },
  {
    id: 'cfef3e8d-6c96-4f45-9777-049684a80f75',
    dimension: 'horizon',
    text: 'No miro el precio todos los días.',
    options: [
      '4cffabce-08d0-4185-87b3-d05cb12ce62b',
      '06e6fb88-7fd7-4cc3-a0b2-e3f414d42067',
      '91ea298b-e463-4a90-95eb-485d81a4abdb',
      '44b6a75c-1fe1-4e85-b929-1830b786555f',
      '7902bcbc-173c-4c0a-9516-265d882ee2e2',
    ],
  },
  {
    id: 'fb75343a-6fce-4ada-8987-ea5dd3f53d90',
    dimension: 'horizon',
    text: 'Me da igual lo que pase este trimestre.',
    options: [
      '8f8d48b2-689b-4cc7-81b0-1704d79b3153',
      'db99d8bc-82da-4704-9de9-e538b2ce4041',
      '7cbb45ad-fd11-4ba1-8464-5b3e78fe49ef',
      '308c2d86-de39-4955-b3dc-4241a0aef678',
      'acb23221-abe2-4ca2-b5a6-013ad65718a0',
    ],
  },
  {
    id: '941d3dcb-6fee-439a-b02a-4abc7671f421',
    dimension: 'style',
    text: 'Pago caro por una empresa que crece rápido.',
    options: [
      '4116abfa-ddbb-4d36-b260-cb8eeb86ec6f',
      '0081e8bb-ea35-46b4-a86f-1005501571e4',
      'e9d258b2-2abe-43d8-a407-afa65a0408e7',
      '9658b7f5-41b8-42a1-a1f5-934ecea5b6c4',
      '3367ad35-000a-41c3-8166-59b627aacf49',
    ],
  },
  {
    id: '2530891a-069f-4aab-afde-c3c3711ebb93',
    dimension: 'style',
    text: 'Me importa más el futuro que las ganancias de hoy.',
    options: [
      '821bad57-ae54-418c-a858-71e2e5ee91e5',
      '3a78c773-52b6-4b4f-9a05-fa2f018b3d3b',
      'cb9bf769-4083-4073-aceb-125f990bcb19',
      '28714cc7-e5bf-486c-a49a-456307b7da12',
      '75192087-ebc0-42b7-8750-45d2a8ca1f26',
    ],
  },
  {
    id: '8bf52edf-cf0e-4730-a91a-e3a3efe79623',
    dimension: 'style',
    text: 'Las empresas tecnológicas me atraen más que las clásicas.',
    options: [
      '0f615b46-cdc8-4932-9d89-ae8ca22e88b8',
      '312bfed3-f76a-490a-a691-dcce18cd194f',
      'b1f8dd4d-f850-4457-803c-08719352e4b3',
      '559b01ed-8d28-4200-b9f1-6c46f3191729',
      '21c1615f-2467-4d02-8916-3c8741a9ab2b',
    ],
  },
  {
    id: '68e9af63-a6c4-4cd4-a514-e6c13fa29027',
    dimension: 'conviction',
    text: 'Prefiero pocas inversiones que conozco bien.',
    options: [
      '387c5571-a13c-4f52-9ed5-8821000fd892',
      'd1a89c4b-5aff-4361-9b6f-face5d303a97',
      '4cc4597c-bdff-4f03-bb89-7c982e2c2f1d',
      'c809b682-5031-44ca-9046-668a19fed544',
      '1673dc73-873e-4500-81ea-5fe16d456a05',
    ],
  },
  {
    id: '27682077-8cdf-44e5-8d10-699be3359586',
    dimension: 'conviction',
    text: 'Pondría la mitad de mi cartera en una sola idea.',
    options: [
      'a968cd8a-15eb-4815-9001-3b8a3c15f454',
      'd4f7632b-5126-406a-b9e0-43f6b0762e2e',
      '2f741aeb-8beb-42a0-af38-9d2c5bcd1bd9',
      'ef4e721d-db19-49f6-a02d-8f3bd536b88f',
      'd2887df7-b889-4673-ace3-5f83b644b385',
    ],
  },
  {
    id: '35805117-bba2-453e-a189-0e1f77364893',
    dimension: 'conviction',
    text: 'Diversificar demasiado es no saber qué hacer.',
    options: [
      'ef59e77f-647c-4d87-9ebb-1a7dd5bdad62',
      '7a06e02e-66d1-46cc-9a3a-1bdd44ebb290',
      'c100180f-b901-4590-91ba-8089ee12a71c',
      'c6e60b26-307e-4b80-bf2c-2904ec43c177',
      'c0f9ed3f-9af5-45d0-aeb5-e89ec139b04b',
    ],
  },
]

/**
 * The example investors. Their names stay Spanish in every language, as in `dev`; the profiles
 * (0..100 per dimension) are made up here: the backend does not send them.
 */
const INVESTORS: { slug: string; name: string; profile: Record<string, number> }[] = [
  {
    slug: 'ejemplo-indexador',
    name: 'El Indexador',
    profile: { risk: 30, horizon: 90, style: 40, conviction: 10 },
  },
  {
    slug: 'ejemplo-paciente',
    name: 'La Paciente',
    profile: { risk: 40, horizon: 95, style: 20, conviction: 60 },
  },
  {
    slug: 'ejemplo-trader',
    name: 'La Trader',
    profile: { risk: 85, horizon: 10, style: 60, conviction: 70 },
  },
  {
    slug: 'ejemplo-visionario',
    name: 'El Visionario',
    profile: { risk: 90, horizon: 80, style: 95, conviction: 90 },
  },
]

const DESCRIPTION: Localized = {
  es: 'Inversor inventado para probar el test.',
  en: 'Made-up investor to test the quiz.',
  pt: 'Investidor inventado para testar o quiz.',
}

/** The id of question `n` (from 1), and of its option `o` (from 1): for tests and examples. */
export const quizQuestionId = (n: number): string => QUESTIONS[n - 1]?.id ?? ''
export const quizOptionId = (n: number, o: number): string => QUESTIONS[n - 1]?.options[o - 1] ?? ''
export const QUIZ_TOTAL = QUESTIONS.length

/** GET /api/v1/quiz?locale=: without a locale, or with one it does not know, in Spanish. */
export function mockQuizContent(locale: string | undefined) {
  const language = languageOf(locale)
  const mark = (text: string) => `${EXAMPLE[language]} ${text}`
  return {
    dimensions: DIMENSIONS.map((each) => ({
      slug: each.slug,
      name: mark(each.name[language]),
      leftLabel: mark(each.left[language]),
      rightLabel: mark(each.right[language]),
    })),
    questions: QUESTIONS.map((each, index): RawQuizQuestion => ({
      id: each.id,
      position: index + 1,
      dimension: each.dimension,
      kind: 'LIKERT',
      text: mark(each.text),
      options: each.options.map((id, o) => ({ id, text: mark(SCALE[language][o] ?? '') })),
    })),
    investors: INVESTORS.map((each) => ({
      slug: each.slug,
      name: `${EXAMPLE.es} ${each.name}`,
      description: mark(DESCRIPTION[language]),
    })),
  }
}

/** Each person's answers (question id → option id) and when they finished. */
const ANSWERS = new Map<string, Map<string, string>>()
const COMPLETED = new Map<string, string>()

const error = (status: number, code: string, extra: object = {}): MockResponse => ({
  status,
  body: { error: { code, message: 'mock', ...extra } },
})

/** Who may touch `userId`'s quiz: only its owner. `caller` null is a request without a session. */
function refusal(userId: string, caller: string | null): MockResponse | null {
  if (!caller) return error(401, 'UNAUTHENTICATED')
  if (userId !== caller) return error(403, 'USER_MISMATCH')
  return null
}

/** What an option is worth: its place on the scale, from 0 to 1. */
function valueOf(questionId: string, optionId: string): number | null {
  const question = QUESTIONS.find((each) => each.id === questionId)
  const index = question?.options.indexOf(optionId) ?? -1
  if (!question || index < 0) return null
  return index / (question.options.length - 1)
}

/** Each answered dimension: the average of its answers × 100. */
function dimensionsOf(answers: Map<string, string>): Record<string, number> {
  const sums = new Map<string, { sum: number; count: number }>()
  for (const [questionId, optionId] of answers) {
    const question = QUESTIONS.find((each) => each.id === questionId)
    const value = valueOf(questionId, optionId)
    if (!question || value === null) continue
    const entry = sums.get(question.dimension) ?? { sum: 0, count: 0 }
    sums.set(question.dimension, { sum: entry.sum + value, count: entry.count + 1 })
  }
  return Object.fromEntries(
    [...sums].map(([slug, { sum, count }]) => [slug, Math.round((sum / count) * 100)]),
  )
}

/** 100 − the average difference with the investor × 1.2, between 40 and 97. */
function similarity(you: Record<string, number>, profile: Record<string, number>): number {
  const slugs = Object.keys(you).filter((slug) => slug in profile)
  if (slugs.length === 0) return 40
  const difference =
    slugs.reduce((sum, slug) => sum + Math.abs((you[slug] ?? 0) - (profile[slug] ?? 0)), 0) /
    slugs.length
  return Math.min(97, Math.max(40, Math.round(100 - difference * 1.2)))
}

function progressOf(userId: string): RawQuizProgress {
  const answers = ANSWERS.get(userId) ?? new Map<string, string>()
  const answered = answers.size
  const you = dimensionsOf(answers)
  const ranked = INVESTORS.map((each) => ({ each, pct: similarity(you, each.profile) })).sort(
    (a, b) => b.pct - a.pct,
  )
  const best = ranked[0]
  const finished = answered === QUIZ_TOTAL
  const result: RawQuizResult | null =
    finished && best
      ? {
          investor: {
            slug: best.each.slug,
            name: `${EXAMPLE.es} ${best.each.name}`,
            description: `${EXAMPLE.es} ${DESCRIPTION.es}`,
            photoUrl: null,
            photoLicense: null,
          },
          pct: best.pct,
          you,
          investorProfile: best.each.profile,
          ranking: ranked.slice(0, 5).map(({ each, pct }) => ({
            slug: each.slug,
            name: `${EXAMPLE.es} ${each.name}`,
            pct,
          })),
          completedAt: COMPLETED.get(userId) ?? new Date().toISOString(),
        }
      : null
  return {
    answered,
    total: QUIZ_TOTAL,
    answers: [...answers].map(([questionId, optionId]) => ({ questionId, optionId })),
    // From the 5th answer until the last: the best match, shrunk by what is missing; the photo is
    // less blurred as the answers grow (`dev` has no photos).
    preview:
      answered >= 5 && !finished && best
        ? {
            pct: Math.round(best.pct * (0.75 + (0.25 * answered) / QUIZ_TOTAL)),
            blurLevel: Math.min(3, Math.floor((answered / QUIZ_TOTAL) * 4)),
            photoUrl: null,
          }
        : null,
    result,
  }
}

/** GET /api/v1/users/{userId}/quiz: what the person has. */
export function mockQuizProgress(userId: string, caller: string | null): MockResponse {
  return refusal(userId, caller) ?? { status: 200, body: progressOf(userId) }
}

/**
 * PUT /api/v1/users/{userId}/quiz: adds or changes answers, keeps the rest. `422 VALIDATION_ERROR`
 * without answers; `422 INVALID_ANSWER` with the `index` of one whose question does not exist or
 * whose option is not of its question. Nothing is saved when one fails.
 */
export function saveMockQuizAnswers(
  userId: string,
  body: unknown,
  caller: string | null,
): MockResponse {
  const refused = refusal(userId, caller)
  if (refused) return refused
  const answers = (body as { answers?: unknown } | null)?.answers
  if (!Array.isArray(answers) || answers.length === 0) return error(422, 'VALIDATION_ERROR')
  const valid: [string, string][] = []
  for (const [index, raw] of answers.entries()) {
    const { questionId, optionId } = (raw ?? {}) as Record<string, unknown>
    if (typeof questionId !== 'string' || typeof optionId !== 'string') {
      return error(422, 'INVALID_ANSWER', { index })
    }
    if (valueOf(questionId, optionId) === null) return error(422, 'INVALID_ANSWER', { index })
    valid.push([questionId, optionId])
  }
  const saved = ANSWERS.get(userId) ?? new Map<string, string>()
  for (const [questionId, optionId] of valid) saved.set(questionId, optionId)
  ANSWERS.set(userId, saved)
  if (saved.size === QUIZ_TOTAL && !COMPLETED.has(userId)) {
    COMPLETED.set(userId, new Date().toISOString())
  }
  return { status: 200, body: progressOf(userId) }
}

/** DELETE /api/v1/users/{userId}/quiz: starts again. */
export function resetMockQuiz(userId: string, caller: string | null): MockResponse {
  const refused = refusal(userId, caller)
  if (refused) return refused
  ANSWERS.delete(userId)
  COMPLETED.delete(userId)
  return { status: 204 }
}
