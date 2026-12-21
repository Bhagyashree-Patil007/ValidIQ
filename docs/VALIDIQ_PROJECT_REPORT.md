# ValidIQ – AI-Assisted Product Validation Platform

## 1. Project title

**ValidIQ – AI-Assisted Product Validation Platform**

## 2. Abstract

ValidIQ is a web application that helps founders gather early feedback about product ideas. Founders create and manage product listings. Consumers browse those listings, cast an interest vote, and submit written feedback. The backend stores product, vote, and feedback records in MongoDB, then presents founder-scoped validation summaries, analytics, and PDF reports.

The platform also integrates Google's Gemini API to summarize feedback and classify its sentiment when enough feedback can be analyzed. Product images are uploaded to Cloudinary. The project is implemented as a React single-page application and an Express REST API, with MongoDB accessed through Mongoose.

## 3. Introduction

Early product decisions involve uncertainty. A founder may need to learn whether a product concept is understandable, appealing, or worth improving before investing further effort. ValidIQ provides a small, role-based platform for collecting and reviewing this early signal.

The frontend separates founder and consumer experiences. Founders manage their own products and see engagement information; consumers discover products and contribute votes and feedback. The backend enforces authentication and role checks, stores application data, and coordinates external services for AI insights and image storage.

## 4. Problem statement

Product validation can be fragmented across informal conversations, forms, spreadsheets, and separate analytics tools. This makes feedback difficult to organize by product and makes it harder for founders to compare stated consumer interest with written comments.

ValidIQ addresses this problem by providing one workflow for publishing product ideas, collecting structured votes and written feedback, and reviewing the resulting data. AI-generated insights are supplementary summaries of feedback, not a replacement for the underlying records or founder judgment.

## 5. Project objectives

- Provide separate registration and authenticated workflows for founders and consumers.
- Allow founders to create, view, update, and delete their own product records.
- Allow consumers to browse products, vote, and manage their own feedback.
- Summarize actual vote and feedback records in a founder analytics dashboard.
- Offer Gemini-assisted feedback analysis when a sufficient number of entries can be analyzed.
- Generate downloadable PDF validation reports.
- Store product images in Cloudinary rather than relying on client-provided image URLs.

## 6. Existing system and its limitations

A common baseline for early validation is a manual workflow: founders share product information in one place, collect comments or votes elsewhere, and combine the results manually. This can make product ownership, feedback history, and engagement comparisons harder to manage as the number of ideas grows.

ValidIQ consolidates those activities, but it is not a full market-research or experimentation suite. Its current feedback and vote data represent activity on this platform only; it does not collect external market data, run controlled experiments, or establish that a product will succeed commercially.

## 7. Proposed system

ValidIQ uses a React frontend for account, product, discovery, and analytics screens. It communicates with a Node.js and Express backend over HTTP. The backend verifies JWTs, applies role and ownership checks, validates input, and reads or writes MongoDB records through Mongoose.

For eligible founder requests, the backend sends redacted product and feedback text to the Gemini API and validates the structured response. Image buffers are checked and sent to Cloudinary. A report service combines product data, actual platform metrics, trends, and available AI insights into a PDF.

## 8. Features and functionalities

### Founder

- Register and log in with the founder role.
- Create, list, view, edit, and delete owned products.
- Store product title, description, category, expected price, image URL, and Cloudinary public ID.
- Review product validation data, including vote totals and feedback.
- Filter analytics by product, category, date range, and trend granularity.
- Request Gemini feedback insights and download a product validation PDF.

### Consumer

- Register and log in with the consumer role.
- Browse and search discoverable products, filter by category, and paginate results.
- View product details.
- Save or update an `interested` or `not_interested` vote for a product.
- Submit, view, update, or delete their own written feedback.

### Platform services

- Upload JPEG, PNG, and WebP product images, limited to 2 MB, to Cloudinary.
- Return aggregate product, category, vote, feedback, and trend analytics.
- Create PDF reports containing product information and actual platform metrics, with AI insight sections when available.
- Provide a legacy-image migration utility for product records whose image paths use `/uploads/`. The utility has a default preview mode and requires an explicit `--apply` flag to upload and update records.

## 9. Technologies used and why they were selected

| Technology | Use in ValidIQ |
| --- | --- |
| **MongoDB** | Stores users, products, votes, and feedback as document collections. |
| **Mongoose** | Defines schemas, field validation, references, timestamps, and database access. |
| **Node.js** | JavaScript runtime for the backend and its asynchronous service integrations. |
| **Express 5** | Defines the REST API, middleware pipeline, and route handling. |
| **React 19** | Builds reusable, interactive user-interface components. |
| **React Router** | Implements browser-based navigation for public, founder, and consumer screens. |
| **Vite** | Provides the frontend development server and production build. |
| **Tailwind CSS** | Provides utility-based styling through the Vite plugin. |
| **Axios** | Sends frontend requests to the backend API and attaches the saved JWT. |
| **Recharts and Lucide React** | Support analytics visualizations and interface icons. |
| **Google Gemini API (`@google/genai`)** | Produces structured summaries and sentiment classifications from eligible feedback. |
| **Cloudinary** | Stores product images and returns secure image URLs and public IDs. |
| **Multer** | Parses multipart image uploads into memory buffers with file-count and size limits. |
| **`bcryptjs` and `jsonwebtoken`** | Hash account passwords and issue/verify signed API tokens. |
| **Helmet, CORS, and `express-rate-limit`** | Set HTTP security headers, restrict browser origins, and limit login attempts. |
| **PDFKit** | Generates downloadable PDF reports on the backend. |
| **`dotenv` and Nodemon** | Load backend environment configuration locally and restart the development server. |
| **Node.js built-in test runner** | Runs backend tests without a separate test-runner dependency. |

These technologies are verified in the backend and frontend package manifests and application source.

## 10. System architecture

```mermaid
flowchart LR
    Founder[Founder browser] --> Vercel[Vercel: React SPA]
    Consumer[Consumer browser] --> Vercel
    Founder -->|HTTPS API requests with JWT| API[Render: Express API]
    Consumer -->|HTTPS API requests with JWT| API
    API -->|Mongoose queries| Mongo[(MongoDB)]
    API -->|Redacted product and feedback input| Gemini[Google Gemini API]
    API -->|Validated image buffer| Cloudinary[Cloudinary]
    API -->|Generated PDF| Founder
```

The frontend handles presentation and client-side navigation. The backend is the trusted boundary for authentication, authorization, validation, database access, image handling, AI requests, and PDF generation.

## 11. Database design and MongoDB collections

Mongoose defines four application models. Each schema uses timestamps unless otherwise noted.

| Collection/model | Main fields and purpose | Relationships and constraints |
| --- | --- | --- |
| **User** | `name`, `email`, `password`, `role` | Email is unique and normalized. Role is `founder` or `consumer`. Password is hashed before saving, excluded from default selection, and removed from serialized output. |
| **Product** | `founder`, `title`, `description`, `category`, `expectedPrice`, `image`, `imagePublicId` | `founder` references a User. The owner and creation-time index supports founder product lists. `imagePublicId` is excluded from default selection and serialization. |
| **Vote** | `consumer`, `product`, `vote` | References a User and Product. Vote is `interested` or `not_interested`. A unique compound index on consumer and product enforces one current vote per consumer/product pair. |
| **Feedback** | `consumer`, `product`, `feedback` | References a User and Product. Feedback is required and constrained to 10–1,000 characters. Indexes support product and consumer feedback queries. |

The Product model also validates title, description, category, and non-negative expected price. The category list is shared with the frontend constants.

### Relationship diagram

```mermaid
erDiagram
    USER ||--o{ PRODUCT : owns
    USER ||--o{ VOTE : submits
    PRODUCT ||--o{ VOTE : receives
    USER ||--o{ FEEDBACK : writes
    PRODUCT ||--o{ FEEDBACK : receives
```

## 12. Backend architecture and API modules

`backend/server.js` creates the Express application, configures trust for one Render proxy hop, applies security and JSON middleware, mounts the routes, and connects to MongoDB before listening. Route modules connect HTTP methods to controllers; controllers enforce request-level behavior and delegate work to services.

### API modules

- **Authentication — `/api/auth`:** Registration, login, and current-user profile.
- **Products — `/api/products`:** Founder product management, consumer discovery, product validation data, votes, feedback, AI insights, and PDF reports.
- **Founder analytics — `/api/founder/analytics`:** Founder-scoped aggregated metrics and trends.

The product API supports optional discovery filters `q`, `category`, `page`, and `limit`. Analytics accepts `productId`, `category`, `from`, `to`, and `granularity` (`day`, `week`, or `month`). Analytics dates use UTC `YYYY-MM-DD` values and ranges are limited to 12 calendar months.

Protected API requests use `Authorization: Bearer <JWT>`. The complete endpoint list is maintained in the root [README](../README.md#api-endpoints).

## 13. Frontend architecture and user modules

The frontend is a Vite-built React single-page application. `src/App.jsx` uses `BrowserRouter` and route components:

- **Public:** Landing, product information, login, and registration pages.
- **Founder:** Dashboard, product creation/editing, product validation, and analytics.
- **Consumer:** Product discovery dashboard and product details.

`ProtectedRoute` restricts pages according to the authenticated role. Authentication state is managed in the frontend context and hooks. The Axios API client uses `VITE_API_URL` (defaulting to the local backend API), attaches the token from `localStorage`, and handles unauthorized responses by clearing the token and dispatching an application event.

The frontend uses reusable common, founder, and consumer components. The analytics page is loaded lazily; Vite builds static assets into `frontend/dist`. A Vercel rewrite serves `index.html` for BrowserRouter routes.

## 14. Authentication and security

- Passwords are hashed with `bcryptjs` using a generated salt before they are saved.
- The backend issues signed JWTs with a one-day expiry. The frontend sends them as Bearer tokens.
- Authentication middleware loads the user from the database; role middleware separates founder and consumer access.
- Product read/update/delete operations verify founder ownership. Consumers can edit or delete only their own feedback.
- Login attempts are limited to 10 per 15-minute window; successful login requests are skipped by the limiter.
- Helmet adds security headers and a Content Security Policy. CORS allows the local frontend origin and the configured production HTTPS `FRONTEND_ORIGIN`.
- Express trusts one proxy hop for the Render reverse proxy.
- Product fields and query parameters are validated. Image uploads are memory-buffered, restricted to one file and 2 MB, limited to JPEG/PNG/WebP extensions and MIME types, and checked against file signatures.
- Gemini input and output pass through identifier-redaction and structured-response validation. This is a safeguard for common identifiers, not a guarantee that all personal information is detected.
- PDF responses use private, no-store cache headers. Normal model serialization excludes account passwords and Cloudinary public IDs.

The frontend stores the JWT in `localStorage`; this is a current implementation detail and should be considered when evaluating client-side script-injection risks.

## 15. Gemini AI integration

The Gemini integration is implemented in `backend/services/geminiInsightsService.js` and is called by the founder product-insights endpoint and report-generation service.

The service:

1. Selects up to 100 recent feedback entries.
2. Redacts common direct identifiers from feedback and product text before sending the prompt.
3. Returns an insufficient-feedback response if fewer than three entries remain analyzable.
4. Sends product context, aggregate vote totals, and indexed feedback to the configured Gemini model using a structured JSON response schema.
5. Validates sentiment labels and output fields, limits list sizes and text lengths, and redacts common identifiers from generated text.
6. Uses a 30-second request timeout and one retry. Provider, rate-limit, missing-configuration, and malformed-response conditions are converted into safe application errors.

AI insights can be unavailable if the service is not configured, rate-limited, unreachable, or returns invalid data. The platform retains the actual vote and feedback metrics independently of the AI response.

## 16. Analytics and PDF report generation

### Analytics

The analytics service scopes product selection to the authenticated founder and aggregates Vote and Feedback records. It returns:

- Product, vote, and feedback totals.
- Interested and not-interested vote counts and interest rate.
- Product-level and category-level performance.
- Vote and feedback trends grouped by day, week, or month in UTC.

With no date filter, activity totals cover all time while default trend data covers the recent 12-month trend window. Date-filtered activity ranges cannot exceed 12 calendar months. A vote update changes the current vote record; it is not stored as a separate vote event.

### PDF reports

The report service combines owner-scoped product details and analytics with available Gemini insights. PDFKit generates a report containing product details, current platform metrics, monthly vote and feedback trends, and insight sections when available. When Gemini returns a handled insights error, the report service can still provide actual platform metrics with an unavailable-insights status.

PDF downloads are returned with `application/pdf`, a generated filename, and private, no-store cache headers.

## 17. Cloudinary image storage

The product controller passes uploaded image buffers to the Cloudinary service. The service uses the `validiq/products` folder and stores the returned secure URL in `Product.image` and the Cloudinary public ID in `Product.imagePublicId`. The public ID is kept out of normal API serialization.

Uploads accept JPEG, PNG, or WebP images up to 2 MB. Multer uses memory storage; the upload middleware checks the original name, extension, and MIME type, and the controller checks the image signature before uploading. When replacing an image, the new product data is saved before the previous Cloudinary asset is deleted. Failed database saves trigger cleanup of the newly uploaded asset.

The repository also contains `backend/scripts/migrateProductImagesToCloudinary.js` for legacy `/uploads/` paths. It previews eligible records by default; `--apply` is required for Cloudinary uploads and database updates. This report does not run that script.

## 18. Testing and verification

The backend package defines:

```powershell
cd .\backend
npm test
```

This runs Node's built-in `node:test` suite. Existing test files cover analytics, registration, login rate limiting, Gemini insights, PDF generation, product image upload and cleanup, and security middleware. The tests use stubs and focused application instances for service and route behavior.

The frontend package defines `npm run build`; it does not define a frontend test script. This report documents the available test commands and coverage areas and does not claim a test run or performance result.

## 19. Deployment architecture

- **Frontend:** Vercel at [validiq-frontend.vercel.app](https://validiq-frontend.vercel.app). Configure the Vercel project to use `frontend` as its root directory, build with `npm run build`, publish `dist`, and use `frontend/vercel.json` to support BrowserRouter refreshes.
- **Backend:** Render at [validiq-backend.onrender.com](https://validiq-backend.onrender.com), started with the backend package's `npm start` command.
- **Database:** MongoDB connection is supplied to the backend through `MONGO_URI`.
- **External services:** Gemini and Cloudinary credentials are configured only in the backend runtime environment. The frontend API base URL is configured with `VITE_API_URL`, which is public browser configuration and must not contain secrets.
- **Cross-origin requests:** The backend's production `FRONTEND_ORIGIN` must match the frontend's HTTPS origin.

## 20. Limitations

- A consumer has one current vote per product; the database does not preserve a history of vote changes.
- AI insights require at least three analyzable feedback entries and use no more than 100 feedback entries per analysis.
- Identifier redaction covers common patterns and cannot guarantee detection of every sensitive detail in free-form text.
- Analytics date ranges are limited to 12 calendar months. Trend and activity data use UTC.
- Image upload support is limited to one JPEG, PNG, or WebP image up to 2 MB per product operation.
- Login has a rate limiter; the implementation does not define a general rate limit for every API route.
- The frontend currently has no package-defined automated test script.
- The inspected routes do not implement email verification, password recovery, or an administrative moderation role.

## 21. Future enhancements

The following are proposed improvements, not currently implemented features:

- Add email verification and password recovery.
- Add browser-level end-to-end testing and continuous integration.
- Add configurable report periods and additional export formats.
- Add analysis workflows for comparing product concepts while preserving the source vote and feedback records.
- Evaluate a token-storage approach with a documented threat model and protections against cross-site scripting.

## 22. Conclusion

ValidIQ implements an end-to-end workflow for early product feedback: founders manage product ideas, consumers submit current interest votes and written comments, and founders review analytics and downloadable reports. Gemini insights and Cloudinary image storage extend that workflow through backend-managed integrations.

The current system is a focused validation platform rather than a predictor of commercial success. Its AI output is constrained by available feedback, and its reports are based on the records collected through ValidIQ. Future work can expand account recovery, automated frontend testing, and research workflows while retaining those evidence boundaries.

## 23. References

### Project implementation

- [Project README](../README.md)
- [Backend server and route mounting](../backend/server.js)
- [Authentication routes](../backend/routes/authRoutes.js)
- [Product routes](../backend/routes/productRoutes.js)
- [Analytics routes](../backend/routes/analyticsRoutes.js)
- [Mongoose models](../backend/models/)
- [Gemini insights service](../backend/services/geminiInsightsService.js)
- [Analytics service](../backend/services/analyticsService.js)
- [Product report service](../backend/services/productReportService.js)
- [PDF report service](../backend/services/pdfReportService.js)
- [Cloudinary service](../backend/services/cloudinaryService.js)
- [Frontend route configuration](../frontend/src/App.jsx)
- [Backend and frontend package manifests](../backend/package.json) and [frontend/package.json](../frontend/package.json)

### Technology documentation

- [React documentation](https://react.dev/)
- [React Router documentation](https://reactrouter.com/)
- [Express documentation](https://expressjs.com/)
- [MongoDB Manual](https://www.mongodb.com/docs/manual/)
- [Mongoose documentation](https://mongoosejs.com/docs/)
- [Gemini API documentation](https://ai.google.dev/gemini-api/docs)
- [Cloudinary Node.js documentation](https://cloudinary.com/documentation/node_integration)
- [PDFKit documentation](https://pdfkit.org/)
- [Vercel Vite deployment documentation](https://vercel.com/docs/frameworks/frontend/vite)
- [Render Node.js deployment documentation](https://render.com/docs/deploy-node-express-app)
