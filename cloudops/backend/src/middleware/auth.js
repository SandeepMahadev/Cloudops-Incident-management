import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { asyncRoute, HttpError } from "../utils/errors.js";

export const authenticate = (secret) =>
  asyncRoute(async (req, _res, next) => {
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new HttpError(401, "Please sign in");
    let claims;
    try {
      claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
    } catch {
      throw new HttpError(401, "Session expired or invalid");
    }
    const user = await User.findById(claims.sub);
    if (!user) throw new HttpError(401, "Account not found");
    req.user = user;
    next();
  });
export function adminOnly(req, _res, next) {
  if (req.user.role !== "admin")
    return next(new HttpError(403, "Administrator access required"));
  next();
}
