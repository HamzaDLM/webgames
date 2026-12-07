<script setup lang="ts">
import type { BombModule } from '#shared/types/bomb'
defineProps<{ panels: BombModule[]; blasting: boolean }>()
</script>

<template>
  <section class="detonation-scene" :class="{ blasting }" aria-label="Detonated bomb">
    <div v-if="blasting" class="blast-screen" aria-hidden="true" />
    <div class="wreckage" aria-hidden="true">
      <div v-if="blasting" class="blast-ring" />
      <div class="wreck-case">
        <div class="wreck-handle" />
        <div class="wreck-grid">
          <div class="wreck-panel wreck-clock"><span>DETONATOR</span><BombTimer value="00:00" /><span>× × ×</span></div>
          <div v-for="(panel, index) in panels" :key="panel.id" class="wreck-panel" :style="{ '--tilt': `${index % 2 ? 3 : -3}deg`, '--drop': `${index % 3 * 3}px` }"><small>{{ panel.id }}</small><BombModuleFace :panel="panel" /></div>
          <div v-for="n in Math.max(0, 8 - panels.length)" :key="`sealed-${n}`" class="wreck-panel sealed-panel" :style="{ '--tilt': `${n % 2 ? 3 : -3}deg` }"><i /><i /><i /></div>
        </div>
        <div class="scorch-mark" />
      </div>
      <div v-if="blasting" class="blast-sparks"><i v-for="n in 12" :key="n" :style="{ '--angle': `${n * 30}deg`, '--distance': `${100 + n % 3 * 35}px`, '--delay': `${n % 3 * 25}ms` }" /></div>
      <div class="blast-smoke"><i /><i /><i /></div>
    </div>
    <div v-if="!blasting" class="aftermath-content"><slot /></div>
    <p v-else class="sr-only" role="alert">Device detonated.</p>
  </section>
</template>

<style scoped>
.detonation-scene{position:relative;min-height:470px;padding-top:30px}
.wreckage{position:relative;max-width:620px;margin:0 auto;perspective:900px;pointer-events:none}
.wreck-case{position:relative;padding:14px;border:6px ridge #686058;border-radius:14px;background:linear-gradient(120deg,#5e5a51,#353631);box-shadow:0 12px 0 #161916,0 30px 60px #000b;transform:rotate(-1.5deg);filter:brightness(.5) saturate(.25)}
.wreck-handle{position:absolute;width:25%;height:24px;left:37%;top:-27px;border:8px solid #444740;border-bottom:0;border-radius:10px 10px 0 0;transform:skewX(-12deg)}
.wreck-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.wreck-panel{position:relative;min-width:0;height:125px;overflow:hidden;padding:7px;border:3px ridge #777968;background:linear-gradient(135deg,#999482,#565b50);transform:translateY(var(--drop,0px)) rotate(var(--tilt,0deg));box-shadow:2px 6px 5px #0008}
.wreck-panel small{font:9px monospace;color:#242b24}.wreck-panel :deep(.hardware-face){min-height:60px;height:85px;margin:0}.wreck-panel :deep(.hardware-face>svg){height:80px}.wreck-panel :deep(.face-keypad>span){height:20px;font-size:17px}.wreck-panel :deep(.panel-indicator){box-shadow:none;background:#151713}
.wreck-clock{display:flex;flex-direction:column;justify-content:center;gap:12px;background:#282c25;color:#5a362c;font:9px monospace;text-align:center}.wreck-clock :deep(.segment-clock){opacity:.13;filter:grayscale(1)}
.sealed-panel{display:flex;flex-direction:column;justify-content:center;gap:9px}.sealed-panel i{height:5px;background:#262b24;border-bottom:1px solid #787a66}
.scorch-mark{position:absolute;inset:0;background:radial-gradient(ellipse at 53% 48%,#080706ed 0, #100c08b3 17%,transparent 55%);border-radius:8px}
.blast-smoke{position:absolute;inset:-25% -8% 0;overflow:hidden;pointer-events:none;mask-image:linear-gradient(transparent,#000 20%,#000 85%,transparent)}
.blast-smoke i{position:absolute;bottom:0;left:5%;width:75%;height:70%;border-radius:50%;background:radial-gradient(ellipse,#88877b4d, #4a46405c 30%,transparent 68%);animation:smoke-drift 9s ease-in-out infinite alternate}
.blast-smoke i:nth-child(2){left:30%;bottom:15%;animation-delay:-4s;animation-duration:12s}.blast-smoke i:nth-child(3){left:-10%;bottom:35%;animation-delay:-7s;opacity:.7}
.aftermath-content{position:relative;z-index:2;margin:-115px auto 0;padding-top:100px;background:linear-gradient(transparent,#140c0ce6 90px,#140c0cf5);text-align:center;animation:aftermath-reveal 600ms ease-out both;border-radius:0 0 12px 12px}
.blast-screen{position:fixed;inset:0;z-index:50;pointer-events:none;background:#fff2cd;opacity:0;animation:detonation-flash 1.1s ease-out both}
.blast-ring{position:absolute;z-index:4;left:50%;top:45%;width:120px;height:120px;margin:-60px;border:8px solid #ffc783;border-radius:50%;box-shadow:0 0 35px #ff5b1d,inset 0 0 24px #fff3ae;animation:blast-wave 850ms ease-out both}
.blast-sparks{position:absolute;inset:0;overflow:visible}.blast-sparks i{position:absolute;left:50%;top:45%;width:4px;height:14px;background:#ffbc5d;box-shadow:0 0 12px #ff5020;opacity:0;animation:ember-burst 800ms var(--delay) ease-out both}
.blasting .wreck-case{animation:case-detonation 1.2s ease-out both}.blasting .wreck-panel{animation:panel-break 900ms ease-out both}.blasting .blast-smoke{animation:smoke-arrival 1.8s ease-out both}
@keyframes detonation-flash{0%{opacity:0}7%{opacity:.92;background:#fff2cd}20%{opacity:.65;background:#ff701e}45%{opacity:.94;background:#090303}100%{opacity:0;background:#090303}}
@keyframes blast-wave{0%{transform:scale(.3);opacity:0}12%{opacity:.85}100%{transform:scale(7);opacity:0}}
@keyframes case-detonation{0%{transform:rotate(0);filter:brightness(1) saturate(1)}8%{transform:translate(-12px,4px) rotate(-2deg);filter:brightness(2)}20%{transform:translate(10px,-5px) rotate(2deg)}35%{transform:translate(-7px,3px) rotate(-1deg);filter:brightness(.2)}55%{transform:translate(4px,0) rotate(1deg)}100%{transform:rotate(-1.5deg);filter:brightness(.5) saturate(.25)}}
@keyframes panel-break{0%{transform:none}30%{transform:translateY(calc(var(--drop,0px) + 8px)) rotate(calc(var(--tilt,0deg) * 2))}100%{transform:translateY(var(--drop,0px)) rotate(var(--tilt,0deg))}}
@keyframes ember-burst{0%{transform:rotate(var(--angle)) translateY(0);opacity:0}15%{opacity:1}100%{transform:rotate(var(--angle)) translateY(calc(-1 * var(--distance))) rotate(90deg);opacity:0}}
@keyframes smoke-arrival{0%,20%{opacity:0}100%{opacity:1}}
@keyframes smoke-drift{from{transform:translate(-4%,12%) scale(.9);opacity:.5}to{transform:translate(8%,-16%) scale(1.2);opacity:.85}}
@keyframes aftermath-reveal{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media(max-width:540px){.detonation-scene{min-height:420px;padding-top:22px}.wreck-case{padding:9px;border-width:4px}.wreck-panel{height:100px;padding:4px}.wreck-panel :deep(.hardware-face){height:70px}.wreck-panel :deep(.hardware-face>svg){height:65px}.wreck-panel :deep(.face-keypad){gap:3px}.wreck-panel :deep(.face-keypad>span){height:16px;font-size:13px}.wreck-clock{gap:7px}.aftermath-content{margin-top:-70px;padding-top:65px}}
@media(orientation:landscape) and (max-height:540px){
  .detonation-scene{display:grid;grid-template-columns:1.1fr 1fr;align-items:center;gap:24px;padding-top:20px;min-height:0}
  .wreckage{width:100%}.wreck-case{padding:9px;border-width:4px}.wreck-panel{height:70px;padding:3px}.wreck-panel :deep(.hardware-face){height:48px;min-height:40px}.wreck-panel :deep(.hardware-face>svg){height:45px}.wreck-panel :deep(.face-keypad>span){height:12px;font-size:10px}.wreck-clock{gap:4px}
  .aftermath-content{margin:0;padding:16px 0;background:#140c0cd9;border-radius:10px}
  .aftermath-content :deep(.detonation-result){padding:0 12px}.aftermath-content :deep(.detonation-result h2){font-size:clamp(26px,4.4vw,40px);letter-spacing:.06em}.aftermath-content :deep(.result-actions){margin-top:16px}
}
@media(prefers-reduced-motion:reduce){.blast-screen,.blast-ring,.blast-sparks{display:none}.blasting .wreck-case,.blasting .wreck-panel,.blasting .blast-smoke,.blast-smoke i,.aftermath-content{animation:none}.blast-smoke i{opacity:.5}}
</style>
