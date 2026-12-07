export default defineNuxtRouteMiddleware(async (to) => {
  const { loggedIn, session } = useUserSession()
  const valid = loggedIn.value && (session.value?.expiresAt ?? 0) > Date.now()
  if (!valid && to.path !== '/login') return navigateTo('/login')
  if (valid && to.path === '/login' && !to.query.reason) return navigateTo('/')
})
