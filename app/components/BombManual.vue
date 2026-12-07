<script setup lang="ts">
import { useAppLanguage } from '~/composables/useAppLanguage'
const { language: appLanguage, t } = useAppLanguage()
const language = ref<'en' | 'ko'>(appLanguage.value)
watch(appLanguage, value => { language.value = value })
const korean = computed(() => language.value === 'ko')
const manualUrl = computed(() => `/manuals/defusal-field-manual${korean.value ? '-ko' : ''}.pdf`)
</script>

<template>
  <section class="manual-dossier" aria-label="Expert field manual PDF">
    <div class="dossier-cover" aria-hidden="true">
      <span class="dossier-agency">{{ korean ? '기술수사국 / 현장작전실' : 'Bureau of Technical Investigation' }}</span>
      <span class="dossier-seal">BTI<small>FIELD OPERATIONS</small></span>
      <span class="dossier-title">DEFUSAL<br>PROTOCOL</span>
      <span class="dossier-subtitle">{{ korean ? '현장 기술 지침서 / 한국어판' : 'Technical field manual' }}</span>
      <span class="dossier-stamp">CONTROLLED COPY</span>
      <span class="dossier-code">DP-10.1{{ korean ? '-KO' : '' }} · FINAL PROTOCOL</span>
    </div>
    <div class="dossier-access">
      <label class="dossier-language">{{ t('Manual language') }}
        <select v-model="language" :aria-label="t('Manual language')"><option value="en" lang="en">English</option><option value="ko" lang="ko">한국어</option></select>
      </label>
      <p class="dossier-meta">CASE FILE DP-10.1{{ korean ? '-KO' : '' }} · 7 PAGES</p>
      <h3>{{ korean ? '기술 담당자용 관리본' : 'The expert’s copy' }}</h3>
      <p>{{ korean ? '절차, 현장 지침 및 식별 도판. 동료가 장치를 조작하는 동안 본 문서를 열어 두십시오.' : 'Procedures, field directives and identification exhibits. Keep this file open while your partner operates the device.' }}</p>
      <a class="dossier-open" :href="manualUrl" target="_blank" rel="noopener">{{ korean ? '지침서 열기' : 'Open manual' }} <span>PDF ↗</span></a>
      <a class="dossier-download" :href="manualUrl" :download="`Defusal-Protocol-DP-10.1${korean ? '-KO' : ''}.pdf`">{{ korean ? '사본 다운로드' : 'Download a copy' }} ↓</a>
      <p class="dossier-footnote">{{ korean ? '새 탭에서 열립니다. 폭탄의 시간은 계속 흐릅니다.' : 'Opens in a separate tab. The bomb clock keeps running.' }}</p>
    </div>
  </section>
</template>

<style scoped>
.manual-dossier{display:grid;grid-template-columns:minmax(0,.85fr) minmax(0,1fr);align-items:center;gap:clamp(20px,4vw,44px);color:#293039;padding:clamp(18px,3vw,32px);background:#eee9dd;border:1px solid #b5ae9e;border-radius:4px}
.dossier-cover{display:flex;flex-direction:column;align-items:center;gap:16px;max-width:280px;width:100%;margin:auto;background:#f7f3e8;border:1px solid #d5ccba;box-shadow:3px 4px 0 #ddd6c9,7px 10px 24px #26211930;padding:24px 12px 19px;text-align:center;transform:rotate(-2deg)}
.dossier-agency{font:700 8px/1.5 monospace;text-transform:uppercase;letter-spacing:1.2px}
.dossier-seal{width:74px;height:74px;border:4px double #263445;border-radius:50%;display:flex;flex-direction:column;justify-content:center;font:700 24px Georgia,serif;outline:1px solid #263445;outline-offset:3px;margin:6px}
.dossier-seal small{font:5px monospace;letter-spacing:.5px;margin-top:3px}
.dossier-title{font:700 clamp(23px,3vw,32px)/1.02 Georgia,serif;letter-spacing:1px}
.dossier-subtitle{font:11px Georgia,serif}
.dossier-stamp{color:#8b302b;border:2px solid currentColor;padding:5px 8px;transform:rotate(-8deg);font:700 12px monospace;letter-spacing:1px;margin:10px 0}
.dossier-code{font:8px monospace;letter-spacing:.8px;border-top:1px solid #aaa08c;padding-top:12px;width:100%}
.dossier-language{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:20px;font:11px/1.5 sans-serif}.dossier-language select{min-height:44px;background:#faf7ed;color:#243342;border:1px solid #b5ae9e;padding:8px 12px;border-radius:2px;font:14px sans-serif}.dossier-language select:focus-visible{outline:3px solid #9c3d2c;outline-offset:3px}
.dossier-meta{font:9px/1.6 monospace;letter-spacing:1.2px;color:#7a342e}
.dossier-access h3{font:700 27px/1.2 Georgia,serif;margin:12px 0}
.dossier-access>p:not(.dossier-meta){font:14px/1.65 Georgia,serif;color:#57564f}
.dossier-open{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;margin-top:22px;padding:12px 16px;background:#243342;color:#faf7ed;border:1px solid #182735;font:700 14px/1.3 sans-serif;text-decoration:none}
.dossier-open span{font:10px monospace;white-space:nowrap;letter-spacing:1px}
.dossier-open:hover{background:#374a5b}
.dossier-download{display:inline-flex;align-items:center;min-height:44px;font:12px sans-serif;text-decoration:underline;text-underline-offset:3px}
.dossier-access .dossier-footnote{font:11px/1.5 sans-serif!important;margin-top:8px}
.dossier-open:focus-visible,.dossier-download:focus-visible{outline:3px solid #9c3d2c;outline-offset:4px}
@media(max-width:540px){.manual-dossier{grid-template-columns:1fr;gap:24px}.dossier-cover{max-width:210px;padding:20px 10px 14px;gap:10px}.dossier-seal{width:60px;height:60px;font-size:21px}.dossier-title{font-size:26px}.dossier-access h3{font-size:25px}}
@media(prefers-reduced-motion:reduce){.dossier-cover{transform:none}}
</style>
