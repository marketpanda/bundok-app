import { createApi, type ApiEvent } from "../api.js";
import { getPrisma } from "../lib/prisma.js";
import { loadDatabaseParameter } from "../lib/parameter.js";
import { createStore } from "../repositories/climbs.js";
import { createPhotoStorage, cleanupPhotos } from "../services/photos.js";

const storage = createPhotoStorage();
const api = createApi({
  issuer: process.env.COGNITO_ISSUER ?? "",
  clientIds: [
    process.env.COGNITO_CLIENT_ID ?? "",
    process.env.COGNITO_MOBILE_CLIENT_ID ?? ""
  ].filter(Boolean),
  async getStore(identity) {
    await loadDatabaseParameter();
    return createStore(getPrisma(), identity, storage);
  },
  logError(requestId) { console.error(JSON.stringify({ event: "climbs_api_error", requestId })); },
});

export async function handler(event: ApiEvent | { maintenance: "photo-cleanup" }) {
  if ("maintenance" in event && !("requestContext" in event) && event.maintenance === "photo-cleanup") {
    await loadDatabaseParameter();
    return { deleted: await cleanupPhotos(getPrisma(), storage) };
  }
  return api(event as ApiEvent);
}
