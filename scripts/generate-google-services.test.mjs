import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  buildGoogleServicesConfig,
  generateGoogleServicesFile,
} from './generate-google-services.mjs';

test('buildGoogleServicesConfig maps firebase-applet-config and capacitor.config accurately', () => {
  const result = buildGoogleServicesConfig(
    {
      projectId: 'sample-project-id',
      appId: '1:123456789012:web:abcdef1234567890',
      apiKey: 'sample-api-key',
      storageBucket: 'sample-project-id.firebasestorage.app',
      messagingSenderId: '123456789012',
      oAuthClientId: '123456789012-sample.apps.googleusercontent.com',
    },
    {
      appId: 'com.example.testapp',
    }
  );

  assert.deepEqual(result, {
    project_info: {
      project_number: '123456789012',
      project_id: 'sample-project-id',
      storage_bucket: 'sample-project-id.firebasestorage.app',
    },
    client: [
      {
        client_info: {
          mobilesdk_app_id: '1:123456789012:android:abcdef1234567890',
          android_client_info: {
            package_name: 'com.example.testapp',
          },
        },
        oauth_client: [
          {
            client_id: '123456789012-sample.apps.googleusercontent.com',
            client_type: 3,
          },
        ],
        api_key: [
          {
            current_key: 'sample-api-key',
          },
        ],
        services: {
          appinvite_service: {
            other_platform_oauth_client: [
              {
                client_id: '123456789012-sample.apps.googleusercontent.com',
                client_type: 3,
              },
            ],
          },
        },
      },
    ],
    configuration_version: '1',
  });
});

test('buildGoogleServicesConfig throws when required fields are missing without fallback', () => {
  assert.throws(
    () =>
      buildGoogleServicesConfig(
        {
          projectId: '',
          appId: '1:123456789012:web:abcdef1234567890',
          apiKey: 'sample-api-key',
          storageBucket: 'sample-project-id.firebasestorage.app',
          messagingSenderId: '123456789012',
        },
        { appId: 'com.example.testapp' }
      ),
    /Missing or invalid required field: firebase-applet-config\.json -> projectId/
  );

  assert.throws(
    () =>
      buildGoogleServicesConfig(
        {
          projectId: 'sample-project-id',
          appId: 'invalid-app-id',
          apiKey: 'sample-api-key',
          storageBucket: 'sample-project-id.firebasestorage.app',
          messagingSenderId: '123456789012',
        },
        { appId: 'com.example.testapp' }
      ),
    /Invalid Firebase appId/
  );
});

test('generateGoogleServicesFile writes formatted google-services.json into temp directory', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-gen-test-'));
  try {
    fs.writeFileSync(
      path.join(tempDir, 'firebase-applet-config.json'),
      JSON.stringify({
        projectId: 'sample-project-id',
        appId: '1:123456789012:web:abcdef1234567890',
        apiKey: 'sample-api-key',
        storageBucket: 'sample-project-id.firebasestorage.app',
        messagingSenderId: '123456789012',
        oAuthClientId: '',
      })
    );
    fs.writeFileSync(
      path.join(tempDir, 'capacitor.config.json'),
      JSON.stringify({ appId: 'com.example.testapp' })
    );

    const { outputPath } = generateGoogleServicesFile({ rootDir: tempDir });
    const written = JSON.parse(fs.readFileSync(outputPath, 'utf8'));

    assert.equal(
      outputPath,
      path.join(tempDir, 'android', 'app', 'google-services.json')
    );
    assert.equal(written.client[0].client_info.android_client_info.package_name, 'com.example.testapp');
    assert.deepEqual(written.client[0].oauth_client, []);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
