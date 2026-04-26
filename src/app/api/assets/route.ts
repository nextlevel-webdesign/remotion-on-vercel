import { del, list, put } from "@vercel/blob";
import {
  PROTECTION_COOKIE_NAME,
  verifyProtectionToken,
} from "../../../lib/protection";

type AssetKind = "video" | "audio";

const ASSET_PREFIX = "assets";
const MAX_VIDEO_SIZE = 250 * 1024 * 1024;
const MAX_AUDIO_SIZE = 50 * 1024 * 1024;

const getBlobToken = () => {
  const token = process.env.BLOB_READ_WRITE_TOKEN;

  if (!token) {
    throw new Error("BLOB_READ_WRITE_TOKEN is not set.");
  }

  return token;
};

const isAssetKind = (value: string | null): value is AssetKind => {
  return value === "video" || value === "audio";
};

const getSafeFilename = (name: string) => {
  return name.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-");
};

const getPrefix = (kind: AssetKind) => `${ASSET_PREFIX}/${kind}/`;

const getDisplayNameFromPathname = (pathname: string) => {
  const filename = pathname.split("/").at(-1) ?? pathname;

  return filename.replace(/^[0-9a-f-]+-/, "");
};

const getCookieValue = (cookieHeader: string | null, name: string) => {
  const cookies = cookieHeader?.split(";") ?? [];

  for (const cookie of cookies) {
    const [cookieName, ...valueParts] = cookie.trim().split("=");

    if (cookieName === name) {
      return decodeURIComponent(valueParts.join("="));
    }
  }

  return undefined;
};

const authorize = async (req: Request) => {
  const protectionToken = getCookieValue(
    req.headers.get("cookie"),
    PROTECTION_COOKIE_NAME,
  );

  return verifyProtectionToken(protectionToken);
};

export async function GET(req: Request) {
  if (!(await authorize(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const kind = searchParams.get("kind");

  if (!isAssetKind(kind)) {
    return Response.json({ error: "Invalid asset kind." }, { status: 400 });
  }

  const result = await list({
    prefix: getPrefix(kind),
    token: getBlobToken(),
  });

  return Response.json({
    assets: result.blobs.map((blob) => ({
      url: blob.url,
      pathname: blob.pathname,
      size: blob.size,
      uploadedAt: blob.uploadedAt,
      name: getDisplayNameFromPathname(blob.pathname),
    })),
  });
}

export async function POST(req: Request) {
  if (!(await authorize(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const kindValue = formData.get("kind");
  const fileValue = formData.get("file");
  const nameValue = formData.get("name");

  if (typeof kindValue !== "string" || !isAssetKind(kindValue)) {
    return Response.json({ error: "Invalid asset kind." }, { status: 400 });
  }

  if (!(fileValue instanceof File)) {
    return Response.json({ error: "Missing upload file." }, { status: 400 });
  }

  const acceptsMime = kindValue === "video" ? "video/" : "audio/";
  const maxSize = kindValue === "video" ? MAX_VIDEO_SIZE : MAX_AUDIO_SIZE;

  if (!fileValue.type.startsWith(acceptsMime)) {
    return Response.json({ error: "Unsupported file type." }, { status: 400 });
  }

  if (fileValue.size > maxSize) {
    return Response.json({ error: "File is too large." }, { status: 400 });
  }

  const rawName =
    typeof nameValue === "string" && nameValue.trim()
      ? nameValue.trim()
      : fileValue.name;
  const fileExtension = fileValue.name.includes(".")
    ? `.${fileValue.name.split(".").at(-1)}`
    : "";
  const safeDisplayName = getSafeFilename(
    rawName.endsWith(fileExtension) ? rawName : `${rawName}${fileExtension}`,
  );

  const blob = await put(
    `${getPrefix(kindValue)}${crypto.randomUUID()}-${safeDisplayName}`,
    fileValue,
    {
      access: "public",
      token: getBlobToken(),
    },
  );

  return Response.json({
    asset: {
      url: blob.url,
      pathname: blob.pathname,
      size: fileValue.size,
      uploadedAt: new Date().toISOString(),
      name: getDisplayNameFromPathname(blob.pathname),
    },
  });
}

export async function DELETE(req: Request) {
  if (!(await authorize(req))) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const url = searchParams.get("url");

  if (!url) {
    return Response.json({ error: "Missing asset URL." }, { status: 400 });
  }

  const pathname = new URL(url).pathname;

  if (
    !pathname.includes(`/${getPrefix("video")}`) &&
    !pathname.includes(`/${getPrefix("audio")}`)
  ) {
    return Response.json({ error: "Asset is outside the library." }, { status: 400 });
  }

  await del(url, {
    token: getBlobToken(),
  });

  return Response.json({ ok: true });
}
