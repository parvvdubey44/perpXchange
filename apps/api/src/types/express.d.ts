import type { User } from "../auth/auth.middleware";

declare global {
  namespace Express {
    interface Request {
      user: User;
    }
  }
}