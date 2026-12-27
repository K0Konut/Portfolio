import type { Router } from 'vue-router'
import { LOCALES, type Locale } from '../router/pages'
import { routeName } from '../router/routes'
import { editState } from './edit-state'
import { parseProjects } from './projects'
import { SITE } from './site'

/* Démarrage du mode édition (architecture technique §4 bis), appelé par main.ts dans le navigateur quand
   isEditMode() est vrai. Le paquet d'édition n'est chargé qu'ici : un visiteur ne le télécharge jamais. */
export async function startEditMode(router: Router) {
  const { startEdit } = await import('@dashility/client/edit')
  const session = await startEdit({
    dashboard: SITE.dashboard,
    // La bascule FR / EN de Dashility : la même page dans l'autre langue, si elle y existe
    onLocale: (locale) => {
      const route = router.currentRoute.value
      const page = route.meta.page
      if (page && route.meta.alternates && route.meta.locale !== locale) {
        void router.push({
          name: routeName(page, locale),
          params: route.params,
          query: route.query,
        })
      }
    },
  })
  if (!session) return
  // Une relecture plus ancienne (enregistrements rapprochés) ne remplace pas la dernière
  const latest = Object.fromEntries(LOCALES.map((l) => [l, 0])) as Record<Locale, number>
  const load = async (locale: Locale) => {
    const request = ++latest[locale]
    const list = await session.content<unknown[]>('projets', locale)
    if (request === latest[locale]) {
      editState.projects[locale] = parseProjects(list, 'brouillons', { lenient: true })
    }
  }
  const loadAll = () =>
    Promise.all(LOCALES.map(load)).catch((err: unknown) =>
      // Lecture refusée (édition visuelle désactivée, session expirée) : la page reste telle quelle
      console.warn('Dashility : brouillons illisibles', err),
    )
  await loadAll()
  // Sans brouillons lus, le mode reste inactif : la page garde la copie du build, sans zones
  if (LOCALES.some((l) => editState.projects[l])) editState.active = true
  session.onChange(() => void loadAll())
}
