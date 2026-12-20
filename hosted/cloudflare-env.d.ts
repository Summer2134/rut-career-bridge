declare namespace Cloudflare {
  interface Env {
    ADMIN_DIGEST?: string;
    DB?: D1Database;
    BUCKET?: R2Bucket;
  }
}
