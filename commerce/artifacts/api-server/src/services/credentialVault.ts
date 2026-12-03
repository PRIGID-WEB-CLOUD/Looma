import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

const PREFIX = "enc:v1:";
const LEGACY_CHANNEL_PREFIX = "enc:";

let ephemeralDevKey: Buffer | null = null;

function encryptionKey(): Buffer {
  const secret =
    process.env.CREDENTIAL_ENCRYPTION_KEY ||
    process.env.SESSION_SECRET ||
    process.env.COMMERCE_INTERNAL_SSO_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "CREDENTIAL_ENCRYPTION_KEY (or SESSION_SECRET) must be configured in production."
      );
    }
    if (!ephemeralDevKey) {
      ephemeralDevKey = randomBytes(32);
    }
    return ephemeralDevKey;
  }

  return createHash("sha256").update(secret).digest();
}

export function getVaultEncryptionKey(): Buffer {
  return encryptionKey();
}

export function isEncryptedCredential(value: string): boolean {
  return value.startsWith(PREFIX);
}

export function encryptCredential(value: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return `${PREFIX}${iv.toString("base64url")}:${cipher.getAuthTag().toString("base64url")}:${ciphertext.toString("base64url")}`;
}

export function decryptCredential(value: string): string {
  if (isEncryptedCredential(value)) {
    const parts = value.split(":");
    if (parts.length !== 5) {
      throw new Error("Invalid encrypted credential format.");
    }
    const [, , ivText, tagText, ciphertextText] = parts;
    if (!ivText || !tagText || !ciphertextText) {
      throw new Error("Invalid encrypted credential.");
    }
    try {
      const decipher = createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivText, "base64url"));
      decipher.setAuthTag(Buffer.from(tagText, "base64url"));
      return Buffer.concat([
        decipher.update(Buffer.from(ciphertextText, "base64url")),
        decipher.final(),
      ]).toString("utf8");
    } catch {
      throw new Error("Unable to decrypt credential. Verify CREDENTIAL_ENCRYPTION_KEY.");
    }
  }

  // Controlled migration path for legacy enc:<iv_hex>:<tag_hex>:<ct_hex> rows (channels.ts)
  // Requires explicit LEGACY_CREDENTIAL_MIGRATION_KEY env var; never uses a hardcoded key.
  if (value.startsWith(LEGACY_CHANNEL_PREFIX)) {
    const parts = value.split(":");
    if (parts.length === 4 && parts[1] && parts[2] && parts[3]) {
      const migrationSecret = process.env.LEGACY_CREDENTIAL_MIGRATION_KEY;
      if (!migrationSecret) {
        throw new Error(
          "Legacy encrypted credential cannot be decrypted without LEGACY_CREDENTIAL_MIGRATION_KEY. Rotate credentials in store settings."
        );
      }
      const keyBuf = Buffer.from(migrationSecret.padEnd(32, "0").slice(0, 32), "utf8");
      try {
        const decipher = createDecipheriv("aes-256-gcm", keyBuf, Buffer.from(parts[1], "hex"));
        decipher.setAuthTag(Buffer.from(parts[2], "hex"));
        return Buffer.concat([
          decipher.update(Buffer.from(parts[3], "hex")),
          decipher.final(),
        ]).toString("utf8");
      } catch {
        throw new Error("Unable to decrypt legacy credential with LEGACY_CREDENTIAL_MIGRATION_KEY.");
      }
    }
  }

  return value;
}

export function resetEphemeralDevKeyForTests(): void {
  ephemeralDevKey = null;
}