// Express 4 async handler-ის დაუჭერელ შეცდომას თავად ვერ იჭერს და Node მთელ პროცესს თიშავს.
// ეს შემომხვევი ასეთ შეცდომას error handler-ს გადასცემს: კლიენტი 500-ს იღებს, სერვერი მუშაობს.
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);
