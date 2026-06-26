/**
 * Vue Router configuration with lazy-loaded routes.
 * @module router
 */

import { createRouter, createWebHistory } from 'vue-router'
import { useSessionStore } from '@/shared/stores/sessionStore'
import { requiresSkillAssignment } from '@/shared/types'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'dashboard',
      component: () => import('@/features/session/views/DashboardView.vue'),
      meta: { title: 'Dashboard' },
    },
    {
      path: '/session/new',
      name: 'new-session',
      component: () => import('@/features/session/views/NewSessionView.vue'),
      meta: { title: 'New Session' },
    },
    {
      path: '/session/setup/import',
      name: 'import-participants',
      component: () => import('@/features/players/views/ImportParticipantsView.vue'),
      meta: { title: 'Import Participants', requiresDraft: true },
    },
    {
      path: '/session/setup/skills',
      name: 'assign-skills',
      component: () => import('@/features/players/views/AssignSkillLevelsView.vue'),
      meta: { title: 'Assign Skills', requiresDraft: true, requiresSkillStrategy: true },
    },
    {
      path: '/session',
      name: 'session',
      component: () => import('@/features/session/views/SessionView.vue'),
      meta: { title: 'Session' },
    },
    {
      path: '/players',
      name: 'players',
      component: () => import('@/features/players/views/PlayersView.vue'),
      meta: { title: 'Participants' },
    },
    {
      path: '/matches',
      name: 'matches',
      component: () => import('@/features/matchmaking/views/MatchesView.vue'),
      meta: { title: 'Matches' },
    },
    {
      path: '/scoreboard',
      name: 'scoreboard',
      component: () => import('@/features/scoreboard/views/ScoreboardView.vue'),
      meta: { title: 'Scoreboard' },
    },
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/features/settings/views/SettingsView.vue'),
      meta: { title: 'Settings' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to) => {
  const sessionStore = useSessionStore()

  if (to.meta.requiresDraft && !sessionStore.isDraft) {
    if (sessionStore.isActive) return '/session'
    return '/session/new'
  }

  if (
    to.meta.requiresSkillStrategy &&
    sessionStore.session &&
    !requiresSkillAssignment(sessionStore.session.balancingStrategy)
  ) {
    return '/session/setup/import'
  }
})

router.afterEach((to) => {
  document.title = `${to.meta.title ?? 'Pickleball'} | Club Session Manager`
})

export default router
