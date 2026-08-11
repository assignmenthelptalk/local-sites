export { default as Hero } from "./components/Hero.astro";
export { default as QuoteForm } from "./components/QuoteForm.astro";
export { default as AffiliateRecommendation } from "./components/AffiliateRecommendation.astro";
export { default as ReviewsWidget } from "./components/ReviewsWidget.astro";
export { default as ServiceAreaList } from "./components/ServiceAreaList.astro";
export { default as LocalBusinessSchema } from "./components/LocalBusinessSchema.astro";
export { default as Header } from "./components/Header.astro";
export { default as Footer } from "./components/Footer.astro";
export { default as BaseLayout } from "./layouts/BaseLayout.astro";

export type { Review } from "./components/ReviewsWidget.astro";
export type {
  PostalAddress,
  OpeningHours,
} from "./components/LocalBusinessSchema.astro";
export type { NavLink } from "./components/Header.astro";
