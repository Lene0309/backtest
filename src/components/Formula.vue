<template>
  <div ref="container" class="formula-container"></div>
</template>

<script>
import { ref, onMounted, watch } from 'vue'

export default {
  name: 'LatexFormula',
  props: {
    latex: { type: String, required: true },
    display: { type: Boolean, default: true }
  },
  setup(props) {
    const container = ref(null)

    const ensureKatexLoaded = () => {
      if (typeof window === 'undefined') return Promise.resolve()
      const existing = window.katex
      if (existing) return Promise.resolve()

      return new Promise((resolve) => {
        // inject css once
        if (!document.getElementById('katex-css')) {
          const link = document.createElement('link')
          link.id = 'katex-css'
          link.rel = 'stylesheet'
          link.href = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css'
          document.head.appendChild(link)
        }
        // inject script once
        if (!document.getElementById('katex-js')) {
          const script = document.createElement('script')
          script.id = 'katex-js'
          script.src = 'https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.js'
          script.onload = () => resolve()
          document.head.appendChild(script)
        } else {
          resolve()
        }
      })
    }

    const render = async () => {
      if (!container.value || typeof window === 'undefined') return
      await ensureKatexLoaded()
      try {
        window.katex.render(props.latex || '', container.value, {
          throwOnError: false,
          displayMode: props.display,
        })
      } catch (e) {
        container.value.textContent = props.latex || ''
      }
    }

    onMounted(render)
    watch(() => props.latex, render)
    watch(() => props.display, render)

    return { container }
  }
}
</script>

<style scoped>
.formula-container {
  overflow-x: auto;
}
</style>


