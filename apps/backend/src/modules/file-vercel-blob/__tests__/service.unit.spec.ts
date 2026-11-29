import VercelBlobFileService from "../service";

const put = jest.fn();
const del = jest.fn();
const head = jest.fn();
jest.mock("@vercel/blob", () => ({
  put: (...args: unknown[]) => put(...args),
  del: (...args: unknown[]) => del(...args),
  head: (...args: unknown[]) => head(...args),
}));

const service = new VercelBlobFileService(
  {},
  { token: "vercel_blob_rw_test", prefix: "products/" },
);

beforeEach(() => jest.clearAllMocks());

describe("Vercel Blob file provider", () => {
  it("uploads base64 content as a public file with a unique name and returns its CDN address", async () => {
    put.mockResolvedValue({
      pathname: "products/a-x1.webp",
      url: "https://s.public.blob.vercel-storage.com/products/a-x1.webp",
    });
    const result = await service.upload({
      filename: "a.webp",
      mimeType: "image/webp",
      content: Buffer.from("picture").toString("base64"),
      access: "public",
    });
    expect(result).toEqual({
      key: "products/a-x1.webp",
      url: "https://s.public.blob.vercel-storage.com/products/a-x1.webp",
    });
    const [pathname, body, options] = put.mock.calls[0];
    expect(pathname).toBe("products/a.webp");
    expect(Buffer.from(body).toString()).toBe("picture");
    expect(options).toMatchObject({
      access: "public",
      addRandomSuffix: true,
      contentType: "image/webp",
      token: "vercel_blob_rw_test",
    });
  });

  it("deletes the files that still exist and ignores missing ones", async () => {
    head.mockImplementation(async (key: string) => {
      if (key === "gone") throw new Error("not found");
      return { url: `https://s.public.blob.vercel-storage.com/${key}` };
    });
    await service.delete([{ fileKey: "products/a.webp" }, { fileKey: "gone" }]);
    expect(del).toHaveBeenCalledWith(
      ["https://s.public.blob.vercel-storage.com/products/a.webp"],
      {
        token: "vercel_blob_rw_test",
      },
    );
  });

  it("refuses to start without a token", () => {
    expect(() => VercelBlobFileService.validateOptions({})).toThrow(/token/);
  });
});
