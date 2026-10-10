// src/blog/types.ts

export type BlogCategory =
  | "Vehicles"
  | "Real Estate"
  | "Electronics"
  | "Jobs"
  | "Tips"
  | "News"
  | "Safety"
  | "Technology"
  |"Marketplace Trends"
  ;

export type BlogPost = {
  // routing
  slug: string;

  // display
  title: string;
  excerpt: string;

  /**
   * V1: HTML string (rendered via dangerouslySetInnerHTML)
   * Later you can switch to markdown -> HTML or backend CMS.
   */
  content: string;

  /**
   * Public image path (recommended)
   * Example file: public/blog/covers/used-car.jpg
   * Use: "/blog/covers/used-car.jpg"
   */
  coverImage?: string;

  // taxonomy
  category: BlogCategory;
  tags: string[];

  // meta
  author?: string;
  publishedAt: string; // ISO date string "YYYY-MM-DD"
  readingMinutes?: number;

  /**
   * Optional enhancements for UX
   */
  updatedAt?: string; // ISO date string
  featured?: boolean;

  /**
   * Optional: show a warning/notice on the post page
   * (for safety, scams, deposits, meetups, etc.)
   */
  sensitiveNotice?: string;
};
