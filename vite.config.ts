import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Amplify sets both variables for the build and for `amplifygen3 local run`.
// The publishable key only grants the `anon` role, so it is safe in the browser.
export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ''),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? ''),
  },
})
