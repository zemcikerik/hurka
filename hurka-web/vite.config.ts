import { hurkaLint } from 'hurka-skrinka/lint';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  lint: hurkaLint,
  fmt: {
    singleQuote: true,
    printWidth: 100,
    sortPackageJson: false,
    ignorePatterns: ['package-lock.json'],
  },
});
