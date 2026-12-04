import tseslint from 'typescript-eslint'
export default tseslint.config({ignores:['**/node_modules/**','**/.next/**','**/dist/**','.local/**','**/next-env.d.ts']},{files:['apps/**/*.ts','apps/**/*.tsx'],languageOptions:{parser:tseslint.parser},rules:{'no-debugger':'error','no-duplicate-imports':'error','no-unreachable':'error'}})
