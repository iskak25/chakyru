import { notFound } from "next/navigation";
import { FilmReview } from "./review";

/** Development-only: плеер видеосцен на демо-шаблоне. */
export default function FilmReviewPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <FilmReview />;
}
