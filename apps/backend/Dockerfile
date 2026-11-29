# Medusa backend + admin as a container service on Vercel (see /vercel.json).
# Build context: the repository root (so the workspace lockfile pins the exact versions).
# Configuration comes from the Vercel project's environment variables, never from a .env file.
FROM node:22-alpine AS build
WORKDIR /repo
COPY package.json package-lock.json .npmrc ./
COPY apps/backend/package.json apps/backend/
COPY apps/storefront/package.json apps/storefront/
RUN npm ci --workspace=@bea/backend --include-workspace-root --no-audit --no-fund \
 && mkdir -p apps/backend/node_modules
COPY apps/backend apps/backend
WORKDIR /repo/apps/backend
# Compiles the server and the admin dashboard into .medusa/server
RUN npx medusa build

FROM node:22-alpine
ENV NODE_ENV=production
# Same folder layout as in the build, so the compiled server finds the installed packages
COPY --from=build /repo/node_modules /repo/node_modules
COPY --from=build /repo/apps/backend/node_modules /repo/apps/backend/node_modules
COPY --from=build /repo/apps/backend/.medusa/server /repo/apps/backend/.medusa/server
WORKDIR /repo/apps/backend/.medusa/server
# Vercel sends traffic to port 80 unless PORT is set in the project; `medusa start` listens on $PORT.
ENV PORT=80
EXPOSE 80
# Only starts the API + admin: Vercel gives a new container about 27 s to accept connections, and checking the
# migrations against the database on every start took longer than that. Migrations are run separately, once per
# schema change, with `npm run db:migrate` (apps/backend, .env pointing at the production database).
CMD ["npx", "medusa", "start"]
