import korean from '~/locales/ko.json'

export function useAppLanguage() {
  // A cookie keeps server rendering and the installed app in the same language.
  const preference = useCookie<string>('duiseo-language', { default: () => 'en', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax', path: '/' })
  const language = computed<'en' | 'ko'>({
    get: () => preference.value === 'ko' ? 'ko' : 'en',
    set: value => { preference.value = value },
  })
  function t(text: string, values: Record<string, string | number> = {}) {
    const translated = language.value === 'ko' ? (korean as Record<string, string>)[text] ?? text : text
    return translated.replace(/\{(\w+)\}/g, (match, key: string) => String(values[key] ?? match))
  }
  return { language, t }
}
