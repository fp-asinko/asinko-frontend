import type { RawQuizProgress, RawQuizQuestion, RawQuizResult } from '@/lib/api/contract'
import type { MockResponse } from './types'

// The investor quiz (E01; backend answer of 2026-12-23 § 5.6, specs/investor-quiz § 9): the content
// of the onboarding simulation (50 questions in 5 blocks, one dimension per block, and its 10
// investors; Juan, 2026-12-27, instead of the 12 marked examples of `dev`) and each person's
// answers in memory, scored with the backend's formula. The real questions, investors and photos
// are the PO's: this is for CI and for working without a backend.

type QuizLocale = 'es' | 'en' | 'pt'

const languageOf = (locale: string | undefined): QuizLocale =>
  locale === 'en' || locale === 'pt' ? locale : 'es'

type Localized = Record<QuizLocale, string>

/** In the simulation's order: each block of 10 questions is one of these, from the first. */
const DIMENSIONS: { slug: string; name: Localized; left: Localized; right: Localized }[] = [
  {
    slug: 'horizon',
    name: { es: 'Tu horizonte', en: 'Your horizon', pt: 'Seu horizonte' },
    left: { es: 'Corto plazo', en: 'Short term', pt: 'Curto prazo' },
    right: { es: 'Largo plazo', en: 'Long term', pt: 'Longo prazo' },
  },
  {
    slug: 'risk',
    name: { es: 'Tu riesgo', en: 'Your risk', pt: 'Seu risco' },
    left: { es: 'Prudente', en: 'Cautious', pt: 'Prudente' },
    right: { es: 'Arriesgado', en: 'Daring', pt: 'Arrojado' },
  },
  {
    slug: 'crowd',
    name: { es: 'La corriente', en: 'The crowd', pt: 'A corrente' },
    left: { es: 'Con la corriente', en: 'With the crowd', pt: 'A favor da corrente' },
    right: { es: 'Contra la corriente', en: 'Against the crowd', pt: 'Contra a corrente' },
  },
  {
    slug: 'lens',
    name: { es: 'Tu mirada', en: 'Your lens', pt: 'Seu olhar' },
    left: { es: 'Cada empresa', en: 'Each company', pt: 'Cada empresa' },
    right: { es: 'El panorama global', en: 'The big picture', pt: 'O panorama global' },
  },
  {
    slug: 'novelty',
    name: { es: 'Lo nuevo', en: 'The new', pt: 'O novo' },
    left: { es: 'Lo probado', en: 'The proven', pt: 'O comprovado' },
    right: { es: 'Lo nuevo', en: 'The new', pt: 'O novo' },
  },
]

/** The agreement scale, worth 0, 0.25 … 1 toward the right end ('L'), or the other way ('R'). */
const SCALE: Record<QuizLocale, string[]> = {
  es: ['Nada que ver conmigo', 'Poco', 'A veces', 'Bastante', 'Totalmente yo'],
  en: ['Not me at all', 'A little', 'Sometimes', 'Quite a lot', 'Totally me'],
  pt: ['Nada a ver comigo', 'Pouco', 'Às vezes', 'Bastante', 'Totalmente eu'],
}

/**
 * The questions, in Spanish in every language as `dev` does (only the scale is translated): the
 * agreement scale ('L', or 'R' reversed) or options of their own with what each is worth.
 */
const CONTENT: [text: string, options: 'L' | 'R' | [text: string, value: number][]][] = [
  ['Cuando compro algo, pienso en tenerlo años, no semanas.', 'L'],
  ['Reviso mis inversiones varias veces al día.', 'R'],
  [
    'Compras una acción y en una semana sube un 15 %. ¿Qué haces?',
    [
      ['Vendo y tomo la ganancia', 0],
      ['Vendo una parte', 0.35],
      ['La dejo: compré por otra cosa', 0.8],
      ['Compro más si la idea sigue en pie', 1],
    ],
  ],
  ['Me aburre esperar a que una inversión madure.', 'R'],
  ['Prefiero el interés compuesto a los golpes de suerte.', 'L'],
  [
    '¿Cuánto tiempo sueles mantener una posición?',
    [
      ['Horas o días', 0],
      ['Semanas', 0.33],
      ['Meses', 0.66],
      ['Años', 1],
    ],
  ],
  ['Las noticias del día cambian poco mis decisiones.', 'L'],
  ['Me gusta entrar y salir rápido del mercado.', 'R'],
  ['Si el precio cae pero el negocio sigue bien, no vendo.', 'L'],
  ['Mido mis resultados por mes, no por década.', 'R'],
  ['Estoy cómodo perdiendo un 30 % en el camino si la idea es buena.', 'L'],
  ['Uso stop loss en casi todo lo que compro.', 'R'],
  [
    '¿Qué parte de tu cartera pondrías en una sola idea?',
    [
      ['Menos del 5 %', 0],
      ['Del 5 al 15 %', 0.33],
      ['Del 15 al 40 %', 0.66],
      ['Más del 40 %', 1],
    ],
  ],
  ['He usado o usaría apalancamiento.', 'L'],
  ['Prefiero ganar poco seguro que mucho con dudas.', 'R'],
  ['Las opciones y los derivados me atraen.', 'L'],
  [
    'Algo que compraste cae un 40 % en un mes. ¿Qué haces?',
    [
      ['Vendo todo', 0],
      ['Vendo una parte', 0.33],
      ['No toco nada', 0.66],
      ['Compro más', 1],
    ],
  ],
  ['Diversificar es para quien no sabe lo que hace.', 'L'],
  ['Duermo mal cuando el mercado está volátil.', 'R'],
  ['Busco apuestas que puedan multiplicarse por diez.', 'L'],
  ['Me gusta comprar lo que nadie quiere.', 'L'],
  ['Si todos hablan de una acción, ya llegué tarde.', 'L'],
  ['Lo que sube suele seguir subiendo.', 'R'],
  [
    'El mercado entra en pánico y todo cae. ¿Qué haces?',
    [
      ['Salgo hasta que se calme', 0],
      ['Espero', 0.4],
      ['Busco gangas', 0.8],
      ['Es lo que estaba esperando', 1],
    ],
  ],
  ['Confío más en mi análisis que en el consenso.', 'L'],
  ['Me incomoda pensar distinto que la mayoría.', 'R'],
  ['Alguna vez aposté contra el mercado.', 'L'],
  ['Los analistas famosos suelen tener razón.', 'R'],
  [
    '¿Dónde buscas ideas?',
    [
      ['Lo más comentado en redes', 0],
      ['Lo que recomiendan los expertos', 0.3],
      ['Rankings y filtros', 0.6],
      ['Donde nadie está mirando', 1],
    ],
  ],
  ['Prefiero equivocarme solo que acertar con la multitud.', 'L'],
  ['Las tasas de interés pesan en todo lo que decido.', 'L'],
  ['Leo los balances de una empresa con detalle.', 'R'],
  [
    'Antes de invertir, ¿qué miras primero?',
    [
      ['La empresa y su negocio', 0],
      ['El sector', 0.33],
      ['El país y su economía', 0.66],
      ['La economía global', 1],
    ],
  ],
  ['Sigo las decisiones de la Fed y de otros bancos centrales.', 'L'],
  ['Me importa más quién dirige una empresa que el ciclo económico.', 'R'],
  ['Paso de acciones a bonos, monedas o commodities según el momento.', 'L'],
  ['Un buen negocio vale aunque la economía vaya mal.', 'R'],
  [
    '¿Qué noticia te mueve más?',
    [
      ['Los resultados de una empresa', 0],
      ['Una fusión o una compra', 0.25],
      ['Un dato de inflación', 0.75],
      ['Una guerra o una elección', 1],
    ],
  ],
  ['Veo el mundo como un tablero por donde se mueve el dinero.', 'L'],
  ['Puedo pasar horas con el informe anual de una empresa.', 'R'],
  ['Tengo o tendría cripto en mi cartera.', 'L'],
  ['Desconfío de lo que no genera flujo de caja.', 'R'],
  [
    'Aparece una tecnología que promete cambiarlo todo. ¿Qué haces?',
    [
      ['La ignoro', 0],
      ['Espero a que se pruebe', 0.33],
      ['Pongo algo chico', 0.66],
      ['Entro fuerte desde temprano', 1],
    ],
  ],
  ['Las finanzas descentralizadas son el futuro.', 'L'],
  ['Prefiero empresas con décadas de historia.', 'R'],
  ['Me gusta entrar antes de que algo sea masivo.', 'L'],
  ['El oro y los bonos me dan tranquilidad.', 'R'],
  [
    '¿Qué te parece más arriesgado?',
    [
      ['Una cripto nueva', 0],
      ['Una startup', 0.33],
      ['El bono de un país emergente', 0.66],
      ['Dejar la plata quieta en el banco', 1],
    ],
  ],
  ['Leo sobre tecnología tanto como sobre finanzas.', 'L'],
  ['Los lanzamientos y las salidas a bolsa me entusiasman.', 'L'],
]

/** A uuid of its own per question (`n`) and option (`o`), stable between runs. */
const pad = (n: number, size: number) => String(n).padStart(size, '0')
const questionUuid = (n: number) => `00000000-0000-4000-8000-0000000${pad(n, 3)}00`
const optionUuid = (n: number, o: number) =>
  `00000000-0000-4000-8000-0000000${pad(n, 3)}${pad(o, 2)}`

type MockQuestion = {
  id: string
  dimension: string
  text: string
  /** The option's own text (in Spanish), or its place on the scale. */
  options: { id: string; text: string | number; value: number }[]
}

const QUESTIONS: MockQuestion[] = CONTENT.map(([text, options], index) => {
  const n = index + 1
  const scale = options === 'L' || options === 'R'
  const values = scale
    ? [0, 0.25, 0.5, 0.75, 1].map((value) => (options === 'R' ? 1 - value : value))
    : options.map(([, value]) => value)
  return {
    id: questionUuid(n),
    dimension: DIMENSIONS[Math.floor(index / 10)]?.slug ?? '',
    text,
    options: values.map((value, o) => ({
      id: optionUuid(n, o + 1),
      text: scale ? o : (options[o]?.[0] ?? ''),
      value,
    })),
  }
})

/**
 * The simulation's investors and their profiles (0..100 per dimension), as it has them. The photos
 * are the backend's: without them, the sepia "?".
 */
const INVESTORS: {
  slug: string
  name: string
  description: string
  profile: Record<string, number>
}[] = [
  ['buffett', 'Warren Buffett', 'Inversor de valor · Berkshire Hathaway', [95, 25, 60, 15, 5]],
  ['druckenmiller', 'Stanley Druckenmiller', 'Macro global · Duquesne', [40, 75, 50, 95, 40]],
  ['burry', 'Michael Burry', 'Contrarian · anticipó la crisis de 2008', [70, 70, 95, 40, 15]],
  ['icahn', 'Carl Icahn', 'Inversor activista', [65, 70, 75, 10, 10]],
  ['satoshi', 'Satoshi Nakamoto', 'Creador de Bitcoin', [95, 60, 90, 70, 100]],
  ['wolf', 'Wolf of Wall Street', 'El de la película', [5, 100, 10, 20, 50]],
  ['jeppe', 'Jeppe Kirk Bonde', 'Popular Investor en eToro', [80, 35, 40, 40, 35]],
  ['pietari', 'Pietari Laurila', 'Popular Investor en eToro', [70, 40, 35, 30, 60]],
  ['dan', 'Dan Hamernik', 'Popular Investor en eToro', [50, 50, 50, 50, 30]],
  ['thomas', 'Thomas Parry Jones', 'Popular Investor en eToro', [60, 30, 45, 60, 20]],
].map(([slug, name, description, values]) => ({
  slug: slug as string,
  name: name as string,
  description: description as string,
  profile: Object.fromEntries(
    DIMENSIONS.map((dimension, d) => [dimension.slug, (values as number[])[d] ?? 50]),
  ),
}))

/** The id of question `n` (from 1), and of its option `o` (from 1): for tests and examples. */
export const quizQuestionId = (n: number): string => QUESTIONS[n - 1]?.id ?? ''
export const quizOptionId = (n: number, o: number): string =>
  QUESTIONS[n - 1]?.options[o - 1]?.id ?? ''
export const QUIZ_TOTAL = QUESTIONS.length

/** GET /api/v1/quiz?locale=: without a locale, or with one it does not know, in Spanish. */
export function mockQuizContent(locale: string | undefined) {
  const language = languageOf(locale)
  return {
    dimensions: DIMENSIONS.map((each) => ({
      slug: each.slug,
      name: each.name[language],
      leftLabel: each.left[language],
      rightLabel: each.right[language],
    })),
    questions: QUESTIONS.map((each, index): RawQuizQuestion => ({
      id: each.id,
      position: index + 1,
      dimension: each.dimension,
      kind: typeof each.options[0]?.text === 'number' ? 'LIKERT' : 'CHOICE',
      text: each.text,
      options: each.options.map(({ id, text }) => ({
        id,
        text: typeof text === 'number' ? (SCALE[language][text] ?? '') : text,
      })),
    })),
    investors: INVESTORS.map(({ slug, name, description }) => ({ slug, name, description })),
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

/** What an option is worth toward the right end of its dimension, from 0 to 1. */
function valueOf(questionId: string, optionId: string): number | null {
  const question = QUESTIONS.find((each) => each.id === questionId)
  return question?.options.find((each) => each.id === optionId)?.value ?? null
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
            name: best.each.name,
            description: best.each.description,
            photoUrl: null,
            photoLicense: null,
          },
          pct: best.pct,
          you,
          investorProfile: best.each.profile,
          ranking: ranked.slice(0, 5).map(({ each, pct }) => ({
            slug: each.slug,
            name: each.name,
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
    // less blurred as the answers grow (no photos here).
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

/** The three investors that come out most, with their share of the results: made up here. */
const STATS_TOP: [slug: string, pct: number][] = [
  ['buffett', 24],
  ['jeppe', 18],
  ['satoshi', 15],
]

/**
 * GET /api/v1/quiz/stats (P-075, proposal): how many finished, starting from a made-up 1,240 plus
 * those who finish here, and the investors that come out most.
 */
export function mockQuizStats(): MockResponse {
  return {
    status: 200,
    body: {
      completed: 1240 + COMPLETED.size,
      top: STATS_TOP.map(([slug, pct]) => ({
        slug,
        name: INVESTORS.find((each) => each.slug === slug)?.name ?? slug,
        pct,
      })),
    },
  }
}
