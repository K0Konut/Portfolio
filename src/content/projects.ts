import { LOCALES, type Locale } from '../router/pages'
import { MONTH, isObject, isText, parsePeriod, type Json } from './check'
import { editState } from './edit-state'
import type { CaseItem, Device, Period, Project, Stat } from './types'

/* Chargeur des études de cas : la copie du contenu de Dashility, content/<langue>/projets.json
   (architecture technique §4). La forme de chaque entrée est vérifiée au chargement : un champ manquant ou
   renommé dans Structure fait échouer le build, avec le projet et le champ en cause. */
const files = import.meta.glob<unknown>('/content/*/projets.json', {
  eager: true,
  import: 'default',
})

const DEVICES: Record<string, Device> = { navigateur: 'browser', telephone: 'phone' }

/** Vérifie une entrée de Dashility (type `projets`) et la met en forme ; `where` nomme le fichier.
    `lenient` (mode édition, §4 bis) : un champ manquant vaut vide au lieu de faire échouer, pour qu'un
    brouillon incomplet s'affiche et se remplisse sur la page. */
export function parseProject(entry: unknown, where: string, { lenient = false } = {}): Project {
  const e = isObject(entry) ? entry : {}
  const f = isObject(e.fields) ? e.fields : {}
  const id = isText(e.id) ? e.id : undefined
  // Un brouillon neuf n'a pas encore d'identifiant d'URL : son id le remplace comme clé
  const slug = isText(e.slug) ? e.slug : lenient && id ? id : '?'
  // `field` : la page d'aperçu nomme le champ en cause
  const fail = (field: string): never => {
    throw Object.assign(
      new Error(`${where}, projet « ${slug} » : champ « ${field} » manquant ou invalide`),
      { field },
    )
  }
  const miss = <T>(field: string, empty: T): T => (lenient ? empty : fail(field))
  const text = (key: string, v: unknown = f[key]) => (isText(v) ? v : miss(key, ''))
  const optional = (key: string, v: unknown = f[key]) =>
    v === null || v === undefined ? undefined : text(key, v)
  const rich = (key: string, v: unknown = f[key]) =>
    isObject(v) && typeof v.html === 'string' ? v.html : miss(key, '')
  const list = (key: string) =>
    Array.isArray(f[key]) ? (f[key] as unknown[]) : miss(key, [] as unknown[])
  const choice = (key: string) => {
    const v = f[key]
    return isObject(v) && isText(v.key) && isText(v.label)
      ? { key: v.key, label: v.label }
      : miss(key, { key: '', label: '' })
  }
  const items = (key: string): CaseItem[] =>
    list(key).map((item) => {
      const i = isObject(item) ? item : {}
      return {
        title: text(`${key}.titre`, i.titre),
        html: rich(`${key}.description`, i.description),
        tradeOff: key === 'choix' ? optional('choix.compromis', i.compromis) : undefined,
      }
    })
  const number = (key: string, v: unknown) =>
    v === null || v === undefined ? undefined : typeof v === 'number' ? v : miss(key, undefined)

  if (slug === '?') fail('slug')
  const period = parsePeriod(f.periode) ?? miss('periode', { start: '' })
  const capture = f.capture
  const validCapture = isObject(capture) && isText(capture.src) && isObject(capture.srcset)
  const c = (validCapture ? capture : miss('capture', { srcset: {} })) as Json & { srcset: Json }
  const device = DEVICES[choice('cadre').key] ?? miss('cadre', 'browser')
  const stack = list('stack')
  if (!stack.length || !stack.every(isText)) miss('stack', null)
  const featured =
    typeof f.a_la_une === 'boolean' ? f.a_la_une : f.a_la_une == null ? false : fail('a_la_une')

  return {
    id,
    slug,
    publishedSlug: isText(e.publishedSlug) ? e.publishedSlug : undefined,
    title: text('titre'),
    description: text('accroche'),
    tags: [choice('type').label].filter(Boolean),
    stack: stack.filter(isText),
    capture: {
      device,
      src: typeof c.src === 'string' ? c.src : undefined,
      srcset: typeof c.srcset.webp === 'string' ? c.srcset.webp : undefined,
      alt: text('capture.alt', c.alt),
    },
    period,
    featured,
    meta: {
      type: choice('type').label,
      role: text('role'),
      team: text('equipe'),
      privateCode: optional('code_prive'),
    },
    links: { code: optional('code'), demo: optional('demo') },
    body: {
      contexte: rich('contexte'),
      besoin: rich('besoin'),
      contraintes: items('contraintes'),
      methodeIntro: optional('methode_intro'),
      methode: items('methode'),
      choix: items('choix'),
      resultats: list('resultats').map((item): Stat => {
        const i = isObject(item) ? item : {}
        return {
          value: text('resultats.valeur', i.valeur),
          label: text('resultats.libelle', i.libelle),
          before: number('resultats.avant', i.avant),
          after: number('resultats.apres', i.apres),
        }
      }),
      conclusion: f.conclusion == null ? undefined : rich('conclusion'),
      enseignements: items('enseignements'),
    },
  }
}

/** Clé de tri : la fin de la période, « en cours » d'abord, puis le début */
const recency = ({ period }: Project) =>
  `${period.ongoing ? '9999-99' : (period.end ?? period.start)} ${period.start}`

/** Les projets d'un fichier copié (ou des brouillons, avec `lenient`), du plus récent au plus ancien */
export function parseProjects(data: unknown, where: string, options = {}): Project[] {
  if (!Array.isArray(data)) throw new Error(`${where} : une liste de projets est attendue`)
  return data
    .map((entry) => parseProject(entry, where, options))
    .sort((a, b) => recency(b).localeCompare(recency(a)))
}

const PROJECTS = Object.fromEntries(
  LOCALES.map((l) => {
    const file = `/content/${l}/projets.json`
    // Pas de copie dans une langue (dépôt neuf) : aucun projet ; check-content exige le français à la mise en ligne
    return [l, file in files ? parseProjects(files[file], file) : []]
  }),
) as Record<Locale, Project[]>

/** Les projets d'une langue, du plus récent au plus ancien ; un projet sans version anglaise n'est qu'en français */
export const projects = (locale: Locale): Project[] =>
  // Mode édition : les brouillons, réactifs (§4 bis)
  editState.projects[locale] ?? PROJECTS[locale]

const selections = import.meta.glob<unknown>('/content/*/mis-en-avant.json', {
  eager: true,
  import: 'default',
})

/** Les projets d'une sélection de Dashility (liste de slugs), dans son ordre ; un slug inconnu fait échouer le build */
export function parseFeatured(data: unknown, all: Project[], where: string): Project[] {
  if (!Array.isArray(data)) throw new Error(`${where} : une liste de slugs est attendue`)
  return data.map((slug) => {
    const project = all.find((p) => p.slug === slug)
    if (!project) throw new Error(`${where} : aucun projet « ${String(slug)} » dans projets.json`)
    return project
  })
}

const FEATURED = Object.fromEntries(
  LOCALES.map((l) => {
    const file = `/content/${l}/mis-en-avant.json`
    return [l, file in selections ? parseFeatured(selections[file], PROJECTS[l], file) : []]
  }),
) as Record<Locale, Project[]>

/** Les projets mis en avant sur l'accueil (trois au plus), choisis par Dashility : mis-en-avant.json */
export const featuredProjects = (locale: Locale): Project[] => FEATURED[locale]

/** La période dans la langue de la page : « oct. 2026 – en cours », « sept. 2020 – juil. 2022 » */
export function formatPeriod(period: Period, locale: Locale, ongoing: string): string {
  const month = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
  // Brouillon sans période (mode édition) : rien à afficher plutôt qu'une date invalide
  if (!MONTH.test(period.start)) return ''
  const date = (m: string) => month.format(new Date(`${m}-01T00:00:00Z`))
  const end = period.ongoing
    ? ongoing
    : period.end && period.end !== period.start
      ? date(period.end)
      : ''
  return end ? `${date(period.start)} – ${end}` : date(period.start)
}

/** Les sections d'une étude de cas, dans l'ordre du gabarit ; une section vide n'est ni affichée ni au sommaire */
export const CASE_SECTIONS = [
  'contexte',
  'besoin',
  'contraintes',
  'methode',
  'choix',
  'resultats',
  'enseignements',
] as const
export type CaseSection = (typeof CASE_SECTIONS)[number]

export const caseSections = ({ body }: Project): CaseSection[] =>
  CASE_SECTIONS.filter(
    (key) =>
      // Mode édition : toutes les sections, pour que les vides se remplissent sur la page
      editState.active ||
      (key === 'resultats' ? body.resultats.length > 0 || !!body.conclusion : body[key].length > 0),
  )
