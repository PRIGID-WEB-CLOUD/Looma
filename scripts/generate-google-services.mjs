import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function requireNonEmptyString(value, fieldName) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Missing or invalid required field: ${fieldName}`);
  }
  return value.trim();
}

function toAndroidMobileSdkAppId(appId) {
  const normalized = requireNonEmptyString(appId, 'firebase-applet-config.json -> appId');
  const androidAppId = normalized.includes(':web:')
    ? normalized.replace(':web:', ':android:')
    : normalized;

  if (!/^\d+:\d+:android:[a-zA-Z0-9]+$/.test(androidAppId)) {
    throw new Error(
      `Invalid Firebase appId "${normalized}": expected format "1:<project_number>:web|android:<id>"`
    );
  }

  return androidAppId;
}

export function buildGoogleServicesConfig(firebaseConfig, capacitorConfig) {
  if (!firebaseConfig || typeof firebaseConfig !== 'object') {
    throw new Error('firebase-applet-config.json must be a JSON object');
  }
  if (!capacitorConfig || typeof capacitorConfig !== 'object') {
    throw new Error('capacitor.config.json must be a JSON object');
  }

  const projectId = requireNonEmptyString(
    firebaseConfig.projectId,
    'firebase-applet-config.json -> projectId'
  );
  const projectNumber = requireNonEmptyString(
    String(firebaseConfig.messagingSenderId ?? ''),
    'firebase-applet-config.json -> messagingSenderId'
  );
  const storageBucket = requireNonEmptyString(
    firebaseConfig.storageBucket,
    'firebase-applet-config.json -> storageBucket'
  );
  const apiKey = requireNonEmptyString(
    firebaseConfig.apiKey,
    'firebase-applet-config.json -> apiKey'
  );
  const mobilesdkAppId = toAndroidMobileSdkAppId(firebaseConfig.appId);
  const packageName = requireNonEmptyString(
    capacitorConfig.appId,
    'capacitor.config.json -> appId'
  );

  const oauthClients =
    typeof firebaseConfig.oAuthClientId === 'string' &&
    firebaseConfig.oAuthClientId.trim().length > 0
      ? [
          {
            client_id: firebaseConfig.oAuthClientId.trim(),
            client_type: 3,
          },
        ]
      : [];

  return {
    project_info: {
      project_number: projectNumber,
      project_id: projectId,
      storage_bucket: storageBucket,
    },
    client: [
      {
        client_info: {
          mobilesdk_app_id: mobilesdkAppId,
          android_client_info: {
            package_name: packageName,
          },
        },
        oauth_client: oauthClients,
        api_key: [
          {
            current_key: apiKey,
          },
        ],
        services: {
          appinvite_service: {
            other_platform_oauth_client: oauthClients,
          },
        },
      },
    ],
    configuration_version: '1',
  };
}

export function generateGoogleServicesFile({
  rootDir = process.cwd(),
  outputPath = path.join(rootDir, 'android', 'app', 'google-services.json'),
} = {}) {
  const firebaseConfigPath = path.join(rootDir, 'firebase-applet-config.json');
  const capacitorConfigPath = path.join(rootDir, 'capacitor.config.json');

  if (!fs.existsSync(firebaseConfigPath)) {
    throw new Error(`Required file not found: ${firebaseConfigPath}`);
  }
  if (!fs.existsSync(capacitorConfigPath)) {
    throw new Error(`Required file not found: ${capacitorConfigPath}`);
  }

  const firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
  const capacitorConfig = JSON.parse(fs.readFileSync(capacitorConfigPath, 'utf8'));
  const googleServices = buildGoogleServicesConfig(firebaseConfig, capacitorConfig);

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(googleServices, null, 2)}\n`, 'utf8');

  return { outputPath, googleServices };
}

const currentFilePath = fileURLToPath(import.meta.url);
if (process.argv[1] && path.resolve(process.argv[1]) === currentFilePath) {
  const outArgIndex = process.argv.indexOf('--out');
  const outputPath =
    outArgIndex !== -1 && process.argv[outArgIndex + 1]
      ? path.resolve(process.argv[outArgIndex + 1])
      : undefined;

  const result = generateGoogleServicesFile(outputPath ? { outputPath } : undefined);
  console.log(`Generated ${result.outputPath}`);
}
