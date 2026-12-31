import { snapshot } from "../snapshot";

export function GET() {
  return Response.json({
    day: snapshot.today,
    ids: snapshot.listings.map(({ id }) => id),
  });
}
