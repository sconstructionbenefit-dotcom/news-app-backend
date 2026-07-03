import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  nodeEnv: process.env.NODE_ENV ?? "development",
  databaseUrl: process.env.DATABASE_URL ?? "file:./dev.db",

  googleClientId: required("GOOGLE_CLIENT_ID"),
  googleClientSecret: required("GOOGLE_CLIENT_SECRET"),
  googleRedirectUri: required("GOOGLE_REDIRECT_URI"),

  jwtSecret: required("JWT_SECRET"),
  tokenEncryptionKey: required("TOKEN_ENCRYPTION_KEY"),

  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:5173",
  cookieSecure: (process.env.COOKIE_SECURE ?? "false") === "true",
};
