import { defineConfig } from 'tsdown';

// Configuração do build
export default defineConfig({
  // Arquivo de entrada da lib
  entry: ['src/index.ts'],
  // Gera ES modules e CommonJS
  format: ['esm', 'cjs'],
  // Gera os arquivos de tipos (.d.mts e .d.cts)
  dts: true,
  // Limpa a pasta dist antes de cada build
  clean: true,
  // Ambiente mínimo suportado
  target: 'es2022',
  // Pasta de saída
  outDir: 'dist',
});
