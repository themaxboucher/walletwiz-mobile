import type { NextConfig } from 'next';

const config: NextConfig = {
  // Workspace packages ship TypeScript source; Next compiles them.
  transpilePackages: ['@walletwiz/api', '@walletwiz/auth', '@walletwiz/db', '@walletwiz/validators'],
};

export default config;
