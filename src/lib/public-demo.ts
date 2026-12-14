export const publicDemoEnabled = process.env.PUBLIC_DEMO === undefined
  ? process.env.VERCEL_ENV === "production"
  : process.env.PUBLIC_DEMO === "true";
