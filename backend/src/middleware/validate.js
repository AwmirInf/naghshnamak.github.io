import { ApiError } from '../lib/utils.js';

export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      }));
      return next(new ApiError(422, 'داده‌های ارسالی معتبر نیست', details));
    }
    req[source] = result.data;
    next();
  };
}
