import type { APIRoute } from "astro";
import { chunks } from "../../index-data";
export function getStaticPaths() {
  return chunks.map(({ file, body }) => ({ params: { file }, props: { body } }));
}
export const GET: APIRoute = ({ props }) =>
  new Response(props.body, { headers: { "Content-Type": "application/json; charset=utf-8" } });
