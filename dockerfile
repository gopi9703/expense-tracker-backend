FROM node:22-alpine

WORKDIR /app

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

RUN pnpm install --frozen-lockfile

COPY --chown=node:node . .

RUN pnpm prune --prod

ENV NODE_ENV=production
ENV PORT=3000

USER node

EXPOSE 3000

CMD ["pnpm", "start"]