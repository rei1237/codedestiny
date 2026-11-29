import { mountPublicReviews } from '../public-reviews.mjs';
for (const host of document.querySelectorAll('[data-public-review-service]')) {
  mountPublicReviews(host, { service: host.dataset.publicReviewService });
}
