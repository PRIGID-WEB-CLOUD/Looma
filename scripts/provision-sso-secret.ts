import 'dotenv/config';
import { ensureAutomatedSsoSecretProvisioned } from '../src/services/ssoSecretService.js';

async function main() {
  const args = process.argv.slice(2);
  const forceRotate = args.includes('--rotate') || args.includes('-r');
  const force = args.includes('--force') || args.includes('-f');

  console.log('[sso-provision] Starting automated internal SSO secret provisioning check...');

  try {
    const result = await ensureAutomatedSsoSecretProvisioned({
      forceRotate: forceRotate || force,
    });

    console.log(`[sso-provision] Status: ${result.status.toUpperCase()}`);
    console.log(`[sso-provision] Provisioned: ${result.provisioned ? 'YES' : 'NO'}`);
    console.log(`[sso-provision] Rotated: ${result.rotated ? 'YES' : 'NO'}`);
    console.log(`[sso-provision] Active key count: ${result.keyCount}`);
    if (result.cloudflareSynced !== undefined) {
      console.log(`[sso-provision] Cloudflare Workers Secrets synced: ${result.cloudflareSynced ? 'YES' : 'NO'}`);
    }
    console.log(`[sso-provision] ${result.message}`);

    if (result.status === 'failed') {
      console.error(`[sso-provision] Error: ${result.error || 'Unknown failure'}`);
      process.exit(1);
    }
  } catch (err) {
    console.error('[sso-provision] Unexpected error during SSO secret provisioning:', err instanceof Error ? err.message : err);
    process.exit(1);
  }
}

main();
