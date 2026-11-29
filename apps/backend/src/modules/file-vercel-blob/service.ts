import type { Readable } from "stream";
import {
  AbstractFileProviderService,
  MedusaError,
} from "@medusajs/framework/utils";
import type { FileTypes } from "@medusajs/framework/types";
import { del, head, put } from "@vercel/blob";

type Options = {
  /** Read-write token of the Blob store; Vercel injects BLOB_READ_WRITE_TOKEN when the store is connected */
  token: string;
  /** Folder inside the store, e.g. "products/" */
  prefix?: string;
};

/** Turns the upload's string content (base64, text or binary string) into bytes, like Medusa's own providers do. */
function decodeContent(content: string, mimeType?: string): Buffer {
  const base64 = Buffer.from(content, "base64");
  if (base64.toString("base64") === content) return base64;
  const isText = /^text\/|csv|json|xml/.test(mimeType ?? "");
  return Buffer.from(content, isText ? "utf8" : "binary");
}

/**
 * Stores uploaded files (product pictures) in a Vercel Blob store. The container's disk on Vercel is wiped on every
 * start, so pictures cannot live in ./static there. Blob files are served from Vercel's CDN.
 */
export default class VercelBlobFileService extends AbstractFileProviderService {
  static identifier = "vercel-blob";

  private readonly token: string;
  private readonly prefix: string;

  static validateOptions(options: Record<string, unknown>) {
    if (!options.token) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "The Vercel Blob file provider needs a token",
      );
    }
  }

  constructor(_: unknown, options: Options) {
    super();
    this.token = options.token;
    this.prefix = options.prefix ?? "products/";
  }

  async upload(
    file: FileTypes.ProviderUploadFileDTO,
  ): Promise<FileTypes.ProviderFileResultDTO> {
    if (!file?.filename) {
      throw new MedusaError(
        MedusaError.Types.INVALID_DATA,
        "No file name provided",
      );
    }
    // Blob only serves public files; private uploads (e.g. product import CSVs) get an unguessable name instead.
    const blob = await put(
      `${this.prefix}${file.filename}`,
      decodeContent(file.content, file.mimeType),
      {
        access: "public",
        token: this.token,
        contentType: file.mimeType,
        addRandomSuffix: true,
        // A new upload always gets a new name, so browsers and the CDN may keep a file for a year.
        cacheControlMaxAge: 60 * 60 * 24 * 365,
      },
    );
    return { key: blob.pathname, url: blob.url };
  }

  async delete(
    files: FileTypes.ProviderDeleteFileDTO | FileTypes.ProviderDeleteFileDTO[],
  ): Promise<void> {
    const keys = (Array.isArray(files) ? files : [files]).map(
      (file) => file.fileKey,
    );
    if (!keys.length) return;
    const urls = await Promise.all(
      keys.map((key) => this.urlOf(key).catch(() => null)),
    );
    const existing = urls.filter((url): url is string => Boolean(url));
    if (existing.length) await del(existing, { token: this.token });
  }

  /** Files are public, so the "presigned" URL is simply the file's address. */
  async getPresignedDownloadUrl(
    fileData: FileTypes.ProviderGetFileDTO,
  ): Promise<string> {
    return this.urlOf(fileData.fileKey);
  }

  async getAsBuffer(fileData: FileTypes.ProviderGetFileDTO): Promise<Buffer> {
    const response = await fetch(await this.urlOf(fileData.fileKey));
    if (!response.ok)
      throw new MedusaError(
        MedusaError.Types.NOT_FOUND,
        `File ${fileData.fileKey} not found`,
      );
    return Buffer.from(await response.arrayBuffer());
  }

  async getDownloadStream(
    fileData: FileTypes.ProviderGetFileDTO,
  ): Promise<Readable> {
    const { Readable } = await import("stream");
    return Readable.from(await this.getAsBuffer(fileData));
  }

  private async urlOf(pathname: string): Promise<string> {
    return (await head(pathname, { token: this.token })).url;
  }
}
