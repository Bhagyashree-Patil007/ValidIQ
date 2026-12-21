# ValidIQ Viva and Interview Preparation

The answers below are short explanations of the current implementation. Adapt them to your own speaking style and do not claim live results that you have not verified.

## Project overview and objectives

### 1. What is ValidIQ?

ValidIQ is a web platform where founders publish product ideas and consumers submit interest votes and written feedback. Founders can review analytics, request Gemini insights, and download PDF reports.

### 2. What problem does the project address?

Early feedback can be scattered across conversations, forms, and spreadsheets. ValidIQ connects product listings with product-specific votes, feedback, analytics, and reports.

### 3. Who are the users?

There are two roles: founders, who manage products and review validation data, and consumers, who discover products and submit votes and feedback.

### 4. What are the main project objectives?

The objectives are to support founder product management, consumer discovery and participation, founder analytics, AI-assisted feedback summaries, and PDF reporting.

### 5. Does ValidIQ predict whether a product will succeed?

No. It summarizes activity and feedback collected through ValidIQ. Those results are evidence for discussion, not a guarantee or commercial-success prediction.

## MERN architecture

### 6. What does MERN stand for in this project?

MongoDB stores application records, Express and Node.js implement the API, and React builds the browser interface.

### 7. How do the frontend and backend communicate?

The React application sends HTTP requests to the Express API using the configured API base URL. Protected requests include a JWT in the `Authorization: Bearer` header.

### 8. What is the role of Vite?

Vite runs the frontend development server and creates the production frontend build.

### 9. Where are the frontend and backend deployed according to the project documentation?

The frontend target is Vercel and the backend target is Render. Deployment URLs are documented in the root README; their current live availability must be checked separately.

## React, Vite, and Tailwind CSS

### 10. How is frontend navigation implemented?

`BrowserRouter`, `Routes`, and `Route` from React Router define the public, founder, and consumer pages.

### 11. How are protected pages handled?

The frontend uses a `ProtectedRoute` component to restrict pages by role. The backend independently enforces authentication and authorization.

### 12. Why is the Vercel rewrite needed?

BrowserRouter uses client-side paths. A deployment rewrite serves `index.html` when a nested route is opened or refreshed, allowing React Router to render the correct page.

### 13. What does Tailwind CSS do here?

Tailwind CSS provides utility classes for styling the React interface. The frontend uses the Tailwind Vite plugin.

## Node.js, Express, and REST APIs

### 14. What does Express do?

Express mounts the authentication, product, and founder analytics routers, applies middleware, and sends requests to controller functions.

### 15. What is a REST API?

A REST API exposes resources and actions through HTTP methods and paths. ValidIQ uses methods such as `GET`, `POST`, `PUT`, `PATCH`, and `DELETE`.

### 16. What are the main API modules?

The backend has `/api/auth`, `/api/products`, and `/api/founder/analytics` route modules. Product routes include votes, feedback, validation, insights, and PDF reports.

### 17. What is middleware?

Middleware runs during request handling. In ValidIQ it is used for JWT authentication, role checks, security headers, CORS, image parsing, and error responses.

### 18. What is the role of a controller?

A controller handles a route’s request and response behavior. For example, product controllers validate product input, enforce ownership, call services, and return JSON responses.

## MongoDB and Mongoose

### 19. Why use MongoDB?

MongoDB stores the application’s user, product, vote, and feedback records as documents.

### 20. What does Mongoose add?

Mongoose defines schemas, validation rules, relationships through references, timestamps, indexes, and database query helpers.

### 21. What collections or models exist?

The application defines `User`, `Product`, `Vote`, and `Feedback` models.

### 22. How are products related to founders?

Each Product has a `founder` field that references a User. Founder product operations use this owner relationship to scope access.

### 23. How are votes represented?

A Vote references a consumer and a product and stores either `interested` or `not_interested`.

### 24. Can one consumer create multiple current votes for one product?

No. A unique compound index on consumer and product allows one current vote record. A changed vote updates that record instead of preserving a vote history.

### 25. How is feedback stored?

Each Feedback record references a consumer and product and contains text constrained to 10–1,000 characters.

## Authentication and authorization

### 26. How does login work?

The backend finds the account by normalized email, compares the submitted password with the stored hash, and issues a JWT after successful verification.

### 27. How are passwords protected?

The User model hashes passwords with `bcryptjs` before saving. The password field is excluded from default selection and serialization.

### 28. What information is in a JWT?

The token contains the user ID and role and is signed using the backend’s configured JWT secret. The token expires after one day.

### 29. How does the backend authenticate API requests?

Authentication middleware reads the Bearer token, verifies it, loads the current user, and attaches user information to the request.

### 30. What is the difference between authentication and authorization?

Authentication checks who the user is. Authorization checks what that user’s role and ownership allow them to do.

### 31. How are founder and consumer permissions enforced?

Route middleware checks the role. Product controller logic also checks that a founder owns a product; feedback update and delete queries are scoped to the current consumer.

### 32. What rate limiting is configured?

The login route allows up to 10 attempts per 15-minute window and skips successful requests. The project does not define a general rate limit for every API route.

### 33. How is CORS configured?

The backend allows the local frontend origin and a configured production HTTPS origin. It validates that the configured production value is an origin rather than a URL with a path or credentials.

## Gemini AI integration

### 34. What does Gemini do in ValidIQ?

It analyzes product context, aggregate vote totals, and recent feedback to produce structured sentiment and feedback insights for a founder’s product.

### 35. What insights can it return?

The response schema includes a feedback summary, sentiment distribution, themes, strengths, weaknesses, recurring problems, improvement suggestions, overall validation, and an evidence note.

### 36. How much feedback is analyzed?

The service selects up to 100 recent feedback entries and requires at least three analyzable entries after preparation and identifier redaction.

### 37. Is user feedback sent without safeguards?

The service redacts common direct identifiers from product and feedback text, validates the structured response, and redacts common identifiers in returned text. This cannot guarantee detection of every sensitive detail.

### 38. What happens when Gemini is unavailable?

The insights endpoint returns a safe service error. The PDF report service handles Gemini-specific insight errors by marking insights unavailable while retaining actual product metrics.

## Analytics and PDF generation

### 39. What metrics does the analytics module return?

It returns product, vote, interested-vote, not-interested-vote, feedback, and interest-rate totals, along with product/category performance and vote/feedback trends.

### 40. What filters are supported?

Analytics accepts product, category, UTC date bounds, and a day/week/month granularity. Date ranges are limited to 12 calendar months.

### 41. How is interest rate calculated?

It is the number of interested votes divided by total votes, expressed as a percentage. When there are no votes, the service returns zero.

### 42. How is a PDF report generated?

The report service gathers owner-scoped product data, analytics, and available insights. PDFKit creates the PDF, which the API returns as a private, no-store download.

## Multer and Cloudinary

### 43. What is Multer used for?

Multer parses multipart image uploads into in-memory buffers and limits uploads to one file and 2 MB.

### 44. Which image formats are accepted?

JPEG, PNG, and WebP files are accepted when extension, MIME type, and file signature checks pass.

### 45. What does Cloudinary store?

Cloudinary stores product images. The Product record stores the returned secure URL and Cloudinary public ID; the public ID is not included in normal serialized product responses.

### 46. How does image replacement avoid deleting the old image too early?

The backend uploads the replacement, saves the new image URL and ID to the product, and then deletes the old Cloudinary asset. If saving fails, it attempts to clean up the new upload.

## Testing, deployment, challenges, and future work

### 47. How are backend tests run?

The backend package defines `npm test`, which runs Node’s built-in `node:test` runner.

### 48. What areas do the existing backend tests cover?

Test files cover authentication registration, login rate limiting, security middleware, product image uploads, analytics, Gemini insights, and PDF reports.

### 49. Is there a frontend test command?

The frontend package defines development, build, and preview scripts, but no frontend test script.

### 50. How is the frontend deployed?

The documented frontend target is Vercel. Its project root should be `frontend`, with `npm run build`, `dist` output, and a rewrite for BrowserRouter routes.

### 51. How is the backend deployed?

The documented backend target is Render. The backend package starts the server with `npm start`; database and service configuration is provided to the backend runtime.

### 52. What were important technical challenges in this design?

Useful topics to explain are separating role-specific workflows, checking product ownership, handling image validation and replacement cleanup, and preserving actual analytics data when AI insights are unavailable.

### 53. What are current limitations?

The system has one current vote per consumer/product, a 12-month analytics range limit, a three-feedback minimum for AI insights, a 2 MB image limit, and no frontend test script.

### 54. What improvements could be added later?

Possible future work includes email verification, password recovery, end-to-end testing, configurable report periods, and new product-comparison workflows. These are not current features.

### 55. What would you emphasize in a project demonstration?

Show one end-to-end workflow using designated demo accounts and data: founder product creation, consumer response, founder analytics, optional insights, and a PDF report. Avoid unsupported performance or user-count claims.

