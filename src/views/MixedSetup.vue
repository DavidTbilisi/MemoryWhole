<template>
  <div class="rounded-2xl border border-slate-700/70 bg-gradient-to-b from-[#0b1b2b] to-[#071421] p-4 text-sky-100 md:p-6">
    <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 class="text-2xl font-black tracking-tight">🔀 Mixed deck</h2>
        <p class="mt-1 max-w-2xl text-sm text-slate-400">
          Every question comes from a different deck than the one before, so you switch systems on each answer.
          Score 90% on 10+ of one deck's questions and that deck passes automaticity L6 (acts correctly under variation).
        </p>
      </div>
      <button class="rounded-xl border border-cyan-400/70 bg-cyan-500/20 px-4 py-2 text-sm font-bold text-cyan-100 hover:bg-cyan-500/30 min-h-[44px]" @click="$emit('back')">⬅ Back</button>
    </div>

    <div class="mb-3 flex flex-wrap gap-2 text-sm">
      <button class="rounded-lg border border-slate-600 px-3 py-1.5 hover:bg-slate-800 min-h-[40px]" @click="selectReady">Select L5 decks</button>
      <button class="rounded-lg border border-slate-600 px-3 py-1.5 hover:bg-slate-800 min-h-[40px]" @click="selected = []">Clear</button>
    </div>

    <fieldset class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <legend class="sr-only">Decks to mix</legend>
      <label
        v-for="d in decks"
        :key="d.deck"
        class="flex cursor-pointer items-center gap-3 rounded-lg border p-3 min-h-[48px]"
        :class="selected.includes(d.deck) ? 'border-cyan-400/80 bg-cyan-900/20' : 'border-slate-700/70 bg-slate-900/30'"
      >
        <input v-model="selected" type="checkbox" :value="d.deck" class="h-4 w-4 accent-cyan-400" />
        <span class="text-lg" aria-hidden="true">{{ d.icon }}</span>
        <span class="min-w-0 flex-1">
          <span class="block truncate font-semibold">{{ d.name }}</span>
          <span class="block text-[11px] text-slate-400">{{ levelText(d.deck) }}</span>
        </span>
      </label>
    </fieldset>

    <button
      class="mt-4 w-full rounded-xl bg-gradient-to-r from-purple-600 to-cyan-400 py-3 font-bold text-white disabled:opacity-40 min-h-[48px]"
      :disabled="selected.length < 2"
      @click="$emit('start', selected)"
    >▶ Start mixed quiz ({{ selected.length }} decks{{ selected.length < 2 ? ' — pick at least 2' : '' }})</button>
  </div>
</template>

<script>
import { DECKS } from '../data/decks'
import { getDeckAutomaticity } from '../core/automaticity'

export default {
  name: 'MixedSetup',
  props: { initial: { type: Array, default: () => [] } },
  emits: ['back', 'start'],
  data() {
    const levels = Object.fromEntries(DECKS.map((d) => [d.deck, getDeckAutomaticity(d.deck)]))
    return { decks: DECKS, levels, selected: [...this.initial] }
  },
  methods: {
    levelText(deck) {
      const a = this.levels[deck]
      if (a.level === null) return 'No data yet'
      return a.level === 3 ? 'Below automaticity L4' : `Automaticity L${a.level} · ${a.label}`
    },
    selectReady() {
      this.selected = this.decks.filter((d) => (this.levels[d.deck].level || 0) >= 5).map((d) => d.deck)
    },
  },
}
</script>
