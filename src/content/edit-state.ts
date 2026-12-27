import { reactive } from 'vue'
import { LOCALES, type Locale } from '../router/pages'
import type { Project } from './types'

/* Mode édition de Dashility (architecture technique §4 bis) : dans le cadre du dashboard, les brouillons
   remplacent la copie du build. Hors de ce mode (visiteurs, pré-rendu), l'état reste vide et inactif : rien
   ne change pour le site publié. Rempli par edit.ts, lu par les chargeurs et par les zones. */
export const editState = reactive({
  active: false,
  projects: Object.fromEntries(LOCALES.map((l) => [l, null])) as Record<Locale, Project[] | null>,
})

/** Attributs d'une zone modifiable (`titre`, `contraintes.0.titre`), en mode édition seulement, et
    seulement pour un projet qui vient des brouillons (`id`) : un projet de la copie du build (accueil,
    aperçu par jeton) n'a pas d'entrée autour de ses zones, que le mode édition ne saurait pas modifier. */
export const field = (path: string, id: string | undefined) =>
  editState.active && id ? { 'data-dashility-field': path } : {}

/** Attributs du conteneur d'une entrée ; `page` : la page lui est consacrée (étude de cas, aperçu) */
export const entry = (id: string | undefined, page = false) =>
  editState.active && id
    ? { 'data-dashility-entry': id, ...(page && { 'data-dashility-page': id }) }
    : {}
