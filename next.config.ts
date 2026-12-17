import type { NextConfig } from 'next'
import { version } from './package.json'
const config: NextConfig = {
  output: 'export',
  devIndicators: false,
  env: {
    NEXT_PUBLIC_APP_VERSION: version,
    NEXT_PUBLIC_BUILD_REF: process.env.WORKERS_CI_COMMIT_SHA?.slice(0, 7) ?? '',
  },
}
export default config
