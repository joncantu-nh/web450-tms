# Task Management System (TMS)

A MEAN stack web application designed to help users
organize projects, manage tasks, and track progress.

Developed as a greenfield project for Bellevue
University's WEB450 course.

## Technology Stack

- MongoDB / Mongoose
- Express.js
- Angular / TypeScript
- Node.js
- OpenAPI 3.1 / Swagger

## Project Documentation

- [TMS Client](tms-client/README.md)
- [TMS Server](tms-server/README.md)
- [Technical Design Document](docs/TMS_Technical_Design_Document.docx)
- [User Stories and Tasks](docs/TMS-UserStoriesAndTasks.xlsx)
- [REST API Flowchart](docs/TMS_API_Flowchart.svg)

## Local Development

| Application | URL |
|---|---|
| Angular Client | http://localhost:4200 |
| Express Server | http://localhost:3000 |
| Swagger API Documentation | http://localhost:3000/api-docs/ |

Refer to the client and server documentation for
installation, configuration, and testing instructions.

## Render Deployment

Deploy the two projects from the same repository as separate services. For this course
deployment, use the existing Node.js 20.18.3 and npm 10.8.2 versions for both services
(`nvm use 20.18.3` locally).

### Express API (Web Service)

| Render setting | Value |
| --- | --- |
| Name | `cantu-tms-server` (or another available name) |
| Branch | The branch containing the final TMS code |
| Root Directory | `tms-server` |
| Runtime | Node |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api` |
| Instance Type | Free |

Set `NODE_VERSION` to `20.18.3`. The server uses the existing `tms-server/.env` for
MongoDB configuration, or an explicitly supplied `MONGODB_URI` environment variable
if present. Allow the Render service's outbound IP ranges in MongoDB Atlas.
For a production deployment, use a supported Node.js release and manage database
credentials through the hosting environment rather than committing them to Git.

After deployment, verify `/api`, `/api/projects`, `/api/tasks`, and `/api-docs/`
on the Web Service URL. Include `docs/TMS_API_Flowchart.svg` in the Web Service's
build filters alongside `tms-server/**` if documentation-only changes should trigger a redeploy.

### Angular Client (Static Site)

| Render setting | Value |
| --- | --- |
| Name | `cantu-tms-client` (or another available name) |
| Branch | The same branch as the backend |
| Root Directory | `tms-client` |
| Build Command | `npm ci --include=dev && CI=true npm run render-deploy` |
| Publish Directory | `dist/tms-client/browser` |

Set `NODE_VERSION` to `20.18.3` and `API_BASE_URL` to the actual HTTPS URL of the
Web Service (for example, `https://cantu-tms-server.onrender.com`), without `/api`.
The deployment build generates the Angular environment using that URL. Standard
local development and `npm run build` continue to use `http://localhost:3000`.
The generated environment file and build output are ignored by Git.

Under the Static Site's Redirects/Rewrites settings, add a **Rewrite** from `/*`
to `/index.html` so Angular routes also work when opened directly or refreshed.

Verify the deployed homepage, API Help, project creation/listing, task
creation/listing/search/details/edit/deletion, and direct navigation to a task detail URL.
Use demo data only: the course application does not implement authentication.
