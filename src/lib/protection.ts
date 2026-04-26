const TOKEN_PAYLOAD = "remotion-on-vercel:protected:v1";

export const PROTECTION_COOKIE_NAME = "remotion_protected";

const textEncoder = new TextEncoder();

export const isProtectionEnabled = () => process.env.PROTECTED === "true";

export const getProtectionCode = () => process.env.PROTECTED_CODE?.trim() ?? "";

const encodeToArrayBuffer = (value: string) => {
  const encoded = textEncoder.encode(value);
  const buffer = new ArrayBuffer(encoded.byteLength);

  new Uint8Array(buffer).set(encoded);

  return buffer;
};

const bytesToHex = (bytes: ArrayBuffer) => {
  return Array.from(new Uint8Array(bytes))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
};

const constantTimeEqual = (left: string, right: string) => {
  let mismatch = left.length ^ right.length;
  const length = Math.min(left.length, right.length);

  for (let i = 0; i < length; i++) {
    mismatch |= left.charCodeAt(i) ^ right.charCodeAt(i);
  }

  return mismatch === 0;
};

export const createProtectionToken = async () => {
  const protectedCode = getProtectionCode();

  if (!protectedCode) {
    return null;
  }

  const key = await crypto.subtle.importKey(
    "raw",
    encodeToArrayBuffer(protectedCode),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encodeToArrayBuffer(TOKEN_PAYLOAD),
  );

  return `v1.${bytesToHex(signature)}`;
};

export const verifyProtectionToken = async (token: string | undefined) => {
  if (!isProtectionEnabled()) {
    return true;
  }

  if (!token) {
    return false;
  }

  const expectedToken = await createProtectionToken();

  if (!expectedToken) {
    return false;
  }

  return constantTimeEqual(token, expectedToken);
};

export const verifyProtectionCode = async (code: string) => {
  if (!isProtectionEnabled()) {
    return true;
  }

  const protectedCode = getProtectionCode();

  if (!protectedCode) {
    return false;
  }

  return constantTimeEqual(code, protectedCode);
};
