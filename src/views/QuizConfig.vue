<template>
  <div id="quiz-config" class="bg-[#071421] p-4 rounded-xl text-sky-100">
    <div class="mb-4">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="min-w-0 flex-1 truncate text-2xl font-black sm:text-3xl">{{ title }}</h2>
        <button
          type="button"
          v-tooltip="'Timed study → recall. Next screen: pool size & speed.'"
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800/70 text-base leading-none text-slate-200 hover:bg-slate-700"
          aria-label="What is competition mode?"
        >❓</button>
        <button
          type="button"
          v-tooltip="'Competition setup — pool size & speed (then 🏆 or C)'"
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/45 bg-amber-950/40 text-base hover:bg-amber-900/50"
          aria-label="Competition setup"
          @click="$emit('open-competition-setup')"
        >🏆</button>
        <button
          type="button"
          v-tooltip="'Return to Home (B or H)'"
          class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-cyan-500/50 bg-cyan-950/50 text-lg hover:bg-cyan-900/40"
          aria-label="Back"
          @click="$emit('back')"
        >⬅️</button>
      </div>
      <p v-if="showAtlasHint" class="mt-2 text-sm text-slate-400 max-w-2xl">
        This deck lines up with the LearningSystem atlas. Open the <strong class="text-cyan-200/90">Stack library</strong> from the sidebar for canonical markdown, or press <kbd class="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-200">G</kbd> then <kbd class="rounded border border-slate-600 bg-slate-800 px-1 py-0.5 font-mono text-[10px] text-slate-200">L</kbd> from here.
      </p>
    </div>

    <div class="grid grid-cols-2 gap-2 md:grid-cols-4 mb-6">
      <button
        v-for="(group, index) in groups"
        :key="group.label"
        v-tooltip="`Toggle ${group.label} (Space/Enter on focused group)`"
        @click="toggle(group.label)"
        class="px-4 py-3 rounded-xl font-bold border"
        :class="groupClass(group, index)"
      >
        {{ group.label }}
      </button>
    </div>

    <button v-tooltip="'Select or deselect all items (A)'" class="mb-4 w-full rounded-xl border border-slate-700 bg-slate-800 py-3 text-lg font-bold" type="button" @click="toggleAll">🔁 All</button>

    <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <button v-tooltip="'Start standard quiz mode (Q)'" class="rounded-xl py-4 text-xl font-black bg-gradient-to-r from-violet-600 to-cyan-400" @click="startQuiz">▶ Start Quiz</button>
      <button v-tooltip="'Start timed speed drill mode (W)'" class="rounded-xl py-4 text-xl font-black bg-gradient-to-r from-amber-500 to-rose-500" @click="startDrill">⚡ Speed Drill</button>
      <button
        v-tooltip="'Whole deck, 50 questions, 3 s each, look-alike options, no pictures. 90% passes automaticity L7.'"
        class="rounded-xl py-3 text-lg font-black bg-gradient-to-r from-rose-700 to-slate-700 md:col-span-2"
        @click="$emit('start-pressure')"
      >🎯 Pressure run <span class="block text-xs font-semibold opacity-80">50 questions · 3 s each · look-alike options · no pictures</span></button>
    </div>

    <div class="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-emerald-500/35 bg-emerald-950/20 px-2.5 py-2 text-xs text-slate-300">
      <span class="shrink-0 text-sm" title="Weak / due pool" aria-hidden="true">🩹</span>
      <span class="tabular-nums" v-tooltip="'Due now'">⏰ {{ recovery.dueCount }}</span>
      <span class="text-slate-600">·</span>
      <span class="tabular-nums" v-tooltip="'High risk'">⚠️ {{ recovery.highRiskCount }}</span>
      <span class="text-slate-600">·</span>
      <span class="tabular-nums" v-tooltip="'Low accuracy'">📉 {{ recovery.lowAccCount }}</span>
      <span class="text-slate-600">·</span>
      <span class="min-w-0 truncate text-slate-500" v-tooltip="'Keys in suggested pool'">🔑 {{ recovery.keys.length }}</span>
      <button
        type="button"
        v-tooltip="'Select suggested weak groups (S)'"
        class="flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-emerald-400/45 bg-emerald-900/35 px-2 text-sm hover:bg-emerald-900/55"
        aria-label="Select suggested groups"
        @click="applyRecoverySelection"
      >✨</button>
      <button
        type="button"
        v-tooltip="'Start quiz with weak-item subset (R)'"
        class="flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-emerald-500/40 bg-gradient-to-r from-emerald-700/80 to-cyan-600/70 px-2.5 text-base font-bold text-white hover:opacity-95"
        aria-label="Start recovery quiz"
        @click="startRecoveryQuiz"
      >▶️</button>
      <button
        type="button"
        v-tooltip="'Start drill with weak-item subset (T)'"
        class="flex h-8 min-w-[2rem] items-center justify-center rounded-md border border-amber-500/45 bg-gradient-to-r from-amber-600/85 to-rose-600/75 px-2.5 text-base font-bold text-white hover:opacity-95"
        aria-label="Recovery drill"
        @click="startRecoveryDrill"
      >⚡</button>
    </div>
  </div>
</template>

<script>
import { loadDeckData } from '../core/deck-loader'
import { getChunkGroups } from '../core/chunk-groups'
import { getDeckReviewState, isItemDue } from '../core/spaced-repetition'
import { getDeckStatsMap } from '../core/analytics'
import { DECKS } from '../data/decks'

export default {
  name: 'QuizConfigView',
  emits: ['back', 'start', 'start-drill', 'start-pressure', 'open-competition-setup'],
  props: {
    deck: { type: String, required: true },
    autoRecovery: { type: Boolean, default: false }
  },
  data() {
    return {
      groups: [],
      selected: new Set(),
      cursorIndex: 0,
      recovery: {
        keys: [],
        dueCount: 0,
        highRiskCount: 0,
        lowAccCount: 0,
      },
    }
  },
  computed: {
    deckMeta() {
      return DECKS.find((d) => d.deck === this.deck)
    },
    title() {
      return this.deckMeta?.name || (this.deck || '').toUpperCase()
    },
    showAtlasHint() {
      return ['stackfund', 'cast', 'castrev'].includes(this.deck)
    },
  },
  methods: {
    groupClass(group, index) {
      const active = this.selected.has(group.label)
      const focused = index === this.cursorIndex
      if (active && focused) return 'bg-violet-600/45 border-cyan-300 text-white shadow-[0_0_0_2px_rgba(34,211,238,0.55)]'
      if (active) return 'bg-violet-700/40 border-violet-500 text-white'
      if (focused) return 'bg-slate-900/60 border-cyan-400 text-cyan-100 shadow-[0_0_0_2px_rgba(34,211,238,0.45)]'
      return 'bg-slate-900/40 border-slate-700 text-slate-300'
    },
    toggle(label) {
      if (this.selected.has(label)) this.selected.delete(label)
      else this.selected.add(label)
      this.selected = new Set(this.selected)
    },
    toggleFocusedGroup() {
      const focused = this.groups[this.cursorIndex]
      if (!focused) return
      this.toggle(focused.label)
    },
    moveCursor(delta = 0) {
      const total = this.groups.length
      if (!total) return
      const next = (this.cursorIndex + Number(delta || 0) + total) % total
      this.cursorIndex = next
    },
    moveCursorToStart() {
      this.cursorIndex = 0
    },
    moveCursorToEnd() {
      this.cursorIndex = Math.max(0, this.groups.length - 1)
    },
    toggleAll() {
      if (this.selected.size === this.groups.length) {
        this.selected = new Set()
      } else {
        this.selected = new Set(this.groups.map((g) => g.label))
      }
    },
    startQuiz() {
      const chosen = this.groups.filter((g) => this.selected.has(g.label))
      const keys = chosen.flatMap((g) => g.keys)
      if (keys.length < 6) {
        alert('Select at least 6 items to quiz.')
        return
      }
      this.$emit('start', keys)
    },
    startDrill() {
      const chosen = this.groups.filter((g) => this.selected.has(g.label))
      const keys = chosen.flatMap((g) => g.keys)
      if (keys.length < 6) {
        alert('Select at least 6 items to drill.')
        return
      }
      this.$emit('start-drill', keys)
    },
    applyRecoverySelection() {
      const keySet = new Set(this.recovery.keys.map((k) => String(k)))
      const recoveredLabels = this.groups
        .filter((g) => g.keys.some((k) => keySet.has(String(k))))
        .map((g) => g.label)
      this.selected = new Set(recoveredLabels)
    },
    startRecoveryQuiz() {
      const keys = this.recovery.keys
      if (keys.length < 6) {
        alert('Need at least 6 weak items for recovery mode.')
        return
      }
      this.$emit('start', keys)
    },
    startRecoveryDrill() {
      const keys = this.recovery.keys
      if (keys.length < 6) {
        alert('Need at least 6 weak items for recovery mode.')
        return
      }
      this.$emit('start-drill', keys)
    },
    buildRecoverySuggestion(data) {
      const entries = Object.entries(data || {}).map(([key, value]) => ({
        key: String(key),
        value: String(value || '').trim(),
      })).filter((row) => row.value)

      const deckState = getDeckReviewState(this.deck)
      const deckStats = getDeckStatsMap(this.deck)
      const now = Date.now()

      const dueCount = entries.filter((row) => isItemDue(deckState[row.key] || {}, now)).length
      const scored = entries.map((row, index) => {
        const item = deckState[row.key] || {}
        const stats = deckStats[row.key] || {}
        const attempts = Number(stats.attempts || 0)
        const correct = Number(stats.correct || 0)
        const acc = attempts > 0 ? (correct / attempts) : 0.5
        const due = isItemDue(item, now) ? 1 : 0
        const overdueMs = Math.max(0, now - Number(item.nextDueAt || now))
        const overdueDays = overdueMs / (24 * 60 * 60 * 1000)
        const lapses = Number(item.lapses || 0)
        const risk = attempts > 0 && acc < 0.7 ? 1 : 0
        const urgency = (due * 2.2) + (overdueDays * 0.85) + ((1 - acc) * 1.6) + (lapses * 0.16)
        return { key: row.key, urgency, risk, lowAcc: attempts > 0 && acc < 0.75 ? 1 : 0, index }
      })

      scored.sort((a, b) => b.urgency - a.urgency || a.index - b.index)
      const limit = Math.max(16, Math.min(60, Math.ceil(entries.length * 0.5)))
      const keys = scored.slice(0, limit).map((row) => row.key)

      this.recovery = {
        keys,
        dueCount,
        highRiskCount: scored.filter((row) => row.risk).length,
        lowAccCount: scored.filter((row) => row.lowAcc).length,
      }
    },
    async setup() {
      const data = await loadDeckData(this.deck)
      this.groups = getChunkGroups(this.deck, data).filter((g) => g.keys.length > 0)
      this.selected = new Set(this.groups.map((g) => g.label))
      this.cursorIndex = 0
      this.buildRecoverySuggestion(data)
      if (this.autoRecovery) this.applyRecoverySelection()
    }
  },
  watch: {
    deck: {
      immediate: true,
      handler() {
        this.setup().catch((e) => {
          console.error(e)
          this.groups = []
          this.selected = new Set()
        })
      }
    },
    autoRecovery() {
      if (this.autoRecovery) this.applyRecoverySelection()
    }
  }
}
</script>
