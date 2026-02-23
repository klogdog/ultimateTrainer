FROM node:20-alpine
WORKDIR /app
RUN npm install -g yarn
COPY package.json yarn.lock* ./
RUN yarn install
EXPOSE 5173
CMD ["yarn", "dev", "--host", "0.0.0.0"]
