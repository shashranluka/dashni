FROM node:20-alpine

WORKDIR /app

# package-lock-ის ზუსტი დაცვით მხოლოდ production დამოკიდებულებების ინსტალაცია.
COPY package*.json ./
RUN npm ci --omit=dev

COPY --chown=node:node . .

EXPOSE 8800

# ცხადად ვაფიქსირებთ: შეცდომის დეტალები გარეთ არ უნდა გავიდეს.
ENV NODE_ENV=production

# არა-root მომხმარებლით გაშვება უსაფრთხოებისთვის (node:20-alpine-ში უკვე არსებობს).
USER node

CMD ["node", "server.js"]
