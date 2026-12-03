import { defineConfig } from 'vitest/config';

// Configuração dos testes
export default defineConfig({
  test: {
    // Os testes importam describe/test/expect explicitamente
    globals: false,
    // A lib não usa DOM, então roda no Node
    environment: 'node',
    // Onde ficam os arquivos de teste
    include: ['test/**/*.test.ts'],
    // Cobertura com o provedor nativo do V8
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
    },
  },
});
