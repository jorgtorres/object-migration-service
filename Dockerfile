FROM node:14.16-alpine

RUN mkdir -p /usr/app
WORKDIR /usr/app
COPY . .

RUN npm install
RUN npm run build
RUN npm run test

EXPOSE 8080

CMD npm run start:prod