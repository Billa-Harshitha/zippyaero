// AWS Amplify Gen 3 has a 6 MB SSR request-body ceiling. Leave enough room
// for multipart boundaries and transport encoding. Development can still
// exercise the private storage bucket's original 50 MiB ceiling.
export const MAX_PROJECT_FILE_BYTES = process.env.NODE_ENV === "production"
  ? 4 * 1024 * 1024
  : 50 * 1024 * 1024;

export const MAX_PROJECT_MULTIPART_BYTES = MAX_PROJECT_FILE_BYTES + 256 * 1024;
export const PROJECT_FILE_LIMIT_LABEL = process.env.NODE_ENV === "production" ? "4 MB" : "50 MB";
