import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRoute, useRouter } from 'vue-router'
import { editState } from '../content/edit-state'
import { projects } from '../content/projects'
import type { ProjectSummary } from '../content/types'
import { routeName, type Locale, type PageName } from '../router/routes'

/** Langue courante et liens vers les pages, dans cette langue ou une autre (architecture technique §3).
    La langue est réglée par le routeur avant chaque page ; elle n'est donc jamais autre chose qu'une `Locale`. */
export function useLocale() {
  const route = useRoute()
  const router = useRouter()
  const { locale: i18nLocale } = useI18n()
  const locale = computed(() => i18nLocale.value as Locale)

  /** Lien vers une page du site, dans la langue courante */
  const to = (page: PageName, params?: Record<string, string>) => ({
    name: routeName(page, locale.value),
    params,
  })

  /** Lien vers l'étude de cas d'un projet, à son adresse en ligne. En mode édition (§4 bis), un brouillon
      jamais publié n'a pas de page pré-rendue : il s'ouvre sur l'aperçu, par l'id de son entrée. */
  const toProject = (project: ProjectSummary) =>
    editState.active && project.id && !project.publishedSlug
      ? { name: routeName('apercu', locale.value), query: { 'dashility-entry': project.id } }
      : to('etude-de-cas', { slug: project.publishedSlug ?? project.slug })

  /** Adresse de la page courante dans une langue, ou `undefined` si elle n'y a pas d'équivalent (adresse
      inconnue, projet sans version dans cette langue) */
  const alternate = (l: Locale) => {
    const page = route.meta.alternates ? route.meta.page : undefined
    if (!page) return undefined
    if (
      page === 'etude-de-cas' &&
      !projects(l).some((p) => (p.publishedSlug ?? p.slug) === route.params.slug)
    )
      return undefined
    // L'aperçu garde son jeton (?dashility-preview=…) d'une langue à l'autre
    const query = page === 'apercu' ? route.query : undefined
    return router.resolve({ name: routeName(page, l), params: route.params, query }).href
  }

  return { locale, to, toProject, alternate }
}
