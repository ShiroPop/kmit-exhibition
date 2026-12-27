import react, { reactCompilerPreset } from '@vitejs/plugin-react'
import babel from '@rolldown/plugin-babel'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// GitHub Actions가 넣어 주는 '계정/레포 이름'에서 레포 이름만 쓴다. 내 컴퓨터에는 이 값이 없어서 기본 이름을 쓴다
const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? 'kmit-exhibition'

// https://vite.dev/config/
export default defineConfig({
  base: `/${repoName}/`,
  plugins: [
    react(),
    babel({ presets: [reactCompilerPreset()] }),
    tailwindcss()
  ],
})
