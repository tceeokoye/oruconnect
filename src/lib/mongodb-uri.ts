const DEFAULT_DATABASE_NAME = "test";

export function resolveMongoUri(uri: string): string {
  let parsedUri: URL;

  try {
    parsedUri = new URL(uri);
  } catch {
    throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
  }

  if (parsedUri.protocol !== "mongodb:" && parsedUri.protocol !== "mongodb+srv:") {
    throw new Error("MONGODB_URI must use the mongodb or mongodb+srv protocol.");
  }

  if (parsedUri.pathname && parsedUri.pathname !== "/") {
    return uri;
  }

  const databaseName = process.env.MONGODB_DATABASE?.trim() || DEFAULT_DATABASE_NAME;
  if (!/^[^/?#]+$/.test(databaseName)) {
    throw new Error("MONGODB_DATABASE must be a valid MongoDB database name.");
  }

  parsedUri.pathname = `/${databaseName}`;
  return parsedUri.toString();
}
