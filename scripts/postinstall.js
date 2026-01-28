#!/usr/bin/env node

// Set a default DATABASE_URL for build if not provided
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'file:./dev.db';
}

const { execSync } = require('child_process');

try {
  execSync('prisma generate', { stdio: 'inherit' });
} catch (error) {
  console.error('Prisma generate failed:', error.message);
  process.exit(1);
}
