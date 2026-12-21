import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Vite-ს ნაგულისხმევ სიაში .m4a არ არის (mp3, wav, ogg, flac კი არის),
  // ამიტომ import-ისას ბინარულ ფაილს JavaScript-ად კითხულობდა და build ვარდებოდა.
  assetsInclude: ['**/*.m4a'],
  build: {
    // Vite-ის ნაგულისხმევი სიაა, მხოლოდ safari14-ის ნაცვლად safari12: iPad mini 2 და
    // iOS 12-ზე დარჩენილი სხვა მოწყობილობები უფრო ახალ Safari-ს ვერ იღებენ. ახალი
    // ჩანაწერები (მაგ. ??) ძველი ფორმით იწერება, ახალ ბრაუზერებში კი შედეგი იგივეა.
    target: ['es2020', 'edge88', 'firefox78', 'chrome87', 'safari12'],
  },
  server: {
    allowedHosts: process.env.VITE_ALLOWED_HOST
      ? [process.env.VITE_ALLOWED_HOST]
      : []
  }
})
